"""Build RMS Titanic's 4 elliptical raked White Star Buff funnels (with open
internal baffles, steam pipes, triple-chime brass whistles, ladders, and 32 stays),
Foremast (with Crow's Nest & derrick boom), Mainmast, Jackstaff/Flagstaff,
standing rigging, and 4-wire Marconi wireless aerial.
"""

import math
import bpy
import bmesh
from mathutils import Vector, Matrix

import titanic_spec as S


def _build_four_funnels(col_fm, col_rig, mats):
    """Build 4 elliptical raked funnels, boiler casings, open baffle tops, whistles, and guy stays."""
    bm_fun = bmesh.new()
    bm_stays = bmesh.new()

    mat_list = [
        mats["funnel_buff"],   # 0
        mats["funnel_black"],  # 1
        mats["white"],         # 2
        mats["iron_dark"],     # 3
        mats["brass"],         # 4
    ]
    BUFF, FBLK, W, IRON, BRASS = 0, 1, 2, 3, 4

    rake_rad = math.radians(S.FUNNEL_RAKE_DEG)
    rake_dx = -math.tan(rake_rad)  # Aft tilt (-X per +Z)
    axis_dir = Vector((rake_dx, 0.0, 1.0)).normalized()

    # Exact roof heights beneath each funnel on Boat Deckhouses
    funnel_specs = [
        # (idx, x_base, z_deck_roof, z_top, has_whistle)
        (1, S.FUNNEL_X[0], S.BOAT_DECK_Z + S.sheer_z(S.FUNNEL_X[0]) + 2.75, 35.65, True),
        (2, S.FUNNEL_X[1], S.BOAT_DECK_Z + S.sheer_z(S.FUNNEL_X[1]) + 2.78, 35.45, True),
        (3, S.FUNNEL_X[2], S.BOAT_DECK_Z + S.sheer_z(S.FUNNEL_X[2]) + 2.60, 35.25, False),
        (4, S.FUNNEL_X[3], S.BOAT_DECK_Z + S.sheer_z(S.FUNNEL_X[3]) + 2.40, 35.40, False),
    ]

    segs = 48
    a = S.FUNNEL_SEMI_A
    b = S.FUNNEL_SEMI_B

    for f_num, x_base, z_roof, z_top, has_whistle in funnel_specs:
        # Sloped elliptical boiler casing base skirt rising 1.15 m above deckhouse roof
        z_skirt_top = z_roof + 1.15
        ring_skirt_bot = []
        ring_skirt_top = []
        for k in range(segs):
            ang = 2.0 * math.pi * k / segs
            ca, sa = math.cos(ang), math.sin(ang)
            # Casing flare slightly wider at base
            p_b = Vector((x_base + ca * (a + 0.42), sa * (b + 0.36), z_roof - 0.15))
            dx_sk = rake_dx * (z_skirt_top - z_roof)
            p_t = Vector((x_base + dx_sk + ca * (a + 0.06), sa * (b + 0.06), z_skirt_top))
            ring_skirt_bot.append(bm_fun.verts.new(p_b))
            ring_skirt_top.append(bm_fun.verts.new(p_t))
        for k in range(segs):
            kn = (k + 1) % segs
            f = bm_fun.faces.new((ring_skirt_bot[k], ring_skirt_bot[kn], ring_skirt_top[kn], ring_skirt_top[k]))
            f.material_index = W
            f.smooth = True
        # Dark iron base collar ring
        ring_col_top = []
        for k in range(segs):
            ang = 2.0 * math.pi * k / segs
            ca, sa = math.cos(ang), math.sin(ang)
            dx_c = rake_dx * (z_skirt_top + 0.25 - z_roof)
            ring_col_top.append(bm_fun.verts.new((x_base + dx_c + ca * (a + 0.07), sa * (b + 0.07), z_skirt_top + 0.25)))
        for k in range(segs):
            kn = (k + 1) % segs
            f = bm_fun.faces.new((ring_skirt_top[k], ring_skirt_top[kn], ring_col_top[kn], ring_col_top[k]))
            f.material_index = IRON
            f.smooth = True

        # Funnel Shaft: horizontal Z rings from z_skirt_top to z_top
        # Lower 75% White Star Buff, Upper 25% Black Top (~4.1 m)
        z_black_start = z_top - 4.15
        z_rings = [
            (z_skirt_top + 0.10, BUFF),
            (z_skirt_top + 3.80, BUFF),
            (z_skirt_top + 7.60, BUFF),
            (z_black_start, FBLK),
            (z_top - 0.22, FBLK),
            (z_top, FBLK),
        ]

        # Outer cylinder + inner recessed top cavity (3.6 m deep)
        outer_rings = []
        for zr, _ in z_rings:
            dx = rake_dx * (zr - z_roof)
            ring = []
            for k in range(segs):
                ang = 2.0 * math.pi * k / segs
                ring.append(bm_fun.verts.new((x_base + dx + math.cos(ang) * a, math.sin(ang) * b, zr)))
            outer_rings.append(ring)

        for ir in range(len(z_rings) - 1):
            m_idx = z_rings[ir][1]
            for k in range(segs):
                kn = (k + 1) % segs
                f = bm_fun.faces.new((outer_rings[ir][k], outer_rings[ir][kn], outer_rings[ir + 1][kn], outer_rings[ir + 1][k]))
                f.material_index = m_idx
                f.smooth = True

        # Top rim thickness (0.18 m) and deep open dark interior cavity
        wall_t = 0.18
        ring_rim_in = []
        ring_deep_in = []
        z_deep = z_top - 3.80
        dx_top = rake_dx * (z_top - z_roof)
        dx_deep = rake_dx * (z_deep - z_roof)
        for k in range(segs):
            ang = 2.0 * math.pi * k / segs
            ca, sa = math.cos(ang), math.sin(ang)
            ring_rim_in.append(bm_fun.verts.new((x_base + dx_top + ca * (a - wall_t), sa * (b - wall_t), z_top)))
            ring_deep_in.append(bm_fun.verts.new((x_base + dx_deep + ca * (a - wall_t), sa * (b - wall_t), z_deep)))

        for k in range(segs):
            kn = (k + 1) % segs
            f_rim = bm_fun.faces.new((outer_rings[-1][k], outer_rings[-1][kn], ring_rim_in[kn], ring_rim_in[k]))
            f_rim.material_index = FBLK
            f_rim.smooth = False
            f_in = bm_fun.faces.new((ring_rim_in[k], ring_rim_in[kn], ring_deep_in[kn], ring_deep_in[k]))
            f_in.material_index = FBLK
            f_in.smooth = True
        bm_fun.faces.new(list(reversed(ring_deep_in))).material_index = IRON

        # Internal baffle grates & flue pipes visible inside open funnel top
        for bx_rel in (-1.6, 0.0, 1.6):
            p0 = Vector((x_base + dx_top + bx_rel, -(b - 0.35), z_top - 0.55))
            p1 = Vector((x_base + dx_top + bx_rel, (b - 0.35), z_top - 0.55))
            S.bm_add_cylinder_segment(bm_fun, p0, p1, 0.06, 0.06, segs=6, mat_idx=IRON)
        for by_rel in (-1.1, 1.1):
            p0 = Vector((x_base + dx_top - (a - 0.4), by_rel, z_top - 0.55))
            p1 = Vector((x_base + dx_top + (a - 0.4), by_rel, z_top - 0.55))
            S.bm_add_cylinder_segment(bm_fun, p0, p1, 0.06, 0.06, segs=6, mat_idx=IRON)
        if f_num <= 3:
            for fx_off in (-1.25, 1.25):
                pb = Vector((x_base + dx_deep + fx_off, 0.0, z_deep + 0.1))
                pt = Vector((x_base + dx_top + fx_off - 0.18, 0.0, z_top - 1.1))
                S.bm_add_cylinder_segment(bm_fun, pb, pt, 0.72, 0.72, segs=14, mat_idx=IRON)

        # 5 Raised Steel Seam Bands (at 18%, 38%, 58%, 75% paint split, 97% rim)
        for z_band, m_b in (
            (z_skirt_top + 2.8, BUFF),
            (z_skirt_top + 6.2, BUFF),
            (z_skirt_top + 9.6, BUFF),
            (z_black_start, FBLK),
            (z_top - 0.18, FBLK),
        ):
            dx_b = rake_dx * (z_band - z_roof)
            rb_0, rb_1 = [], []
            for k in range(segs):
                ang = 2.0 * math.pi * k / segs
                ca, sa = math.cos(ang), math.sin(ang)
                rb_0.append(bm_fun.verts.new((x_base + dx_b + ca * (a + 0.045), sa * (b + 0.045), z_band - 0.06)))
                rb_1.append(bm_fun.verts.new((x_base + dx_b + ca * (a + 0.045), sa * (b + 0.045), z_band + 0.06)))
            for k in range(segs):
                kn = (k + 1) % segs
                f = bm_fun.faces.new((rb_0[k], rb_0[kn], rb_1[kn], rb_1[k]))
                f.material_index = m_b
                f.smooth = True

        # Forward Steam Pipe & Triple-Chime Brass Whistles (Funnels #1 & #2) + Aft Steam Escape Pipe
        z_wh = z_black_start + 1.15
        dx_wh = rake_dx * (z_wh - z_roof)
        if has_whistle:
            # Tall forward steam pipe hugging front edge of funnel
            p_pipe_bot = Vector((x_base + a + 0.16, 0.0, z_skirt_top))
            p_pipe_top = Vector((x_base + dx_wh + a + 0.16, 0.0, z_wh + 0.45))
            S.bm_add_cylinder_segment(bm_fun, p_pipe_bot, p_pipe_top, 0.13, 0.13, segs=10, mat_idx=BUFF)
            # Triple-chime polished brass whistle bells
            for wy in (-0.24, 0.0, 0.24):
                pw0 = Vector((p_pipe_top.x + 0.14, wy, z_wh - 0.10))
                pw1 = Vector((p_pipe_top.x + 0.14, wy, z_wh + 0.65))
                S.bm_add_cylinder_segment(bm_fun, pw0, pw1, 0.095, 0.105, segs=10, mat_idx=BRASS)
            S.bm_add_box(bm_fun, (p_pipe_top.x + 0.07, 0.0, z_wh - 0.08), (0.24, 0.62, 0.12), mat_idx=BRASS)

        # Aft escape pipe (all 4 funnels; shorter on Funnel #4)
        z_aft_top = z_top - (0.35 if f_num <= 3 else 3.2)
        dx_aft = rake_dx * (z_aft_top - z_roof)
        p_ab = Vector((x_base - a - 0.15, 0.0, z_skirt_top))
        p_at = Vector((x_base + dx_aft - a - 0.15, 0.0, z_aft_top))
        S.bm_add_cylinder_segment(bm_fun, p_ab, p_at, 0.12, 0.12, segs=10, mat_idx=FBLK if f_num <= 3 else BUFF)

        # Vertical Iron Climbing Ladder up aft-port side of funnel
        l_ang = math.radians(162.0)
        ca_l, sa_l = math.cos(l_ang), math.sin(l_ang)
        z_lad_top = z_top - 0.55
        dx_lt = rake_dx * (z_lad_top - z_roof)
        for ry_off in (-0.18, 0.18):
            p0 = Vector((x_base + ca_l * (a + 0.12), sa_l * (b + 0.12) + ry_off, z_skirt_top))
            p1 = Vector((x_base + dx_lt + ca_l * (a + 0.12), sa_l * (b + 0.12) + ry_off, z_lad_top))
            S.bm_add_cylinder_segment(bm_fun, p0, p1, 0.028, 0.028, segs=6, mat_idx=IRON)
        n_rungs = 36
        for ir in range(1, n_rungs):
            rt = ir / n_rungs
            zr = z_skirt_top + (z_lad_top - z_skirt_top) * rt
            dxr = rake_dx * (zr - z_roof)
            p_r0 = Vector((x_base + dxr + ca_l * (a + 0.12), sa_l * (b + 0.12) - 0.18, zr))
            p_r1 = Vector((x_base + dxr + ca_l * (a + 0.12), sa_l * (b + 0.12) + 0.18, zr))
            S.bm_add_cylinder_segment(bm_fun, p_r0, p_r1, 0.018, 0.018, segs=6, mat_idx=IRON)

        # 8 Funnel Guy Stays (taut rigging wires from upper stay ring down to Boat Deck edges)
        z_stay = z_black_start - 0.40
        dx_stay = rake_dx * (z_stay - z_roof)
        stay_angles = [28, 62, 118, 152, 208, 242, 298, 332]
        for s_deg in stay_angles:
            sang = math.radians(s_deg)
            p_top = Vector((x_base + dx_stay + math.cos(sang) * (a + 0.05), math.sin(sang) * (b + 0.05), z_stay))
            # Anchor at Boat Deck outer walkway edge
            x_anc = x_base + math.cos(sang) * 8.6
            y_anc = (1.0 if math.sin(sang) >= 0 else -1.0) * max(7.8, S.superstructure_half_beam(x_anc, S.BOAT_DECK_Z) - 2.3)
            z_anc = S.BOAT_DECK_Z + S.sheer_z(x_anc) + 0.05
            S.bm_add_cylinder_segment(bm_stays, p_top, Vector((x_anc, y_anc, z_anc)), 0.022, 0.022, segs=6, mat_idx=0)

    S.finalize_bmesh_to_object(
        bm_fun, "Titanic_Funnels", col_fm, materials=mat_list,
        smooth_all=True, edge_split_deg=42.0, uv_mode="BOX", uv_scale=0.12
    )
    S.finalize_bmesh_to_object(
        bm_stays, "Rigging_Funnel_Stays", col_rig, materials=[mats["iron_dark"]],
        smooth_all=True, uv_mode="BOX", uv_scale=0.5
    )


def _build_masts_and_aerial(col_fm, col_rig, mats):
    """Build Foremast (with Crow's Nest & derrick), Mainmast, Bow Jackstaff,
    Stern Flagstaff, standing shrouds/stays, and 4-wire Marconi wireless aerial.
    """
    bm_masts = bmesh.new()
    bm_rig = bmesh.new()

    mat_list = [
        mats["mast_spar"],  # 0
        mats["white"],      # 1
        mats["iron_dark"],  # 2
        mats["brass"],      # 3
        mats["glass_dome"], # 4
    ]
    SPAR, W, IRON, BRASS, LANTERN = 0, 1, 2, 3, 4

    rake_dx = -math.tan(math.radians(S.MAST_RAKE_DEG))

    def _mast_pt(x_base, z_base, z_val):
        return Vector((x_base + rake_dx * (z_val - z_base), 0.0, z_val))

    # 1. FOREMAST (X = +96.50, base at Forecastle deck Z ≈ 12.5 m, top Z = 52.0 m)
    zf_base = S.B_DECK_Z + S.sheer_z(S.FOREMAST_X)
    zf_top = S.FOREMAST_TOP_Z
    zf_cross = 36.8
    # Mast house collar on Forecastle
    S.bm_add_box(bm_masts, (S.FOREMAST_X, 0.0, zf_base + 0.55), (2.4, 2.6, 1.10), mat_idx=W)
    # Lower steel mast [zf_base .. zf_cross] & wooden topmast [zf_cross .. zf_top]
    p_f_base = _mast_pt(S.FOREMAST_X, zf_base, zf_base)
    p_f_cross = _mast_pt(S.FOREMAST_X, zf_base, zf_cross)
    p_f_top = _mast_pt(S.FOREMAST_X, zf_base, zf_top)
    S.bm_add_cylinder_segment(bm_masts, p_f_base, p_f_cross, 0.42, 0.28, segs=16, mat_idx=SPAR)
    S.bm_add_cylinder_segment(bm_masts, p_f_cross - Vector((0, 0, 1.2)), p_f_top, 0.24, 0.10, segs=14, mat_idx=SPAR)
    # Crosstrees platform & spreader yardarm (5.6 m wide)
    S.bm_add_box(bm_masts, p_f_cross, (0.95, 2.2, 0.16), mat_idx=IRON)
    S.bm_add_cylinder_segment(bm_masts, p_f_cross + Vector((0, -2.8, 0.15)), p_f_cross + Vector((0, 2.8, 0.15)),
                              0.09, 0.05, segs=10, mat_idx=SPAR)
    # Gilded masthead truck ball & masthead steaming lantern
    S.bm_add_cylinder_segment(bm_masts, p_f_top, p_f_top + Vector((0, 0, 0.28)), 0.14, 0.04, segs=10, mat_idx=BRASS)
    p_lan = _mast_pt(S.FOREMAST_X, zf_base, 35.2) + Vector((0.35, 0.0, 0.0))
    S.bm_add_cylinder_segment(bm_masts, p_lan - Vector((0, 0, 0.22)), p_lan + Vector((0, 0, 0.22)), 0.16, 0.16, segs=10, mat_idx=LANTERN)

    # White Crow's Nest mounted on forward face of Foremast (Z ≈ 29.0 m)
    z_cn = 29.0
    p_cn = _mast_pt(S.FOREMAST_X, zf_base, z_cn) + Vector((0.68, 0.0, 0.0))
    S.bm_add_cylinder_segment(bm_masts, p_cn - Vector((0, 0, 0.65)), p_cn + Vector((0, 0, 0.65)),
                              0.72, 0.80, segs=18, mat_idx=W)
    S.bm_add_cylinder_segment(bm_masts, p_cn + Vector((0, 0, 0.50)), p_cn + Vector((0, 0, 0.66)),
                              0.65, 0.65, segs=18, mat_idx=IRON)  # Dark interior opening
    # Iron access ladder up Foremast to Crow's Nest
    for side_y in (-0.16, 0.16):
        S.bm_add_cylinder_segment(bm_masts, p_f_base + Vector((-0.44, side_y, 0.4)),
                                  _mast_pt(S.FOREMAST_X, zf_base, z_cn) + Vector((-0.34, side_y, 0.0)),
                                  0.025, 0.025, segs=6, mat_idx=IRON)
    for k in range(38):
        zr = zf_base + 0.6 + k * 0.42
        if zr > z_cn:
            break
        pr = _mast_pt(S.FOREMAST_X, zf_base, zr) + Vector((-0.38, 0.0, 0.0))
        S.bm_add_cylinder_segment(bm_masts, pr + Vector((0, -0.16, 0)), pr + Vector((0, 0.16, 0)), 0.016, 0.016, segs=6, mat_idx=IRON)

    # Forward Cargo Derrick Boom stowed aft from Foremast over Fwd Well Deck
    p_d_root = _mast_pt(S.FOREMAST_X, zf_base, zf_base + 2.8) + Vector((-0.40, 0.0, 0.0))
    p_d_tip = Vector((81.5, 0.0, S.C_DECK_Z + S.sheer_z(81.5) + 4.8))
    S.bm_add_cylinder_segment(bm_masts, p_d_root, p_d_tip, 0.18, 0.12, segs=10, mat_idx=SPAR)
    S.bm_add_cylinder_segment(bm_rig, p_f_cross, p_d_tip, 0.025, 0.025, segs=6, mat_idx=0)  # Topping lift

    # 2. MAINMAST (X = -82.50, base at Aft Well Deck house Z ≈ 9.2 m, top Z = 49.5 m)
    zm_base = S.C_DECK_Z + S.sheer_z(S.MAINMAST_X)
    zm_top = S.MAINMAST_TOP_Z
    zm_cross = 35.5
    S.bm_add_box(bm_masts, (S.MAINMAST_X, 0.0, zm_base + 1.25), (3.8, 4.4, 2.50), mat_idx=W)
    S.bm_add_box(bm_masts, (S.MAINMAST_X, 0.0, zm_base + 2.56), (4.1, 4.7, 0.14), mat_idx=W)
    for side_y in (-2.22, 2.22):
        S.bm_add_box(bm_masts, (S.MAINMAST_X, side_y, zm_base + 1.15), (0.85, 0.08, 1.85), mat_idx=IRON)
        S.bm_add_cylinder_segment(bm_masts, (S.MAINMAST_X - 1.1, side_y, zm_base + 1.45),
                                  (S.MAINMAST_X - 1.1, side_y * 1.03, zm_base + 1.45), 0.20, 0.20, segs=10, mat_idx=BRASS)
    p_m_base = _mast_pt(S.MAINMAST_X, zm_base, zm_base + 2.5)
    p_m_cross = _mast_pt(S.MAINMAST_X, zm_base, zm_cross)
    p_m_top = _mast_pt(S.MAINMAST_X, zm_base, zm_top)
    S.bm_add_cylinder_segment(bm_masts, p_m_base, p_m_cross, 0.40, 0.27, segs=16, mat_idx=SPAR)
    S.bm_add_cylinder_segment(bm_masts, p_m_cross - Vector((0, 0, 1.2)), p_m_top, 0.23, 0.10, segs=14, mat_idx=SPAR)
    S.bm_add_box(bm_masts, p_m_cross, (0.95, 2.2, 0.16), mat_idx=IRON)
    S.bm_add_cylinder_segment(bm_masts, p_m_cross + Vector((0, -2.8, 0.15)), p_m_cross + Vector((0, 2.8, 0.15)),
                              0.09, 0.05, segs=10, mat_idx=SPAR)
    S.bm_add_cylinder_segment(bm_masts, p_m_top, p_m_top + Vector((0, 0, 0.28)), 0.14, 0.04, segs=10, mat_idx=BRASS)

    # Aft Cargo Derrick Boom on Mainmast
    p_md_root = _mast_pt(S.MAINMAST_X, zm_base, zm_base + 4.8) + Vector((-0.40, 0.0, 0.0))
    p_md_tip = Vector((-94.5, 0.0, S.C_DECK_Z + S.sheer_z(-94.5) + 4.6))
    S.bm_add_cylinder_segment(bm_masts, p_md_root, p_md_tip, 0.16, 0.11, segs=10, mat_idx=SPAR)
    S.bm_add_cylinder_segment(bm_rig, p_m_cross, p_md_tip, 0.025, 0.025, segs=6, mat_idx=0)

    # 3. BOW JACKSTAFF & STERN FLAGSTAFF
    z_bow_top = S.B_DECK_Z + S.sheer_z(134.1) + 1.20
    S.bm_add_cylinder_segment(bm_masts, (134.10, 0.0, z_bow_top - 0.5), (134.35, 0.0, z_bow_top + 4.9),
                              0.065, 0.035, segs=8, mat_idx=SPAR)
    z_stern_top = S.B_DECK_Z + S.sheer_z(-134.0) + 0.30
    S.bm_add_cylinder_segment(bm_masts, (-134.0, 0.0, z_stern_top - 0.3), (-135.4, 0.0, z_stern_top + 6.2),
                              0.075, 0.035, segs=8, mat_idx=SPAR)

    # 4. STANDING SHROUDS, FORESTAYS, BACKSTAYS & 4-WIRE MARCONI WIRELESS AERIAL
    # Foremast shrouds (4 per side down to Forecastle deck edges)
    for side in (1, -1):
        for k, dx_off in enumerate((-3.2, -1.2, 0.8, 2.8)):
            ax = S.FOREMAST_X + dx_off
            az = S.B_DECK_Z + S.sheer_z(ax)
            ay = side * (S.hull_half_beam(ax, az) - 0.38)
            S.bm_add_cylinder_segment(bm_rig, p_f_cross + Vector((0, side * 0.45, 0)), Vector((ax, ay, az)), 0.024, 0.024, segs=6)
        # Upper topmast shroud
        ax_u = S.FOREMAST_X - 4.2
        az_u = S.B_DECK_Z + S.sheer_z(ax_u)
        ay_u = side * (S.hull_half_beam(ax_u, az_u) - 0.38)
        S.bm_add_cylinder_segment(bm_rig, p_f_top - Vector((0, 0, 1.8)), Vector((ax_u, ay_u, az_u)), 0.020, 0.020, segs=6)

        # Mainmast shrouds (4 per side down to Aft Well Deck / B-deck edges)
        for dx_off in (-3.2, -1.2, 0.8, 2.8):
            ax = S.MAINMAST_X + dx_off
            az = S.C_DECK_Z + S.sheer_z(ax)
            ay = side * (S.hull_half_beam(ax, az) - 0.38)
            S.bm_add_cylinder_segment(bm_rig, p_m_cross + Vector((0, side * 0.45, 0)), Vector((ax, ay, az)), 0.024, 0.024, segs=6)
        # Mainmast aft backstays down to Poop Deck
        for ax_b in (-108.0, -118.0):
            az_b = S.B_DECK_Z + S.sheer_z(ax_b)
            ay_b = side * (S.hull_half_beam(ax_b, az_b) - 0.45)
            S.bm_add_cylinder_segment(bm_rig, p_m_top - Vector((0, 0, 1.8)), Vector((ax_b, ay_b, az_b)), 0.020, 0.020, segs=6)

    # Forestays from Foremast crosstrees & top down to Bow stem
    p_stem_stay = Vector((133.8, 0.0, z_bow_top))
    S.bm_add_cylinder_segment(bm_rig, p_f_cross, p_stem_stay, 0.030, 0.030, segs=6)
    S.bm_add_cylinder_segment(bm_rig, p_f_top - Vector((0, 0, 1.6)), Vector((134.2, 0.0, z_bow_top + 1.2)), 0.024, 0.024, segs=6)

    # Fore-to-Main Triatic Stay
    S.bm_add_cylinder_segment(bm_rig, p_f_cross, p_m_cross, 0.024, 0.024, segs=6)

    # 4-WIRE MARCONI WIRELESS AERIAL WITH SPREADER BARS & LEAD-IN FEEDERS
    p_aer_f = p_f_top - Vector((0, 0, 1.2))
    p_aer_m = p_m_top - Vector((0, 0, 1.2))
    spreader_hw = 3.20
    S.bm_add_cylinder_segment(bm_masts, p_aer_f + Vector((0, -spreader_hw, 0)), p_aer_f + Vector((0, spreader_hw, 0)),
                              0.055, 0.045, segs=8, mat_idx=SPAR)
    S.bm_add_cylinder_segment(bm_masts, p_aer_m + Vector((0, -spreader_hw, 0)), p_aer_m + Vector((0, spreader_hw, 0)),
                              0.055, 0.045, segs=8, mat_idx=SPAR)

    # 4 parallel aerial wires with realistic 1.2 m catenary sag
    wire_ys = (-3.0, -1.0, 1.0, 3.0)
    n_cat = 18
    p_marconi_box = Vector((40.5, 1.8, S.BOAT_DECK_Z + S.sheer_z(40.5) + 3.05))
    for wy in wire_ys:
        pts_cat = []
        for ic in range(n_cat + 1):
            t = ic / n_cat
            pt = p_aer_f.lerp(p_aer_m, t) + Vector((0.0, wy, -1.25 * math.sin(math.pi * t)))
            pts_cat.append(pt)
        for ic in range(n_cat):
            S.bm_add_cylinder_segment(bm_rig, pts_cat[ic], pts_cat[ic + 1], 0.018, 0.018, segs=5)
        # Lead-in feeder wire dropping from mid-forward span (t=0.26) into Marconi wireless box
        p_tap = pts_cat[4]
        S.bm_add_cylinder_segment(bm_rig, p_tap, p_marconi_box + Vector((0.0, wy * 0.12, 0.0)), 0.016, 0.016, segs=5)

    S.finalize_bmesh_to_object(
        bm_masts, "Titanic_Masts_and_Spars", col_fm, materials=mat_list,
        smooth_all=True, edge_split_deg=42.0, uv_mode="BOX", uv_scale=0.3
    )
    S.finalize_bmesh_to_object(
        bm_rig, "Rigging_Masts_and_Marconi", col_rig, materials=[mats["iron_dark"]],
        smooth_all=True, uv_mode="BOX", uv_scale=0.5
    )


def build(col_fm, col_rig, mats):
    """Build Step 4 Funnels, Masts, Standing Rigging, and Marconi Aerial."""
    _build_four_funnels(col_fm, col_rig, mats)
    _build_masts_and_aerial(col_fm, col_rig, mats)
