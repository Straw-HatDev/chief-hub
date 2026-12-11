"""Build RMS Titanic hull, portholes, anchors, bilge keels, triple-screw
propulsion, rudder, and gilded 3D bow/stern lettering.
"""

import math
import bpy
import bmesh
from mathutils import Vector, Matrix, Euler

import titanic_spec as S


def _x_stations():
    """Return sorted longitudinal station coordinates including exact zone boundaries."""
    pts = set()
    # Stern counter & aft poop [-134.53 .. -98.0] mapped by t_aft in [0..1]
    # Note: below, stern/bow stations are generated via parametric t in [0..1]
    # Interior stations [-98.0 .. +95.0]:
    # Aft well deck [-98.0 .. -78.5]
    for i in range(9):
        pts.add(round(-98.0 + (78.5 - 98.0) * (-i / 8.0), 4))
    # Midships [-78.5 .. +75.5]
    for i in range(41):
        pts.add(round(-78.5 + (75.5 - (-78.5)) * (i / 40.0), 4))
    # Fwd well deck [+75.5 .. +95.0]
    for i in range(9):
        pts.add(round(75.5 + (95.0 - 75.5) * (i / 8.0), 4))
    return sorted(pts)


def _zone_x_grid():
    """Return tuple (t_aft_list, x_mid_list, t_fwd_list) for unified hull grid.
    t_aft in [0..1] maps stern_profile_x(z) -> -98.0 (clustered near stern tip 0).
    t_fwd in [0..1] maps +95.0 -> bow_stem_x(z) (clustered near bow tip 1).
    """
    n_aft = 28
    t_aft = [((i / (n_aft - 1)) ** 1.35) for i in range(n_aft)]  # denser near t=0 (stern tip)

    x_mid = _x_stations()  # starts at -98.0, ends at +95.0

    n_fwd = 28
    t_fwd = [1.0 - ((1.0 - i / (n_fwd - 1)) ** 1.45) for i in range(n_fwd)]  # denser near t=1 (bow tip)

    return t_aft, x_mid, t_fwd


def _base_z_levels():
    """Return base vertical levels below C-Deck bulwark top, including strict Z = +0.20."""
    # Lower levels strictly horizontal up to PAINT_SPLIT_Z = 0.20, then blending smoothly into sheer
    return [
        (S.KEEL_Z, 0.0),
        (-10.20, 0.0),
        (-9.50, 0.0),
        (-8.50, 0.0),
        (-7.20, 0.0),
        (-5.60, 0.0),
        (-3.80, 0.0),
        (-2.00, 0.0),
        (-0.80, 0.0),
        (-0.30, 0.0),
        (S.PAINT_SPLIT_Z, 0.0),   # STRICTLY horizontal red/black paint line
        (1.30, 0.12),
        (2.60, 0.28),
        (4.00, 0.45),
        (5.40, 0.65),
        (6.80, 0.85),
        (S.C_DECK_Z, 1.0),
        (S.C_DECK_Z + S.WELL_BULWARK_H - 0.30, 1.0),  # 9.00 + sheer (Well Deck gold bottom)
        (S.C_DECK_Z + S.WELL_BULWARK_H - 0.10, 1.0),  # 9.20 + sheer (Well Deck gold top)
        (S.C_DECK_Z + S.WELL_BULWARK_H, 1.0),         # 9.30 + sheer (Common C-Deck Bulwark top)
    ]


def _col_x_and_z(col_spec, base_z, sheer_alpha):
    """Compute exact (x, z) for a column specification ('AFT', t) / ('MID', x) / ('FWD', t)."""
    kind, val = col_spec
    if kind == "MID":
        x = val
        z = base_z + sheer_alpha * S.sheer_z(x)
        return x, z
    if kind == "AFT":
        # Two iterations resolve mild coupling between stern_profile_x(z) and sheer_z(x)
        x_est = -128.0 * (1.0 - val) + S.POOP_FWD_X * val
        for _ in range(2):
            z_est = base_z + sheer_alpha * S.sheer_z(x_est)
            sx = S.stern_profile_x(z_est)
            x_est = sx + val * (S.POOP_FWD_X - sx)
        z = base_z + sheer_alpha * S.sheer_z(x_est)
        return x_est, z
    # kind == "FWD"
    x_est = S.FORECASTLE_AFT_X * (1.0 - val) + 134.0 * val
    for _ in range(2):
        z_est = base_z + sheer_alpha * S.sheer_z(x_est)
        bx = S.bow_stem_x(z_est)
        x_est = S.FORECASTLE_AFT_X + val * (bx - S.FORECASTLE_AFT_X)
    z = base_z + sheer_alpha * S.sheer_z(x_est)
    return x_est, z


def _build_main_hull(col, mats):
    """Loft the watertight main hull, forecastle/well/midships/poop upper sides,
    interior well-deck bulwarks, and stern counter closure.
    """
    bm = bmesh.new()
    mat_list = [
        mats["hull_black"],    # 0
        mats["hull_red"],      # 1
        mats["gold"],          # 2
        mats["white"],         # 3
        mats["deck_teak"],     # 4
    ]
    MAT_BLACK, MAT_RED, MAT_GOLD, MAT_WHITE, MAT_TEAK = 0, 1, 2, 3, 4

    t_aft, x_mid, t_fwd = _zone_x_grid()
    cols = (
        [("AFT", t) for t in t_aft[:-1]] +
        [("MID", x) for x in x_mid] +
        [("FWD", t) for t in t_fwd[1:]]
    )
    z_levels = _base_z_levels()
    n_cols = len(cols)
    n_rows = len(z_levels)

    # Create port (+Y) and starboard (-Y) vertex grids sharing centerline stem/stern/keel
    v_port = [[None] * n_cols for _ in range(n_rows)]
    v_stbd = [[None] * n_cols for _ in range(n_rows)]

    for r_idx, (bz, s_alpha) in enumerate(z_levels):
        for c_idx, c_spec in enumerate(cols):
            x, z = _col_x_and_z(c_spec, bz, s_alpha)
            hb = S.hull_half_beam(x, z)
            # Keep slight flat keel plate width along parallel midbody
            if r_idx == 0 and abs(x) < 108.0:
                hb = max(hb, 0.32 * (1.0 - (abs(x) / 108.0) ** 2))
            if hb < 1e-4:
                v = bm.verts.new((x, 0.0, z))
                v_port[r_idx][c_idx] = v
                v_stbd[r_idx][c_idx] = v
            else:
                v_port[r_idx][c_idx] = bm.verts.new((x, hb, z))
                v_stbd[r_idx][c_idx] = bm.verts.new((x, -hb, z))

    def _add_quad(va, vb, vc, vd, mat_idx, smooth=True):
        # Skip degenerate quads if vertices collapse identically
        pts = []
        for v in (va, vb, vc, vd):
            if v not in pts:
                pts.append(v)
        if len(pts) < 3:
            return
        try:
            f = bm.faces.new(pts)
        except ValueError:
            return
        f.material_index = mat_idx
        f.smooth = smooth

    # Stitch lower & main continuous hull quads up to C_DECK_Z + WELL_BULWARK_H
    for r in range(n_rows - 1):
        bz0, _ = z_levels[r]
        bz1, _ = z_levels[r + 1]
        z_mid = 0.5 * (bz0 + bz1)
        for c in range(n_cols - 1):
            x_c = 0.5 * (_col_x_and_z(cols[c], bz0, 0.0)[0] + _col_x_and_z(cols[c + 1], bz0, 0.0)[0])
            in_well = (S.FWD_WELL_AFT_X < x_c < S.FORECASTLE_AFT_X) or (S.AFT_WELL_AFT_X < x_c < S.SUPER_AFT_X)
            if z_mid <= S.PAINT_SPLIT_Z:
                m_idx = MAT_RED
            elif in_well and abs(bz0 - (S.C_DECK_Z + S.WELL_BULWARK_H - 0.30)) < 0.05:
                m_idx = MAT_GOLD
            elif in_well and bz0 >= S.C_DECK_Z + S.WELL_BULWARK_H - 0.15:
                m_idx = MAT_WHITE
            else:
                m_idx = MAT_BLACK

            # Port (+Y): outward normal points +Y
            _add_quad(v_port[r][c], v_port[r][c + 1], v_port[r + 1][c + 1], v_port[r + 1][c], m_idx)
            # Starboard (-Y): outward normal points -Y
            _add_quad(v_stbd[r][c + 1], v_stbd[r][c], v_stbd[r + 1][c], v_stbd[r + 1][c + 1], m_idx)

    # Close flat keel bottom (r = 0)
    for c in range(n_cols - 1):
        vp0, vp1 = v_port[0][c], v_port[0][c + 1]
        vs0, vs1 = v_stbd[0][c], v_stbd[0][c + 1]
        if vp0 == vs0 and vp1 == vs1:
            continue
        _add_quad(vs0, vs1, vp1, vp0, MAT_RED, smooth=False)

    # --------------------------------------------------------------------------
    # UPPER HULL ZONES ABOVE COMMON C-DECK BULWARK (sharing exact edge vertices!)
    # --------------------------------------------------------------------------
    top_r = n_rows - 1

    def _add_upper_zone(c_start, c_end, row_defs, inner_bulwark_floor=None):
        """Extrude upper strakes cleanly from top_r row for column slice [c_start..c_end]."""
        prev_p = [v_port[top_r][c] for c in range(c_start, c_end + 1)]
        prev_s = [v_stbd[top_r][c] for c in range(c_start, c_end + 1)]
        n_sub = len(prev_p)

        for bz_top, mat_idx in row_defs:
            next_p = []
            next_s = []
            for idx in range(n_sub):
                c_idx = c_start + idx
                x, z = _col_x_and_z(cols[c_idx], bz_top, 1.0)
                hb = S.hull_half_beam(x, z)
                if hb < 1e-4:
                    v = bm.verts.new((x, 0.0, z))
                    next_p.append(v)
                    next_s.append(v)
                else:
                    next_p.append(bm.verts.new((x, hb, z)))
                    next_s.append(bm.verts.new((x, -hb, z)))

            for idx in range(n_sub - 1):
                _add_quad(prev_p[idx], prev_p[idx + 1], next_p[idx + 1], next_p[idx], mat_idx)
                _add_quad(prev_s[idx + 1], prev_s[idx], next_s[idx], next_s[idx + 1], mat_idx)
            prev_p, prev_s = next_p, next_s

        # Optional thick inner bulwark & gunwale cap down to deck floor (Forecastle / Poop)
        if inner_bulwark_floor is not None:
            bulw_thick = 0.24
            gunw_p = []
            gunw_s = []
            in_p = []
            in_s = []
            for idx in range(n_sub):
                vp = prev_p[idx].co
                vs = prev_s[idx].co
                z_flr = inner_bulwark_floor + S.sheer_z(vp.x)
                hb_top = abs(vp.y)
                hb_in = max(0.0, hb_top - bulw_thick)
                if hb_in < 1e-4:
                    vg = bm.verts.new((max(vp.x - bulw_thick * 0.8, -S.HALF_LOA + 0.15) if vp.x < 0 else min(vp.x - bulw_thick * 0.8, vp.x), 0.0, vp.z))
                    vi = bm.verts.new((vg.co.x, 0.0, z_flr))
                    gunw_p.append(vg)
                    gunw_s.append(vg)
                    in_p.append(vi)
                    in_s.append(vi)
                else:
                    gunw_p.append(bm.verts.new((vp.x, hb_in, vp.z)))
                    gunw_s.append(bm.verts.new((vs.x, -hb_in, vs.z)))
                    in_p.append(bm.verts.new((vp.x, hb_in, z_flr)))
                    in_s.append(bm.verts.new((vs.x, -hb_in, z_flr)))

            for idx in range(n_sub - 1):
                # Top gunwale cap (teak or white)
                _add_quad(prev_p[idx], prev_p[idx + 1], gunw_p[idx + 1], gunw_p[idx], MAT_WHITE, smooth=False)
                _add_quad(gunw_s[idx], gunw_s[idx + 1], prev_s[idx + 1], prev_s[idx], MAT_WHITE, smooth=False)
                # Inner white bulwark face (skip interior centerline slice where port==stbd)
                if not (gunw_p[idx] == gunw_s[idx] and gunw_p[idx + 1] == gunw_s[idx + 1]):
                    _add_quad(gunw_p[idx], gunw_p[idx + 1], in_p[idx + 1], in_p[idx], MAT_WHITE, smooth=True)
                    _add_quad(in_s[idx], in_s[idx + 1], gunw_s[idx + 1], gunw_s[idx], MAT_WHITE, smooth=True)
            return prev_p, prev_s, gunw_p, gunw_s
        return prev_p, prev_s, None, None

    # Locate exact boundary column indices
    def _find_mid_col(target_x):
        for i, c_spec in enumerate(cols):
            if c_spec[0] == "MID" and abs(c_spec[1] - target_x) < 1e-3:
                return i
        raise RuntimeError(f"Column {target_x} not found")

    c_poop_end = _find_mid_col(S.POOP_FWD_X)          # -98.0
    c_super_aft = _find_mid_col(S.SUPER_AFT_X)        # -78.5
    c_super_fwd = _find_mid_col(S.SUPER_FWD_X)        # +75.5
    c_fc_start = _find_mid_col(S.FORECASTLE_AFT_X)    # +95.0

    # 1. Poop Deck upper hull [0 .. c_poop_end]
    poop_top_p, poop_top_s, _, _ = _add_upper_zone(
        0, c_poop_end,
        [
            (S.B_DECK_Z - S.GOLD_STRIPE_H, MAT_BLACK),
            (S.B_DECK_Z, MAT_GOLD),
            (S.B_DECK_Z + S.POOP_BULWARK_H, MAT_WHITE),
        ],
        inner_bulwark_floor=S.B_DECK_Z,
    )
    # Close vertical Poop Deck forward bulkhead at X = -98.0 (facing Aft Well Deck)
    _add_quad(
        v_stbd[top_r][c_poop_end], v_port[top_r][c_poop_end],
        poop_top_p[-1], poop_top_s[-1], MAT_WHITE, smooth=False
    )

    # 2. Midships upper hull [c_super_aft .. c_super_fwd] (Black + Gold Sheer Stripe up to B-Deck)
    _add_upper_zone(
        c_super_aft, c_super_fwd,
        [
            (S.B_DECK_Z - S.GOLD_STRIPE_H, MAT_BLACK),
            (S.B_DECK_Z, MAT_GOLD),
        ],
        inner_bulwark_floor=None,
    )

    # 3. Forecastle upper hull [c_fc_start .. n_cols - 1] (Black -> Gold -> White Forecastle)
    fc_top_p, fc_top_s, _, _ = _add_upper_zone(
        c_fc_start, n_cols - 1,
        [
            (S.B_DECK_Z - S.GOLD_STRIPE_H, MAT_BLACK),
            (S.B_DECK_Z, MAT_GOLD),
            (S.B_DECK_Z + S.FORECASTLE_BULWARK_H, MAT_WHITE),
        ],
        inner_bulwark_floor=S.B_DECK_Z,
    )
    # Close vertical Forecastle aft bulkhead at X = +95.0 (facing Fwd Well Deck)
    _add_quad(
        v_port[top_r][c_fc_start], v_stbd[top_r][c_fc_start],
        fc_top_s[0], fc_top_p[0], MAT_WHITE, smooth=False
    )

    # 4. Inner Well Deck Bulwarks (Fwd Well [c_super_fwd..c_fc_start] & Aft Well [c_poop_end..c_super_aft])
    for cs, ce in ((c_poop_end, c_super_aft), (c_super_fwd, c_fc_start)):
        bulw_t = 0.22
        wp_in, ws_in, wp_flr, ws_flr = [], [], [], []
        for c_idx in range(cs, ce + 1):
            pco = v_port[top_r][c_idx].co
            sco = v_stbd[top_r][c_idx].co
            z_flr = S.C_DECK_Z + S.sheer_z(pco.x)
            wp_in.append(bm.verts.new((pco.x, pco.y - bulw_t, pco.z)))
            ws_in.append(bm.verts.new((sco.x, sco.y + bulw_t, sco.z)))
            wp_flr.append(bm.verts.new((pco.x, pco.y - bulw_t, z_flr)))
            ws_flr.append(bm.verts.new((sco.x, sco.y + bulw_t, z_flr)))
        for idx in range(ce - cs):
            c_idx = cs + idx
            _add_quad(v_port[top_r][c_idx], v_port[top_r][c_idx + 1], wp_in[idx + 1], wp_in[idx], MAT_WHITE, smooth=False)
            _add_quad(ws_in[idx], ws_in[idx + 1], v_stbd[top_r][c_idx + 1], v_stbd[top_r][c_idx], MAT_WHITE, smooth=False)
            _add_quad(wp_in[idx], wp_in[idx + 1], wp_flr[idx + 1], wp_flr[idx], MAT_WHITE, smooth=False)
            _add_quad(ws_flr[idx], ws_flr[idx + 1], ws_in[idx + 1], ws_in[idx], MAT_WHITE, smooth=False)

    # --------------------------------------------------------------------------
    # CUSTOM REAL-WORLD HULL UV PROJECTION (1 UV TILE = 12 m x 6 m)
    # --------------------------------------------------------------------------
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    uv_layer = bm.loops.layers.uv.verify()
    for f in bm.faces:
        for loop in f.loops:
            co = loop.vert.co
            loop[uv_layer].uv = (co.x / 12.0, co.z / 6.0)

    obj = S.finalize_bmesh_to_object(
        bm, "Hull_Main", col, materials=mat_list,
        smooth_all=False, edge_split_deg=42.0, uv_mode=None
    )
    return obj


def _build_bilge_keels_and_strakes(col, mats):
    """Build port/starboard lower bilge keels and bow hawsepipe bolsters."""
    bm = bmesh.new()
    mat_list = [mats["hull_red"], mats["hull_black"], mats["iron_dark"]]

    # Bilge keels along turn of bilge X = [-46 .. +46 m]
    for side in (1, -1):
        pts_base_top = []
        pts_base_bot = []
        pts_tip = []
        n_seg = 24
        for i in range(n_seg + 1):
            x = -46.0 + 92.0 * (i / n_seg)
            # Bilge keel sits at ~45 deg around turn of bilge (z ~ -8.8, y ~ ±12.8)
            z = -8.75
            pos, n = S.hull_surface_point_and_normal(x, z, side)
            taper = math.sin(math.pi * (i / n_seg)) ** 0.35
            depth = 0.55 * taper
            pts_base_top.append(pos + Vector((0.0, 0.0, 0.07)) - n * 0.04)
            pts_base_bot.append(pos - Vector((0.0, 0.0, 0.07)) - n * 0.04)
            pts_tip.append(pos + n * depth)

        for i in range(n_seg):
            vbt0 = bm.verts.new(pts_base_top[i])
            vbt1 = bm.verts.new(pts_base_top[i + 1])
            vbb0 = bm.verts.new(pts_base_bot[i])
            vbb1 = bm.verts.new(pts_base_bot[i + 1])
            vt0 = bm.verts.new(pts_tip[i])
            vt1 = bm.verts.new(pts_tip[i + 1])
            if side > 0:
                bm.faces.new((vbt0, vbt1, vt1, vt0)).material_index = 0
                bm.faces.new((vt0, vt1, vbb1, vbb0)).material_index = 0
            else:
                bm.faces.new((vt0, vt1, vbt1, vbt0)).material_index = 0
                bm.faces.new((vbb0, vbb1, vt1, vt0)).material_index = 0

    # Port & Starboard heavy cast-iron hawsepipe rim bolsters (centered at X=126.4, Z=10.75)
    for side in (1, -1):
        pos, n = S.hull_surface_point_and_normal(126.4, 10.75, side)
        up = Vector((0.0, 0.0, 1.0))
        right = up.cross(n).normalized()
        up_t = n.cross(right).normalized()
        ring_out = []
        ring_in = []
        segs = 18
        for k in range(segs):
            ang = 2.0 * math.pi * k / segs
            ca, sa = math.cos(ang), math.sin(ang)
            off = right * (ca * 0.44) + up_t * (sa * 0.64)
            ring_out.append(bm.verts.new(pos + off + n * 0.04))
            ring_in.append(bm.verts.new(pos + off * 0.58 - n * 0.06))
        for k in range(segs):
            kn = (k + 1) % segs
            f = bm.faces.new((ring_out[k], ring_out[kn], ring_in[kn], ring_in[k]))
            f.material_index = 1
            f.smooth = True
        # Dark recessed hawsepipe cavity
        f_hole = bm.faces.new(ring_in)
        f_hole.material_index = 2
        f_hole.smooth = False

    S.finalize_bmesh_to_object(
        bm, "Hull_BilgeKeels_and_Hawses", col, materials=mat_list,
        smooth_all=True, edge_split_deg=45.0, uv_mode="BOX", uv_scale=0.15
    )


def _build_stern_propulsion_and_rudder(col, mats):
    """Build sternpost skeg frame, rudder, shaft bossings, and 3 bronze propellers."""
    bm_skeg = bmesh.new()
    # Narrow sternpost/keel shoe framing the center propeller aperture [-117.5..-125.0]
    # Lower keel shoe [-125.2 .. -117.0], Z = [-10.54 .. -9.75]
    S.bm_add_prism_x(bm_skeg, -125.2, -117.0, 0.0, 0.24, 0.30, -10.54, -10.54, -9.80, -9.80, mat_idx=0)
    # Upper stern arch/rudder post [-125.2 .. -124.2], Z = [-10.54 .. -0.20]
    S.bm_add_prism_x(bm_skeg, -125.2, -124.1, 0.0, 0.24, 0.24, -10.54, -10.54, -0.25, -0.25, mat_idx=0)
    # Forward propeller bossing post
    S.bm_add_prism_x(bm_skeg, -122.2, -117.8, 0.0, 0.25, 0.42, -7.8, -8.5, -4.5, -0.25, mat_idx=0)

    # Port & Starboard streamlined wing propeller shaft bossings ("spectacle frames")
    for side in (1, -1):
        n_seg = 12
        rings = []
        for i in range(n_seg + 1):
            t = i / n_seg
            x = -99.0 - 17.8 * t
            y_center = side * (3.1 + 1.40 * t)
            z_center = -6.70
            r_y = 1.45 * (1.0 - 0.56 * t) + 0.12
            r_z = 1.15 * (1.0 - 0.46 * t) + 0.12
            # Smoothly flare toward hull skeg horizontally
            ring = []
            for k in range(16):
                ang = 2.0 * math.pi * k / 16
                ca, sa = math.cos(ang), math.sin(ang)
                # Blend inner edge toward hull centerline at forward root
                y_pt = y_center + ca * r_y
                if side * y_pt < side * (y_center - 0.2) and t < 0.7:
                    y_pt -= side * (1.0 - t) * 1.6 * max(0.0, -side * ca)
                ring.append(bm_skeg.verts.new((x, y_pt, z_center + sa * r_z)))
            rings.append(ring)
        for i in range(n_seg):
            for k in range(16):
                kn = (k + 1) % 16
                f = bm_skeg.faces.new((rings[i][k], rings[i][kn], rings[i + 1][kn], rings[i + 1][k]))
                f.material_index = 0
                f.smooth = True
        bm_skeg.faces.new(list(reversed(rings[-1]))).material_index = 0

    S.finalize_bmesh_to_object(
        bm_skeg, "Hull_SternFrame_and_Bossings", col, materials=[mats["hull_red"]],
        smooth_all=True, edge_split_deg=42.0, uv_mode="BOX", uv_scale=0.15
    )

    # Massive streamlined steel Rudder [-125.0 .. -129.8 m], Z = [-10.45 .. -0.45]
    bm_rud = bmesh.new()
    nz_r = 12
    nx_r = 10
    r_grid = []
    for kz in range(nz_r):
        zt = kz / (nz_r - 1)
        z = -10.45 + 10.0 * zt
        chord = 4.65 - 0.85 * ((1.0 - zt) ** 1.4)
        grid_row = []
        for kx in range(nx_r):
            xt = kx / (nx_r - 1)  # 0 at leading edge (-125.05), 1 at trailing edge
            x = -125.05 - chord * xt
            # Hydrofoil NACA-like symmetric half-thickness
            thick = 0.28 * (1.25 * math.sqrt(max(xt, 0.0)) - 0.95 * xt - 0.22 * xt * xt)
            thick = max(0.02, thick)
            grid_row.append((x, thick, z))
        r_grid.append(grid_row)

    vp_r = [[bm_rud.verts.new((pt[0], pt[1], pt[2])) for pt in row] for row in r_grid]
    vs_r = [[bm_rud.verts.new((pt[0], -pt[1], pt[2])) for pt in row] for row in r_grid]
    for kz in range(nz_r - 1):
        for kx in range(nx_r - 1):
            bm_rud.faces.new((vp_r[kz][kx], vp_r[kz + 1][kx], vp_r[kz + 1][kx + 1], vp_r[kz][kx + 1])).smooth = True
            bm_rud.faces.new((vs_r[kz][kx + 1], vs_r[kz + 1][kx + 1], vs_r[kz + 1][kx], vs_r[kz][kx])).smooth = True
    # Trailing edge & top/bottom caps + leading post + pintles
    for kz in range(nz_r - 1):
        bm_rud.faces.new((vp_r[kz][-1], vp_r[kz + 1][-1], vs_r[kz + 1][-1], vs_r[kz][-1])).smooth = False
        bm_rud.faces.new((vs_r[kz][0], vs_r[kz + 1][0], vp_r[kz + 1][0], vp_r[kz][0])).smooth = False
    for kx in range(nx_r - 1):
        bm_rud.faces.new((vp_r[0][kx], vp_r[0][kx + 1], vs_r[0][kx + 1], vs_r[0][kx])).smooth = False
        bm_rud.faces.new((vs_r[-1][kx], vs_r[-1][kx + 1], vp_r[-1][kx + 1], vp_r[-1][kx])).smooth = False

    # Rudder stock shaft ascending into stern counter + 5 pintle knuckles
    S.bm_add_cylinder_segment(bm_rud, (-125.15, 0.0, -10.50), (-125.15, 0.0, 0.4), 0.34, 0.34, segs=16, smooth=True)
    for zp in (-9.8, -7.6, -5.4, -3.2, -1.0):
        S.bm_add_cylinder_segment(bm_rud, (-125.05, 0.0, zp - 0.16), (-125.05, 0.0, zp + 0.16), 0.40, 0.40, segs=14)

    S.finalize_bmesh_to_object(
        bm_rud, "Hull_Rudder", col, materials=[mats["hull_red"]],
        smooth_all=True, edge_split_deg=42.0, uv_mode="BOX", uv_scale=0.15
    )

    # 3 Manganese Bronze Propellers (2 Wing D=7.16m, 1 Center D=5.03m)
    bm_prop = bmesh.new()

    def _add_propeller(center, radius, n_blades=3, pitch_sign=1.0):
        cx, cy, cz = center
        hub_r = radius * 0.19
        # Shaft & streamlined conical tail cap
        S.bm_add_cylinder_segment(bm_prop, (cx + 1.0, cy, cz), (cx - 0.75, cy, cz), hub_r * 0.85, hub_r, segs=18)
        S.bm_add_cylinder_segment(bm_prop, (cx - 0.75, cy, cz), (cx - 1.55, cy, cz), hub_r, 0.04, segs=18)

        # Twisted elliptical airfoil blades
        for b in range(n_blades):
            theta0 = 2.0 * math.pi * b / n_blades
            n_rad = 9
            n_ch = 7
            # Build front and back surfaces of blade
            surf_a = []
            surf_b = []
            for ir in range(n_rad):
                rt = ir / (n_rad - 1)
                r = hub_r * 0.85 + (radius - hub_r * 0.85) * rt
                # Elliptical blade chord peaking at 55% span
                chord = radius * 0.36 * math.sin(math.pi * (0.15 + 0.82 * rt))
                thick_max = radius * 0.036 * (1.0 - 0.78 * rt)
                pitch = pitch_sign * (0.78 - 0.36 * rt)  # helical pitch angle
                row_a, row_b = [], []
                for ic in range(n_ch):
                    ct = (ic / (n_ch - 1)) * 2.0 - 1.0  # -1 .. +1 across chord
                    c_off = ct * chord * 0.5
                    # Local airfoil thickness
                    th = thick_max * math.sqrt(max(0.0, 1.0 - ct * ct))
                    # Blade lies in YZ radial dir (theta0), chord rotated by pitch into X
                    rad_dir = Vector((0.0, math.cos(theta0), math.sin(theta0)))
                    tan_dir = Vector((0.0, -math.sin(theta0), math.cos(theta0)))
                    fwd_dir = Vector((1.0, 0.0, 0.0))
                    chord_dir = tan_dir * math.cos(pitch) + fwd_dir * math.sin(pitch)
                    norm_dir = -tan_dir * math.sin(pitch) + fwd_dir * math.cos(pitch)
                    base_p = Vector((cx - 0.25, cy, cz)) + rad_dir * r + chord_dir * c_off
                    row_a.append(bm_prop.verts.new(base_p + norm_dir * th))
                    row_b.append(bm_prop.verts.new(base_p - norm_dir * th))
                surf_a.append(row_a)
                surf_b.append(row_b)

            for ir in range(n_rad - 1):
                for ic in range(n_ch - 1):
                    bm_prop.faces.new((surf_a[ir][ic], surf_a[ir + 1][ic], surf_a[ir + 1][ic + 1], surf_a[ir][ic + 1])).smooth = True
                    bm_prop.faces.new((surf_b[ir][ic + 1], surf_b[ir + 1][ic + 1], surf_b[ir + 1][ic], surf_b[ir][ic])).smooth = True
            for ir in range(n_rad - 1):
                bm_prop.faces.new((surf_a[ir][0], surf_b[ir][0], surf_b[ir + 1][0], surf_a[ir + 1][0])).smooth = True
                bm_prop.faces.new((surf_b[ir][-1], surf_a[ir][-1], surf_a[ir + 1][-1], surf_b[ir + 1][-1])).smooth = True
            for ic in range(n_ch - 1):
                bm_prop.faces.new((surf_a[-1][ic], surf_b[-1][ic], surf_b[-1][ic + 1], surf_a[-1][ic + 1])).smooth = True

    _add_propeller((-117.4, 4.50, -6.70), 3.58, n_blades=3, pitch_sign=1.0)
    _add_propeller((-117.4, -4.50, -6.70), 3.58, n_blades=3, pitch_sign=-1.0)
    _add_propeller((-123.3, 0.0, -7.00), 2.515, n_blades=3, pitch_sign=1.0)

    S.finalize_bmesh_to_object(
        bm_prop, "Hull_Propellers", col, materials=[mats["bronze"]],
        smooth_all=True, edge_split_deg=55.0, uv_mode="BOX", uv_scale=0.3
    )


def _build_portholes(col, mats):
    """Place ~900+ historically positioned 3D brass/glass portholes flush on the curved hull."""
    bm_brass = bmesh.new()
    bm_glass = bmesh.new()

    def _add_porthole(x, z_base, side, radius=0.21, z_sheer_weight=1.0):
        z = z_base + z_sheer_weight * S.sheer_z(x)
        if z < S.PAINT_SPLIT_Z + 0.45:
            return
        hb = S.hull_half_beam(x, z)
        if hb < 0.35:
            return
        pos, n = S.hull_surface_point_and_normal(x, z, side)
        up = Vector((0.0, 0.0, 1.0))
        right = up.cross(n).normalized()
        up_t = n.cross(right).normalized()

        segs = 10
        r_out = radius
        r_in = radius * 0.72
        ring_back_out, ring_front_out, ring_front_in, ring_back_in = [], [], [], []
        for k in range(segs):
            ang = 2.0 * math.pi * k / segs
            off = right * math.cos(ang) + up_t * math.sin(ang)
            ring_back_out.append(bm_brass.verts.new(pos + off * r_out - n * 0.015))
            ring_front_out.append(bm_brass.verts.new(pos + off * r_out + n * 0.045))
            ring_front_in.append(bm_brass.verts.new(pos + off * r_in + n * 0.045))
            ring_back_in.append(bm_brass.verts.new(pos + off * r_in - n * 0.005))

        for k in range(segs):
            kn = (k + 1) % segs
            bm_brass.faces.new((ring_back_out[k], ring_back_out[kn], ring_front_out[kn], ring_front_out[k])).smooth = True
            bm_brass.faces.new((ring_front_out[k], ring_front_out[kn], ring_front_in[kn], ring_front_in[k])).smooth = False
            bm_brass.faces.new((ring_front_in[k], ring_front_in[kn], ring_back_in[kn], ring_back_in[k])).smooth = True

        # Dark reflective glass lens recessed slightly inside bezel
        g_verts = []
        for k in range(segs):
            ang = 2.0 * math.pi * k / segs
            off = right * math.cos(ang) + up_t * math.sin(ang)
            g_verts.append(bm_glass.verts.new(pos + off * (r_in * 1.03) + n * 0.012))
        gf = bm_glass.faces.new(g_verts)
        gf.smooth = False

    def _x_series(x0, x1, step):
        n = max(1, int(round(abs(x1 - x0) / step)))
        return [x0 + (x1 - x0) * (i / n) for i in range(n + 1)]

    for side in (1, -1):
        # 1. Forecastle white strake row (+96.5 .. +132.5)
        for x in _x_series(96.8, 132.2, 2.55):
            _add_porthole(x, S.B_DECK_Z + 0.54, side, radius=0.19)

        # 2. C-Deck (Shelter Deck) row: under Forecastle, Midships, and Poop Deck (omitting open Well Decks & bow plaque)
        for x in _x_series(96.5, 114.5, 2.55):
            _add_porthole(x, S.C_DECK_Z + 1.38, side, radius=0.22)
        for x in _x_series(-76.5, 73.5, 1.52):
            _add_porthole(x, S.C_DECK_Z + 1.38, side, radius=0.22)
        for x in _x_series(-128.0, -99.5, 2.65):
            _add_porthole(x, S.C_DECK_Z + 1.38, side, radius=0.21)

        # 3. D-Deck row: continuous beneath all zones, dense paired dining saloon portholes midships
        for x in _x_series(78.0, 125.0, 2.45):
            _add_porthole(x, S.D_DECK_Z + 1.48, side, radius=0.22)
        for x in _x_series(-74.0, 74.0, 1.48):
            # Dense paired rhythm in midships dining room [-15 .. +45]
            if -15.0 <= x <= 45.0:
                _add_porthole(x - 0.28, S.D_DECK_Z + 1.48, side, radius=0.20)
                _add_porthole(x + 0.28, S.D_DECK_Z + 1.48, side, radius=0.20)
            else:
                _add_porthole(x, S.D_DECK_Z + 1.48, side, radius=0.22)
        for x in _x_series(-124.0, -78.0, 2.45):
            _add_porthole(x, S.D_DECK_Z + 1.48, side, radius=0.21)

        # 4. E-Deck row: continuous [-119 .. +120]
        for x in _x_series(-119.0, 120.0, 2.42):
            _add_porthole(x, S.E_DECK_Z + 1.42, side, radius=0.20, z_sheer_weight=0.75)

        # 5. F-Deck row: stays cleanly above waterline [+0.20 + 0.45]
        for x in _x_series(-108.0, 112.0, 2.75):
            _add_porthole(x, S.F_DECK_Z + 1.85, side, radius=0.19, z_sheer_weight=0.45)

    S.finalize_bmesh_to_object(
        bm_brass, "Hull_Portholes_Brass", col, materials=[mats["brass"]],
        smooth_all=True, edge_split_deg=50.0, uv_mode="BOX", uv_scale=1.0
    )
    S.finalize_bmesh_to_object(
        bm_glass, "Hull_Portholes_Glass", col, materials=[mats["glass_window"]],
        smooth_all=False, uv_mode="BOX", uv_scale=1.0
    )


def _build_anchors(col, mats):
    """Build port, starboard, and centerline Hall's stockless bower anchors."""
    bm = bmesh.new()

    def _add_bower_anchor(pos: Vector, outward_n: Vector, scale: float = 1.0):
        n = outward_n.normalized()
        up = Vector((0.0, 0.0, 1.0))
        right = up.cross(n).normalized()
        up_t = n.cross(right).normalized()
        rot_m = Matrix((right, up_t, n)).transposed().to_euler()

        # Crown block resting snugly against hull
        S.bm_add_box(bm, pos + n * (0.20 * scale) - up_t * (0.78 * scale),
                   (1.42 * scale, 0.56 * scale, 0.44 * scale), rot_euler=rot_m)
        # Heavy tapered shank ascending directly into hawsepipe hole
        S.bm_add_cylinder_segment(
            bm,
            pos + n * (0.18 * scale) - up_t * (0.78 * scale),
            pos - n * (0.22 * scale) + up_t * (0.92 * scale),
            0.20 * scale, 0.15 * scale, segs=10
        )
        # Twin curved anchor flukes pointing up/outward flush against hull
        for sgn in (-1.0, 1.0):
            base = pos + right * (sgn * 0.54 * scale) + n * (0.26 * scale) - up_t * (0.82 * scale)
            mid = pos + right * (sgn * 0.56 * scale) + n * (0.38 * scale) + up_t * (0.04 * scale)
            tip = pos + right * (sgn * 0.50 * scale) + n * (0.28 * scale) + up_t * (0.78 * scale)
            S.bm_add_cylinder_segment(bm, base, mid, 0.22 * scale, 0.18 * scale, segs=8)
            S.bm_add_cylinder_segment(bm, mid, tip, 0.18 * scale, 0.04 * scale, segs=8)

    # Port & Starboard bower anchors seated snugly on curved bow into hawsepipe at Z=10.75
    for side in (1, -1):
        p, n = S.hull_surface_point_and_normal(126.4, 10.05, side)
        _add_bower_anchor(p, n, scale=1.02)

    # Centerline spare bower anchor tucked cleanly into stem hawsepipe
    z_c = S.B_DECK_Z + S.sheer_z(134.0) - 1.55
    bx_c = S.bow_stem_x(z_c)
    _add_bower_anchor(Vector((bx_c - 0.14, 0.0, z_c)), Vector((1.0, 0.0, 0.0)), scale=0.95)

    S.finalize_bmesh_to_object(
        bm, "Hull_Anchors", col, materials=[mats["iron_dark"]],
        smooth_all=True, edge_split_deg=42.0, uv_mode="BOX", uv_scale=0.5
    )


def _text_to_curved_hull_mesh(text_str: str, font_obj, size: float, space_char: float,
                              col, mat, name: str, map_vertex_fn):
    """Convert 3D font text into mesh and conform every vertex onto curved hull skin."""
    curve = bpy.data.curves.new(name=f"_tmp_{name}", type='FONT')
    curve.body = text_str
    curve.font = font_obj
    curve.size = size
    curve.space_character = space_char
    curve.align_x = 'CENTER'
    curve.align_y = 'CENTER'
    curve.extrude = 0.025
    curve.resolution_u = 4

    tmp_obj = bpy.data.objects.new(f"_tmp_{name}", curve)
    col.objects.link(tmp_obj)
    depsgraph = bpy.context.evaluated_depsgraph_get()
    eval_obj = tmp_obj.evaluated_get(depsgraph)
    mesh = bpy.data.meshes.new_from_object(eval_obj)

    col.objects.unlink(tmp_obj)
    bpy.data.objects.remove(tmp_obj)
    bpy.data.curves.remove(curve)

    # Map local (lx, ly, lz_extrude) onto hull surface
    for v in mesh.vertices:
        v.co = map_vertex_fn(v.co.x, v.co.y, v.co.z)

    mesh.name = name
    obj = bpy.data.objects.new(name, mesh)
    col.objects.link(obj)
    S.assign_materials(obj, [mat])
    return obj


def build_hull_lettering(col_lettering, mats):
    """Create 3D gilded 'T I T A N I C' bow lettering (Port & Stbd) and counter stern lettering."""
    font = bpy.data.fonts.load("C:/Windows/Fonts/times.ttf", check_existing=True)
    objs = []

    # 1. Port & Starboard Bow 'T I T A N I C' just below Forecastle Gold Sheer Stripe
    for side, tag in ((1, "Port"), (-1, "Starboard")):
        x_center = 119.5

        def _map_bow(lx, ly, lz, _side=side):
            # When viewing Starboard (-Y) from outside, left-to-right is -X -> +X (lx_sign = +1)
            # When viewing Port (+Y) from outside, left-to-right is +X -> -X (lx_sign = -1)
            x = x_center + (-lx if _side > 0 else lx)
            z_stripe = S.B_DECK_Z + S.sheer_z(x) - 0.68
            z = z_stripe + ly
            p, n = S.hull_surface_point_and_normal(x, z, _side)
            return p + n * (0.045 + lz)

        objs.append(_text_to_curved_hull_mesh(
            "TITANIC", font, size=0.78, space_char=1.46,
            col=col_lettering, mat=mats["gold"],
            name=f"Hull_Lettering_Bow_{tag}", map_vertex_fn=_map_bow
        ))

    # 2. Elliptical Counter Stern 'TITANIC' and 'LIVERPOOL' below Poop gold stripe
    def _map_stern_arc(lx, ly, lz, z_offset):
        # Viewing stern from aft (-X looking +X): left-to-right is +Y (Port) to -Y (Starboard)
        # Map lx onto arc angle/Y across stern counter
        y_target = -lx
        z = S.B_DECK_Z + S.sheer_z(-132.5) + z_offset + ly
        # Solve stern contour X for y_target around [-134.53 .. -126.0]
        sx = S.stern_profile_x(z)
        best_x = sx + 0.15
        for step in range(40):
            x_cand = sx + (step / 39.0) * 8.0
            if S.hull_half_beam(x_cand, z) >= abs(y_target):
                best_x = x_cand
                break
        hb = S.hull_half_beam(best_x, z)
        y_clamped = max(-hb * 0.96, min(hb * 0.96, y_target))
        # Outward aft normal along elliptical counter
        n = Vector((-0.90, 0.40 * (1.0 if y_clamped >= 0 else -1.0) * (abs(y_clamped) / max(hb, 0.5)), -0.35)).normalized()
        return Vector((best_x, y_clamped, z)) + n * (0.05 + lz)

    objs.append(_text_to_curved_hull_mesh(
        "TITANIC", font, size=0.68, space_char=1.35,
        col=col_lettering, mat=mats["gold"],
        name="Hull_Lettering_Stern_Titanic",
        map_vertex_fn=lambda lx, ly, lz: _map_stern_arc(lx, ly, lz, -1.05)
    ))
    objs.append(_text_to_curved_hull_mesh(
        "LIVERPOOL", font, size=0.50, space_char=1.30,
        col=col_lettering, mat=mats["gold"],
        name="Hull_Lettering_Stern_Liverpool",
        map_vertex_fn=lambda lx, ly, lz: _map_stern_arc(lx, ly, lz, -1.85)
    ))
    return objs


def build(col_hull, col_lettering, mats):
    """Build complete Step 2 Hull, Propulsion, Portholes, Anchors, and Lettering."""
    _build_main_hull(col_hull, mats)
    _build_bilge_keels_and_strakes(col_hull, mats)
    _build_stern_propulsion_and_rudder(col_hull, mats)
    _build_portholes(col_hull, mats)
    _build_anchors(col_hull, mats)
    build_hull_lettering(col_lettering, mats)
