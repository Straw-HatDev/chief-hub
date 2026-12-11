"""Build RMS Titanic's 20 historically arranged lifeboats (14 main 30ft covered
lifeboats, 2 swung-out open 25ft emergency cutters, 4 Engelhardt collapsible
boats including A & B upside down on Officers' Quarters roof) and 16 pairs of
Welin double-acting quadrant davits with rigging falls.
"""

import math
import bpy
import bmesh
from mathutils import Vector, Matrix

import titanic_spec as S


def _add_lifeboat_hull(bm, center: Vector, length: float, width: float, height: float,
                       covered: bool, upside_down: bool, is_collapsible: bool,
                       white_mat: int, teak_mat: int, canvas_mat: int, iron_mat: int):
    """Build a detailed double-ended clinker lifeboat (or Engelhardt collapsible)."""
    hl = length * 0.5
    hw = width * 0.5
    z_sign = -1.0 if upside_down else 1.0

    def _pt(lx, ly, lz):
        return center + Vector((lx, ly, lz * z_sign))

    nx = 14
    nv = 7  # from keel (0) up to gunwale (nv - 1)
    port_grid = []
    stbd_grid = []

    for ix in range(nx + 1):
        xt = (ix / nx) * 2.0 - 1.0  # -1..+1
        x = xt * hl
        # Double-ended boat profile
        t_lon = math.sqrt(max(0.0, 1.0 - (abs(xt) ** 2.15)))
        # Subtle sheer rise at bow & stern
        sheer_b = 0.22 * (xt ** 2)
        p_row, s_row = [], []
        for iv in range(nv):
            vt = iv / (nv - 1)
            if is_collapsible:
                # Flat-bottomed pontoon hull with low curved sides
                y = hw * t_lon * (0.45 + 0.55 * math.sqrt(vt))
                z = vt * height + sheer_b * 0.45 * vt
            else:
                # Classic round-bilge clinker lifeboat hull
                y = hw * t_lon * math.sin(vt * math.pi * 0.5) ** 0.72
                z = (1.0 - math.cos(vt * math.pi * 0.5)) * height + sheer_b * vt
            if abs(y) < 1e-4:
                v = bm.verts.new(_pt(x, 0.0, z))
                p_row.append(v)
                s_row.append(v)
            else:
                p_row.append(bm.verts.new(_pt(x, y, z)))
                s_row.append(bm.verts.new(_pt(x, -y, z)))
        port_grid.append(p_row)
        stbd_grid.append(s_row)

    def _safe_quad(va, vb, vc, vd, m_idx, smooth=True):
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
        f.material_index = m_idx
        f.smooth = smooth

    hull_mat = teak_mat if is_collapsible else white_mat
    for ix in range(nx):
        for iv in range(nv - 1):
            m_use = teak_mat if (iv == nv - 1 and not is_collapsible) else hull_mat
            if not upside_down:
                _safe_quad(port_grid[ix][iv], port_grid[ix + 1][iv], port_grid[ix + 1][iv + 1], port_grid[ix][iv + 1], m_use)
                _safe_quad(stbd_grid[ix + 1][iv], stbd_grid[ix][iv], stbd_grid[ix][iv + 1], stbd_grid[ix + 1][iv + 1], m_use)
            else:
                _safe_quad(port_grid[ix + 1][iv], port_grid[ix][iv], port_grid[ix][iv + 1], port_grid[ix + 1][iv + 1], m_use)
                _safe_quad(stbd_grid[ix][iv], stbd_grid[ix + 1][iv], stbd_grid[ix + 1][iv + 1], stbd_grid[ix][iv + 1], m_use)

    # Varnished gunwale cap rail + interior floorboards/thwarts when uncovered
    if not covered and not upside_down:
        # Interior hull floor & 6 wooden rowing thwarts + stowed oars
        S.bm_add_box(bm, _pt(0.0, 0.0, height * 0.28), (length * 0.72, width * 0.55, 0.05), mat_idx=teak_mat)
        for tx in (-2.1, -1.25, -0.4, 0.45, 1.3, 2.1):
            if abs(tx) < hl * 0.72:
                w_th = width * 0.80 * math.sqrt(max(0.1, 1.0 - (tx / hl) ** 2))
                S.bm_add_box(bm, _pt(tx, 0.0, height * 0.72), (0.24, w_th, 0.05), mat_idx=teak_mat)
        # Stowed wooden oars & boat hook along thwarts
        for oy in (-0.28, 0.28):
            S.bm_add_cylinder_segment(bm, _pt(-hl * 0.65, oy, height * 0.78),
                                      _pt(hl * 0.65, oy, height * 0.78), 0.035, 0.028, segs=6, mat_idx=teak_mat)
    elif covered:
        # Arched weather canvas cover over top ridgepole + lashings
        n_c = 7
        cov_grid = []
        for ix in range(nx + 1):
            xt = (ix / nx) * 2.0 - 1.0
            x = xt * hl
            t_lon = math.sqrt(max(0.0, 1.0 - (abs(xt) ** 2.15)))
            sheer_b = 0.22 * (xt ** 2)
            row = []
            for ic in range(n_c):
                ang = (ic / (n_c - 1)) * math.pi
                y = hw * t_lon * math.cos(ang) * 1.02
                z = height + sheer_b + math.sin(ang) * (0.28 * t_lon) - 0.04
                row.append(bm.verts.new(_pt(x, y, z)))
            cov_grid.append(row)
        for ix in range(nx):
            for ic in range(n_c - 1):
                if not upside_down:
                    _safe_quad(cov_grid[ix][ic], cov_grid[ix][ic + 1], cov_grid[ix + 1][ic + 1], cov_grid[ix + 1][ic], canvas_mat)
                else:
                    _safe_quad(cov_grid[ix + 1][ic], cov_grid[ix + 1][ic + 1], cov_grid[ix][ic + 1], cov_grid[ix][ic], canvas_mat)

    # If stowed on deck/roof (not hanging swung-out), add timber cradle chocks beneath
    if not upside_down and covered:
        for cx_off in (-hl * 0.42, hl * 0.42):
            S.bm_add_box(bm, _pt(cx_off, 0.0, -0.10), (0.22, width * 0.72, 0.34), mat_idx=teak_mat)


def _add_welin_davit(bm, base_pos: Vector, side: int, swung_out: bool,
                      white_mat: int, iron_mat: int, rope_mat: int, boat_hook_pt: Vector):
    """Build a detailed Welin double-acting quadrant davit arm, gear rack, and pulley falls."""
    # Bolted toothed quadrant track base frame on Boat Deck edge
    S.bm_add_box(bm, base_pos + Vector((0.0, -side * 0.35, 0.18)), (0.34, 1.05, 0.36), mat_idx=white_mat)
    S.bm_add_box(bm, base_pos + Vector((0.0, -side * 0.35, 0.38)), (0.14, 0.96, 0.14), mat_idx=iron_mat)
    # Hand crank wheel on side of quadrant base
    S.bm_add_cylinder_segment(bm, base_pos + Vector((0.18, -side * 0.35, 0.55)),
                              base_pos + Vector((0.26, -side * 0.35, 0.55)), 0.24, 0.24, segs=12, mat_idx=iron_mat)

    # Swan-neck curved steel davit arm arcing up & outward/inward
    y_reach = side * (1.25 if swung_out else -0.65)
    pts = [
        base_pos + Vector((0.0, -side * 0.15, 0.32)),
        base_pos + Vector((0.0, side * 0.15, 1.35)),
        base_pos + Vector((0.0, y_reach * 0.45, 2.35)),
        base_pos + Vector((0.0, y_reach * 0.85, 2.95)),
        base_pos + Vector((0.0, y_reach, 3.05)),
    ]
    radii = [0.13, 0.12, 0.105, 0.09, 0.075]
    for i in range(len(pts) - 1):
        S.bm_add_cylinder_segment(bm, pts[i], pts[i + 1], radii[i], radii[i + 1], segs=10, mat_idx=white_mat)

    tip = pts[-1]
    # Upper pulley block at davit tip
    S.bm_add_box(bm, tip - Vector((0.0, 0.0, 0.22)), (0.20, 0.18, 0.34), mat_idx=iron_mat)
    # Lower pulley block above lifeboat hook
    S.bm_add_box(bm, boat_hook_pt + Vector((0.0, 0.0, 0.25)), (0.18, 0.16, 0.30), mat_idx=iron_mat)
    # Multi-part hoist fall lines between upper & lower blocks
    for dx_l in (-0.04, 0.04):
        S.bm_add_cylinder_segment(bm, tip + Vector((dx_l, 0.0, -0.35)),
                                  boat_hook_pt + Vector((dx_l, 0.0, 0.35)), 0.018, 0.018, segs=6, mat_idx=rope_mat)
    # Guy tackle rope from davit tip back down to deck base
    S.bm_add_cylinder_segment(bm, tip, base_pos + Vector((0.0, -side * 0.75, 0.25)), 0.016, 0.016, segs=6, mat_idx=rope_mat)


def build(col_lifeboats, mats):
    """Build all 20 RMS Titanic lifeboats & 16 pairs of Welin quadrant davits."""
    bm_boats = bmesh.new()
    bm_davits = bmesh.new()

    mat_list = [
        mats["white"],          # 0
        mats["teak_varnish"],   # 1
        mats["canvas_light"],   # 2
        mats["iron_dark"],      # 3
    ]
    W, TEAK, CANV, IRON = 0, 1, 2, 3

    # 1. 14 Main 30ft Clinker Lifeboats (#3..#16) + 2 Swung-out 25ft Emergency Cutters (#1,#2)
    fwd_main_x = [44.5, 33.0, 21.5]
    aft_main_x = [-20.5, -31.5, -42.5, -53.5]

    for side in (1, -1):
        # Emergency Cutters #1 (Stbd) & #2 (Port) at X = +56.0, swung outboard
        xc = 56.0
        zc = S.BOAT_DECK_Z + S.sheer_z(xc)
        hbc = S.superstructure_half_beam(xc, S.BOAT_DECK_Z) - 0.35
        y_cutter = side * (hbc + 1.05)
        boat_pos = Vector((xc, y_cutter, zc + 1.25))
        _add_lifeboat_hull(bm_boats, boat_pos, length=7.60, width=2.15, height=0.98,
                           covered=False, upside_down=False, is_collapsible=False,
                           white_mat=W, teak_mat=TEAK, canvas_mat=CANV, iron_mat=IRON)
        for dx_d in (-3.95, 3.95):
            zd = S.BOAT_DECK_Z + S.sheer_z(xc + dx_d)
            hbd = S.superstructure_half_beam(xc + dx_d, S.BOAT_DECK_Z) - 0.35
            _add_welin_davit(bm_davits, Vector((xc + dx_d, side * hbd, zd)), side, swung_out=True,
                             white_mat=W, iron_mat=IRON, rope_mat=CANV,
                             boat_hook_pt=boat_pos + Vector((dx_d * 0.85, 0.0, 0.55)))

        # Engelhardt Collapsible C (Stbd) & D (Port) stowed inboard beside Cutters #1/#2
        _add_lifeboat_hull(bm_boats, Vector((xc, side * (hbc - 1.95), zc + 0.16)),
                           length=8.35, width=2.40, height=0.72,
                           covered=True, upside_down=False, is_collapsible=True,
                           white_mat=W, teak_mat=TEAK, canvas_mat=CANV, iron_mat=IRON)

        # Main 30ft Boats (#3-#8 Fwd, #9-#16 Aft)
        for bx in fwd_main_x + aft_main_x:
            zb = S.BOAT_DECK_Z + S.sheer_z(bx)
            hbb = S.superstructure_half_beam(bx, S.BOAT_DECK_Z) - 0.35
            y_boat = side * (hbb - 1.65)
            b_pos = Vector((bx, y_boat, zb + 0.28))
            _add_lifeboat_hull(bm_boats, b_pos, length=9.15, width=2.75, height=1.18,
                               covered=True, upside_down=False, is_collapsible=False,
                               white_mat=W, teak_mat=TEAK, canvas_mat=CANV, iron_mat=IRON)
            for dx_d in (-4.70, 4.70):
                zd = S.BOAT_DECK_Z + S.sheer_z(bx + dx_d)
                hbd = S.superstructure_half_beam(bx + dx_d, S.BOAT_DECK_Z) - 0.35
                _add_welin_davit(bm_davits, Vector((bx + dx_d, side * hbd, zd)), side, swung_out=False,
                                 white_mat=W, iron_mat=IRON, rope_mat=CANV,
                                 boat_hook_pt=b_pos + Vector((dx_d * 0.86, 0.0, 0.90)))

        # Engelhardt Collapsible A (Stbd) & B (Port) upside-down on Officers' Quarters roof flanking Funnel #1!
        z_oq_roof = S.BOAT_DECK_Z + S.sheer_z(54.8) + 2.78
        _add_lifeboat_hull(bm_boats, Vector((54.8, side * 4.85, z_oq_roof + 0.72)),
                           length=8.35, width=2.40, height=0.72,
                           covered=True, upside_down=True, is_collapsible=True,
                           white_mat=W, teak_mat=TEAK, canvas_mat=CANV, iron_mat=IRON)
        for ch_x in (52.6, 57.0):
            S.bm_add_box(bm_boats, (ch_x, side * 4.85, z_oq_roof + 0.08), (0.22, 2.20, 0.16), mat_idx=TEAK)

    S.finalize_bmesh_to_object(
        bm_boats, "Lifeboats_20_Fleet", col_lifeboats, materials=mat_list,
        smooth_all=True, edge_split_deg=42.0, uv_mode="BOX", uv_scale=0.35
    )
    S.finalize_bmesh_to_object(
        bm_davits, "Lifeboats_Welin_Davits", col_lifeboats, materials=mat_list,
        smooth_all=True, edge_split_deg=40.0, uv_mode="BOX", uv_scale=0.4
    )
