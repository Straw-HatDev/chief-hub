"""Build RMS Titanic open teak decks, B-Deck (with Millionaire Suites & Cafe
Parisien), A-Deck (50% enclosed fwd / 50% open aft + inner promenade walls),
Boat Deck, Navigating Bridge + cantilevered wings, Grand Staircase domes,
Gymnasium, Lounge/Smoke Room raised roofs, and Deckhouses.
"""

import math
import bpy
import bmesh
from mathutils import Vector, Matrix, Euler

import titanic_spec as S


def _build_deck_floor_mesh(bm, x0: float, x1: float, base_z: float,
                           thickness: float, edge_inset: float,
                           deck_mat: int, fascia_mat: int,
                           n_segs: int = 24, max_half_w: float = None):
    """Build a sheer-following curved teak deck floor with subtle camber and fascia rim."""
    xs = [x0 + (x1 - x0) * (i / n_segs) for i in range(n_segs + 1)]
    ny = 7  # transverse samples across half-beam for smooth camber
    top_grid = []
    bot_p_edge = []
    bot_s_edge = []

    for x in xs:
        z_c = base_z + S.sheer_z(x)
        hb_hull = S.hull_half_beam(x, z_c)
        hb = max(0.0, hb_hull - edge_inset)
        if max_half_w is not None:
            hb = min(hb, max_half_w)

        row_top = []
        for iy in range(-ny, ny + 1):
            yt = iy / ny
            y = hb * yt
            z = z_c + S.camber_z(y, max(hb, 2.0))
            row_top.append(bm.verts.new((x, y, z)))
        top_grid.append(row_top)
        bot_p_edge.append(bm.verts.new((x, hb, z_c + S.camber_z(hb, max(hb, 2.0)) - thickness)))
        bot_s_edge.append(bm.verts.new((x, -hb, z_c + S.camber_z(-hb, max(hb, 2.0)) - thickness)))

    for ix in range(n_segs):
        for iy in range(2 * ny):
            v00 = top_grid[ix][iy]
            v10 = top_grid[ix + 1][iy]
            v11 = top_grid[ix + 1][iy + 1]
            v01 = top_grid[ix][iy + 1]
            if len({v00, v10, v11, v01}) >= 3:
                f = bm.faces.new((v00, v10, v11, v01))
                f.material_index = deck_mat
                f.smooth = False

        # Port & Starboard edge fascia drop
        fp = bm.faces.new((top_grid[ix + 1][-1], top_grid[ix][-1], bot_p_edge[ix], bot_p_edge[ix + 1]))
        fp.material_index = fascia_mat
        fp.smooth = False
        fs = bm.faces.new((top_grid[ix][0], top_grid[ix + 1][0], bot_s_edge[ix + 1], bot_s_edge[ix]))
        fs.material_index = fascia_mat
        fs.smooth = False

    # End caps (fwd & aft fascia)
    for ix, rev in ((0, True), (n_segs, False)):
        if abs(top_grid[ix][-1].co.y) < 0.05:
            continue
        p_top = top_grid[ix][-1]
        s_top = top_grid[ix][0]
        p_bot = bot_p_edge[ix]
        s_bot = bot_s_edge[ix]
        if rev:
            f = bm.faces.new((s_top, p_top, p_bot, s_bot))
        else:
            f = bm.faces.new((p_top, s_top, s_bot, p_bot))
        f.material_index = fascia_mat
        f.smooth = False


def _build_weather_decks(col, mats):
    """Build Forecastle, Fwd Well, Aft Well, and Poop Deck planked teak floors."""
    bm = bmesh.new()
    mat_list = [mats["deck_teak"], mats["white"], mats["teak_varnish"]]

    # 1. Forecastle Deck [+95.0 .. +134.1]
    _build_deck_floor_mesh(bm, S.FORECASTLE_AFT_X, 134.10, S.B_DECK_Z, 0.20, 0.22, 0, 1, n_segs=22)
    # 2. Forward Well Deck [+75.5 .. +95.0]
    _build_deck_floor_mesh(bm, S.FWD_WELL_AFT_X, S.FORECASTLE_AFT_X, S.C_DECK_Z, 0.20, 0.20, 0, 1, n_segs=10)
    # 3. Aft Well Deck [-98.0 .. -78.5]
    _build_deck_floor_mesh(bm, S.AFT_WELL_AFT_X, S.SUPER_AFT_X, S.C_DECK_Z, 0.20, 0.20, 0, 1, n_segs=10)
    # 4. Poop Deck [-134.3 .. -98.0]
    _build_deck_floor_mesh(bm, -134.30, S.POOP_FWD_X, S.B_DECK_Z, 0.20, 0.22, 0, 1, n_segs=22)

    S.finalize_bmesh_to_object(
        bm, "Deck_Weather_Floors", col, materials=mat_list,
        smooth_all=False, uv_mode="DECK", uv_scale=0.25
    )


def _add_teak_door(bm, pos: Vector, normal: Vector, width: float = 0.95, height: float = 2.05,
                   white_mat: int = 0, teak_mat: int = 2, brass_mat: int = 4, glass_mat: int = 3):
    """Add a 3D recessed varnished teak exterior cabin door with white frame & small brass porthole."""
    n = normal.normalized()
    up = Vector((0.0, 0.0, 1.0))
    right = up.cross(n).normalized()
    rot_m = Matrix((right, up, n)).transposed().to_euler()

    # White door frame & threshold
    S.bm_add_box(bm, pos + n * 0.03, (width + 0.14, height + 0.08, 0.08), mat_idx=white_mat, rot_euler=rot_m)
    # Varnished teak door leaf recessed slightly inside frame
    S.bm_add_box(bm, pos + n * 0.045, (width - 0.04, height - 0.04, 0.05), mat_idx=teak_mat, rot_euler=rot_m)
    # Upper brass porthole / observation light in door
    p_eye = pos + up * (height * 0.24) + n * 0.075
    S.bm_add_cylinder_segment(bm, p_eye - n * 0.01, p_eye + n * 0.015, 0.14, 0.14, segs=10, mat_idx=brass_mat)
    S.bm_add_cylinder_segment(bm, p_eye + n * 0.015, p_eye + n * 0.022, 0.10, 0.10, segs=10, mat_idx=glass_mat)


def _build_b_deck(col, mats):
    """Build B-Deck (Bridge Deck) outer white steel walls, Millionaire Suite
    promenade alcoves, Cafe Parisien windows, and open aft B-Deck terrace.
    """
    bm = bmesh.new()
    mat_list = [
        mats["white"],          # 0
        mats["deck_teak"],      # 1
        mats["teak_varnish"],   # 2
        mats["glass_window"],   # 3
        mats["brass"],          # 4
    ]
    W, TEAK, VARN, GLASS, BRASS = 0, 1, 2, 3, 4

    # 1. Open aft B-Deck terrace floor [-78.5 .. -63.5] + exposed forward B-Deck roof terrace [+70.8 .. +75.5]
    _build_deck_floor_mesh(bm, S.SUPER_AFT_X, -63.0, S.B_DECK_Z, 0.22, 0.08, TEAK, W, n_segs=10)
    _build_deck_floor_mesh(bm, 70.80, S.SUPER_FWD_X, S.A_DECK_Z, 0.22, 0.08, TEAK, W, n_segs=4)

    # C-Deck vertical end bulkheads at X = +75.5 (Fwd Well Deck wall) & X = -78.5 (Aft Well Deck wall)
    for x_wall, dir_x in ((S.SUPER_FWD_X, 1.0), (S.SUPER_AFT_X, -1.0)):
        zc_w = S.C_DECK_Z + S.sheer_z(x_wall)
        zb_w = S.B_DECK_Z + S.sheer_z(x_wall)
        hb_c = S.hull_half_beam(x_wall, zc_w) - 0.10
        S.bm_add_box(bm, (x_wall, 0.0, 0.5 * (zc_w + zb_w)), (0.20, hb_c * 2.0, zb_w - zc_w + 0.08), mat_idx=W)
        for dy in (-2.0, 2.0):
            _add_teak_door(bm, Vector((x_wall + dir_x * 0.08, dy, zc_w + 1.05)), Vector((dir_x, 0.0, 0.0)),
                           white_mat=W, teak_mat=VARN, brass_mat=BRASS, glass_mat=GLASS)
        for wy in (-8.2, -5.6, 5.6, 8.2):
            S.bm_add_framed_window(bm, Vector((x_wall + dir_x * 0.08, wy, zc_w + 1.48)), Vector((dir_x, 0.0, 0.0)),
                                   width=0.88, height=1.05, frame_mat=W, glass_mat=GLASS)

    # 2. Outer B-Deck white steel hull/superstructure shell [-64.0 .. +75.5]
    # Flush with hull beam at Z_B, rising to Z_A = A_DECK_Z + sheer
    xs = [-64.0 + (75.5 - (-64.0)) * (i / 48.0) for i in range(49)]
    # Inset cutouts at Millionaire Suite private promenades [+34.5 .. +47.5]
    vp_b, vp_t, vs_b, vs_t = [], [], [], []
    for x in xs:
        zb = S.B_DECK_Z + S.sheer_z(x) - 0.02
        zt = S.A_DECK_Z + S.sheer_z(x) + 0.02
        hb = S.hull_half_beam(x, zb)
        # Recess outer wall cleanly inside Millionaire Suite alcoves [+35.0 .. +47.0]
        if 35.2 <= x <= 46.8:
            hb_wall = hb - 1.65
        else:
            hb_wall = hb
        vp_b.append(bm.verts.new((x, hb_wall, zb)))
        vp_t.append(bm.verts.new((x, hb_wall, zt)))
        vs_b.append(bm.verts.new((x, -hb_wall, zb)))
        vs_t.append(bm.verts.new((x, -hb_wall, zt)))

    for i in range(len(xs) - 1):
        bm.faces.new((vp_b[i], vp_b[i + 1], vp_t[i + 1], vp_t[i])).material_index = W
        bm.faces.new((vs_b[i + 1], vs_b[i], vs_t[i], vs_t[i + 1])).material_index = W

    # Cap forward B-Deck bulkhead (+75.5) and aft enclosed bulkhead (-64.0)
    f_fwd = bm.faces.new((vs_b[-1], vp_b[-1], vp_t[-1], vs_t[-1]))
    f_fwd.material_index = W
    f_aft = bm.faces.new((vp_b[0], vs_b[0], vs_t[0], vp_t[0]))
    f_aft.material_index = W

    # Add Millionaire Suite alcove floor/ceiling & outer facade piers [+34.8 .. +47.2]
    for side in (1, -1):
        x_a, x_b = 34.8, 47.2
        zb_m = S.B_DECK_Z + S.sheer_z(41.0)
        zt_m = S.A_DECK_Z + S.sheer_z(41.0)
        hb_m = S.hull_half_beam(41.0, zb_m)
        # Teak balcony floor & white ceiling inside alcove
        S.bm_add_box(bm, (41.0, side * (hb_m - 0.85), zb_m + 0.06), (12.4, 1.7, 0.12), mat_idx=TEAK)
        # Outer white coaming & 4 classical white columns framing the private promenade
        S.bm_add_box(bm, (41.0, side * (hb_m - 0.12), zb_m + 0.45), (12.4, 0.22, 0.90), mat_idx=W)
        S.bm_add_box(bm, (41.0, side * (hb_m - 0.12), zb_m + 0.92), (12.4, 0.26, 0.06), mat_idx=VARN)
        S.bm_add_box(bm, (41.0, side * (hb_m - 0.12), zt_m - 0.22), (12.4, 0.24, 0.44), mat_idx=W)
        for px in (35.1, 38.1, 41.0, 43.9, 46.9):
            S.bm_add_box(bm, (px, side * (hb_m - 0.12), 0.5 * (zb_m + zt_m)), (0.34, 0.24, 2.75), mat_idx=W)
        # French doors/windows on inner recessed wall
        for wx in (36.6, 39.5, 42.5, 45.4):
            S.bm_add_framed_window(
                bm, Vector((wx, side * (hb_m - 1.65), zb_m + 1.42)),
                Vector((0.0, float(side), 0.0)), width=1.45, height=1.55,
                frame_mat=W, glass_mat=GLASS, mullions=1
            )

    # 3. B-Deck Side Stateroom Windows, Cafe Parisien, & Fwd/Aft Bulkhead Windows
    for side in (1, -1):
        # Forward section [+48.5 .. +73.5]
        for wx in [49.5 + i * 2.15 for i in range(12)]:
            zw = S.B_DECK_Z + S.sheer_z(wx) + 1.42
            hb = S.hull_half_beam(wx, zw)
            S.bm_add_framed_window(bm, Vector((wx, side * hb, zw)), Vector((0.0, float(side), 0.0)),
                                   width=0.92, height=1.28, frame_mat=W, glass_mat=GLASS, mullions=0)
        # Midships [+10 .. +33.5]
        for wx in [11.0 + i * 2.15 for i in range(11)]:
            zw = S.B_DECK_Z + S.sheer_z(wx) + 1.42
            hb = S.hull_half_beam(wx, zw)
            S.bm_add_framed_window(bm, Vector((wx, side * hb, zw)), Vector((0.0, float(side), 0.0)),
                                   width=0.96, height=1.28, frame_mat=W, glass_mat=GLASS, mullions=0)
        # Central Reception / B-deck staterooms [-28 .. +8]
        for wx in [-26.5 + i * 2.25 for i in range(16)]:
            zw = S.B_DECK_Z + S.sheer_z(wx) + 1.42
            hb = S.hull_half_beam(wx, zw)
            S.bm_add_framed_window(bm, Vector((wx, side * hb, zw)), Vector((0.0, float(side), 0.0)),
                                   width=1.05, height=1.32, frame_mat=W, glass_mat=GLASS, mullions=1)
        # Cafe Parisien (Stbd -1) & A La Carte Restaurant (Port +1) [-45 .. -30]
        for wx in [-44.5 + i * 2.40 for i in range(6)]:
            zw = S.B_DECK_Z + S.sheer_z(wx) + 1.45
            hb = S.hull_half_beam(wx, zw)
            S.bm_add_framed_window(bm, Vector((wx, side * hb, zw)), Vector((0.0, float(side), 0.0)),
                                   width=1.65, height=1.65, frame_mat=W, glass_mat=GLASS, mullions=2)
        # Aft staterooms [-62.0 .. -47.0]
        for wx in [-61.5 + i * 2.30 for i in range(7)]:
            zw = S.B_DECK_Z + S.sheer_z(wx) + 1.42
            hb = S.hull_half_beam(wx, zw)
            S.bm_add_framed_window(bm, Vector((wx, side * hb, zw)), Vector((0.0, float(side), 0.0)),
                                   width=0.92, height=1.25, frame_mat=W, glass_mat=GLASS, mullions=0)

    # Forward B-deck bulkhead (+75.5) windows & watertight doors facing Forward Well Deck
    z_f = S.B_DECK_Z + S.sheer_z(75.5)
    for wy in (-8.5, -5.8, -3.1, 3.1, 5.8, 8.5):
        S.bm_add_framed_window(bm, Vector((75.5, wy, z_f + 1.45)), Vector((1.0, 0.0, 0.0)),
                               width=0.95, height=1.25, frame_mat=W, glass_mat=GLASS)
    for dy in (-1.3, 1.3):
        _add_teak_door(bm, Vector((75.5, dy, z_f + 1.05)), Vector((1.0, 0.0, 0.0)),
                       white_mat=W, teak_mat=VARN, brass_mat=BRASS, glass_mat=GLASS)

    # Aft B-deck bulkhead (-64.0) windows & doors facing aft terrace
    z_a = S.B_DECK_Z + S.sheer_z(-64.0)
    for wy in (-7.8, -5.0, 5.0, 7.8):
        S.bm_add_framed_window(bm, Vector((-64.0, wy, z_a + 1.42)), Vector((-1.0, 0.0, 0.0)),
                               width=1.05, height=1.35, frame_mat=W, glass_mat=GLASS, mullions=1)
    for dy in (-2.0, 2.0):
        _add_teak_door(bm, Vector((-64.0, dy, z_a + 1.05)), Vector((-1.0, 0.0, 0.0)),
                       white_mat=W, teak_mat=VARN, brass_mat=BRASS, glass_mat=GLASS)

    # Support stanchions under A-Deck overhang at B-Deck aft terrace [-70.5 .. -64.0]
    for side in (1, -1):
        for px in (-69.8, -66.8):
            za = S.B_DECK_Z + S.sheer_z(px)
            zb = S.A_DECK_Z + S.sheer_z(px)
            hb = S.hull_half_beam(px, za) - 0.35
            S.bm_add_cylinder_segment(bm, (px, side * hb, za), (px, side * hb, zb), 0.11, 0.11, segs=10, mat_idx=W)

    S.finalize_bmesh_to_object(
        bm, "Superstructure_B_Deck", col, materials=mat_list,
        smooth_all=False, uv_mode="BOX", uv_scale=0.25
    )


def _build_a_deck(col, mats):
    """Build A-Deck Promenade Deck: teak deck floor, inner cabin wall with windows/doors,
    forward 50% Titanic enclosed promenade window bays, aft 50% open columned promenade,
    and Verandah & Palm Court.
    """
    bm = bmesh.new()
    mat_list = [
        mats["white"],          # 0
        mats["deck_teak"],      # 1
        mats["teak_varnish"],   # 2
        mats["glass_window"],   # 3
        mats["brass"],          # 4
    ]
    W, TEAK, VARN, GLASS, BRASS = 0, 1, 2, 3, 4

    # 1. Full A-Deck planked teak floor [-70.5 .. +71.0] + forward roof cap [+69.2 .. +71.0]
    _build_deck_floor_mesh(bm, S.A_DECK_AFT_X, S.A_DECK_FWD_X, S.A_DECK_Z, 0.24, 0.15, TEAK, W, n_segs=38)
    _build_deck_floor_mesh(bm, 69.10, S.A_DECK_FWD_X, S.BOAT_DECK_Z, 0.22, 0.14, TEAK, W, n_segs=3)

    # 2. Inner Recessed Promenade Cabin Wall [-64.0 .. +68.0] at Y = ±(hb - 2.65 m)
    xs_in = [-64.0 + (68.0 - (-64.0)) * (i / 36.0) for i in range(37)]
    for side in (1, -1):
        vb_list, vt_list, v_wain_list = [], [], []
        for x in xs_in:
            za = S.A_DECK_Z + S.sheer_z(x)
            zb = S.BOAT_DECK_Z + S.sheer_z(x)
            hb = S.superstructure_half_beam(x, S.A_DECK_Z)
            y_in = side * max(3.5, hb - 2.65)
            vb_list.append(bm.verts.new((x, y_in, za)))
            v_wain_list.append(bm.verts.new((x, y_in, za + 0.95)))
            vt_list.append(bm.verts.new((x, y_in, zb)))

        for i in range(len(xs_in) - 1):
            if side > 0:
                bm.faces.new((vb_list[i], vb_list[i + 1], v_wain_list[i + 1], v_wain_list[i])).material_index = VARN
                bm.faces.new((v_wain_list[i], v_wain_list[i + 1], vt_list[i + 1], vt_list[i])).material_index = W
            else:
                bm.faces.new((v_wain_list[i], v_wain_list[i + 1], vb_list[i + 1], vb_list[i])).material_index = VARN
                bm.faces.new((vt_list[i], vt_list[i + 1], v_wain_list[i + 1], v_wain_list[i])).material_index = W

        # Close forward (+68.0) & aft (-64.0) faces of inner house
        # Windows & doors along inner promenade wall
        for wx in [-61.0 + k * 3.1 for k in range(41)]:
            za = S.A_DECK_Z + S.sheer_z(wx)
            hb = S.superstructure_half_beam(wx, S.A_DECK_Z)
            y_in = side * max(3.5, hb - 2.65)
            if abs(wx - 32.0) < 2.0 or abs(wx - (-32.0)) < 2.0 or abs(wx - 0.0) < 1.8:
                _add_teak_door(bm, Vector((wx, y_in, za + 1.05)), Vector((0.0, float(side), 0.0)),
                               width=1.05, height=2.05, white_mat=W, teak_mat=VARN, brass_mat=BRASS, glass_mat=GLASS)
            else:
                S.bm_add_framed_window(bm, Vector((wx, y_in, za + 1.48)), Vector((0.0, float(side), 0.0)),
                                       width=1.35, height=1.35, frame_mat=W, glass_mat=GLASS, mullions=1)

    # Close inner house forward wall (+68.0) & aft Verandah/Palm Court wall (-64.0)
    z_f = S.A_DECK_Z + S.sheer_z(68.0)
    hb_f = max(3.5, S.superstructure_half_beam(68.0, S.A_DECK_Z) - 2.65)
    S.bm_add_box(bm, (68.0, 0.0, z_f + 1.38), (0.20, hb_f * 2.0, 2.76), mat_idx=W)
    for wy in (-hb_f * 0.65, -hb_f * 0.25, hb_f * 0.25, hb_f * 0.65):
        S.bm_add_framed_window(bm, Vector((68.09, wy, z_f + 1.48)), Vector((1.0, 0.0, 0.0)),
                               width=1.15, height=1.35, frame_mat=W, glass_mat=GLASS, mullions=1)

    z_a = S.A_DECK_Z + S.sheer_z(-64.0)
    hb_a = max(3.5, S.superstructure_half_beam(-64.0, S.A_DECK_Z) - 2.65)
    S.bm_add_box(bm, (-64.0, 0.0, z_a + 1.38), (0.20, hb_a * 2.0, 2.76), mat_idx=W)
    # Verandah & Palm Court tall arched/mullioned aft windows at X=-64.0
    for wy in (-7.2, -5.0, 5.0, 7.2):
        S.bm_add_framed_window(bm, Vector((-64.09, wy, z_a + 1.42)), Vector((-1.0, 0.0, 0.0)),
                               width=1.75, height=1.85, frame_mat=W, glass_mat=GLASS, mullions=2)
    for dy in (-1.4, 1.4):
        _add_teak_door(bm, Vector((-64.09, dy, z_a + 1.05)), Vector((-1.0, 0.0, 0.0)),
                       white_mat=W, teak_mat=VARN, brass_mat=BRASS, glass_mat=GLASS)

    # 3. TITANIC ICONIC FORWARD 50% ENCLOSED A-DECK SCREEN [+6.0 .. +71.0]
    # Built as real pierced architectural steel frame (dado + lintel + vertical piers + dark window glass)
    n_bays = 34
    x_start, x_end = S.A_DECK_ENCLOSED_AFT_X, S.A_DECK_FWD_X
    bay_len = (x_end - x_start) / n_bays
    for side in (1, -1):
        for i in range(n_bays):
            bx0 = x_start + i * bay_len
            bx1 = bx0 + bay_len
            bxm = 0.5 * (bx0 + bx1)
            za0, za1 = S.A_DECK_Z + S.sheer_z(bx0), S.A_DECK_Z + S.sheer_z(bx1)
            zb0, zb1 = S.BOAT_DECK_Z + S.sheer_z(bx0), S.BOAT_DECK_Z + S.sheer_z(bx1)
            hb0 = S.superstructure_half_beam(bx0, S.A_DECK_Z)
            hb1 = S.superstructure_half_beam(bx1, S.A_DECK_Z)
            hbm = 0.5 * (hb0 + hb1)

            # Lower solid steel dado [za .. za + 0.96]
            S.bm_add_prism_x(bm, bx0, bx1, side * (hbm - 0.10), 0.10, 0.10,
                             za0, za1, za0 + 0.96, za1 + 0.96, mat_idx=W, cap_ends=True)
            # Upper steel header [zb - 0.48 .. zb]
            S.bm_add_prism_x(bm, bx0, bx1, side * (hbm - 0.10), 0.10, 0.10,
                             zb0 - 0.48, zb1 - 0.48, zb0, zb1, mat_idx=W, cap_ends=True)

            # Vertical pier between bays (wider solid piers near bridge fwd [+64..+71], slender piers aft)
            pier_w = 0.65 if bxm > 62.5 else 0.42
            S.bm_add_box(
                bm, (bx0 + pier_w * 0.5, side * (hb0 - 0.10), 0.5 * (za0 + zb0)),
                (pier_w, 0.20, 2.75), mat_idx=W
            )
            # Window glass pane inside opening [bx0 + pier_w .. bx1]
            win_w = bay_len - pier_w
            if win_w > 0.25:
                win_x = bx0 + pier_w + win_w * 0.5
                win_z = 0.5 * ((za0 + 0.96) + (zb0 - 0.48))
                # Alternating glazed (forward/mid) & slightly recessed dark opening look
                S.bm_add_box(bm, (win_x, side * (hbm - 0.12), win_z), (win_w + 0.02, 0.04, 1.32), mat_idx=GLASS)
                # Teak window sill
                S.bm_add_box(bm, (win_x, side * (hbm - 0.08), za0 + 0.97), (win_w, 0.22, 0.05), mat_idx=VARN)

        # End closing pier at X = +71.0
        zf_e = S.A_DECK_Z + S.sheer_z(x_end)
        hbf_e = S.superstructure_half_beam(x_end, S.A_DECK_Z)
        S.bm_add_box(bm, (x_end - 0.25, side * (hbf_e - 0.10), zf_e + 1.38), (0.50, 0.22, 2.76), mat_idx=W)

    # Forward curved/flat front screen wall of A-Deck at X = +71.0 facing Forecastle/Well Deck
    z_a_fwd = S.A_DECK_Z + S.sheer_z(x_end)
    hb_a_fwd = S.superstructure_half_beam(x_end, S.A_DECK_Z)
    S.bm_add_box(bm, (x_end, 0.0, z_a_fwd + 1.38), (0.22, hb_a_fwd * 2.0, 2.76), mat_idx=W)
    for wy in [-8.8 + k * 2.2 for k in range(9)]:
        if abs(wy) <= hb_a_fwd - 0.8:
            S.bm_add_framed_window(bm, Vector((x_end + 0.09, wy, z_a_fwd + 1.48)), Vector((1.0, 0.0, 0.0)),
                                   width=0.95, height=1.28, frame_mat=W, glass_mat=GLASS)

    # 4. AFT 50% OPEN PROMENADE COLONNADE [-65.5 .. +6.0]
    # Slender white steel stanchions supporting Boat Deck overhang + upper frieze header
    n_cols_aft = 22
    for side in (1, -1):
        for i in range(n_cols_aft + 1):
            px = -65.0 + (6.0 - (-65.0)) * (i / n_cols_aft)
            za = S.A_DECK_Z + S.sheer_z(px)
            zb = S.BOAT_DECK_Z + S.sheer_z(px)
            hb = S.superstructure_half_beam(px, S.A_DECK_Z) - 0.22
            # Turned white steel promenade stanchion
            S.bm_add_cylinder_segment(bm, (px, side * hb, za), (px, side * hb, zb - 0.28), 0.085, 0.085, segs=10, mat_idx=W)
            # Decorative base & capital collar
            S.bm_add_box(bm, (px, side * hb, za + 0.12), (0.24, 0.24, 0.24), mat_idx=W)
            S.bm_add_box(bm, (px, side * hb, zb - 0.26), (0.24, 0.24, 0.18), mat_idx=W)
        # Continuous upper frieze beam along open promenade
        for i in range(n_cols_aft):
            x0 = -65.0 + (6.0 - (-65.0)) * (i / n_cols_aft)
            x1 = -65.0 + (6.0 - (-65.0)) * ((i + 1) / n_cols_aft)
            zb0, zb1 = S.BOAT_DECK_Z + S.sheer_z(x0), S.BOAT_DECK_Z + S.sheer_z(x1)
            hb0 = S.superstructure_half_beam(0.5 * (x0 + x1), S.A_DECK_Z) - 0.22
            S.bm_add_prism_x(bm, x0, x1, side * hb0, 0.12, 0.12, zb0 - 0.34, zb1 - 0.34, zb0, zb1, mat_idx=W)

    S.finalize_bmesh_to_object(
        bm, "Superstructure_A_Deck", col, materials=mat_list,
        smooth_all=False, uv_mode="BOX", uv_scale=0.25
    )


def _add_skylight_dome(bm, center_x: float, center_y: float, base_z: float,
                       length: float, width: float, height: float,
                       white_mat: int, iron_mat: int, glass_mat: int):
    """Build a barrel-vaulted wrought-iron & leaded glass Grand Staircase dome."""
    # Curb base
    S.bm_add_box(bm, (center_x, center_y, base_z + 0.20), (length + 0.4, width + 0.4, 0.40), mat_idx=white_mat)
    n_u = 10
    n_v = 12
    # Barrel arch curves across width (Y) or length (X); Titanic's domes arch across Y with elliptical X profile
    grid = []
    for iu in range(n_u + 1):
        ut = (iu / n_u) * 2.0 - 1.0  # -1..+1 along X
        x = center_x + ut * (length * 0.5)
        # Subtle oval lengthwise profile
        x_arch = math.sqrt(max(0.05, 1.0 - (ut * 0.72) ** 2))
        row = []
        for iv in range(n_v + 1):
            vt = iv / n_v  # 0..1 across Y
            ang = vt * math.pi
            y = center_y - math.cos(ang) * (width * 0.5)
            z = base_z + 0.38 + math.sin(ang) * height * x_arch
            row.append(bm.verts.new((x, y, z)))
        grid.append(row)

    for iu in range(n_u):
        for iv in range(n_v):
            f = bm.faces.new((grid[iu][iv], grid[iu + 1][iv], grid[iu + 1][iv + 1], grid[iu][iv + 1]))
            f.material_index = glass_mat
            f.smooth = True

    # End gable tympanums
    for iu, rev in ((0, True), (n_u, False)):
        pts = grid[iu]
        if rev:
            pts = list(reversed(pts))
        f = bm.faces.new(pts)
        f.material_index = white_mat
        f.smooth = False

    # Wrought-iron structural ribs over the dome glass
    for iu in range(0, n_u + 1, 2):
        for iv in range(n_v):
            p0 = grid[iu][iv].co
            p1 = grid[iu][iv + 1].co
            S.bm_add_cylinder_segment(bm, p0 + Vector((0, 0, 0.02)), p1 + Vector((0, 0, 0.02)),
                                      0.045, 0.045, segs=6, mat_idx=iron_mat)
    for iv in (0, 3, 6, 9, 12):
        for iu in range(n_u):
            p0 = grid[iu][iv].co
            p1 = grid[iu + 1][iv].co
            S.bm_add_cylinder_segment(bm, p0 + Vector((0, 0, 0.02)), p1 + Vector((0, 0, 0.02)),
                                      0.035, 0.035, segs=6, mat_idx=iron_mat)


def _add_pitched_skylight(bm, cx: float, cy: float, base_z: float,
                          length: float, width: float, ridge_h: float,
                          white_mat: int, glass_mat: int, iron_mat: int):
    """Add a pitched nautical glass skylight cupola with iron mullions."""
    S.bm_add_box(bm, (cx, cy, base_z + 0.18), (length, width, 0.36), mat_idx=white_mat)
    hx, hy = length * 0.48, width * 0.48
    z0 = base_z + 0.36
    zr = z0 + ridge_h
    v_fl = bm.verts.new((cx + hx, cy + hy, z0))
    v_fr = bm.verts.new((cx + hx, cy - hy, z0))
    v_al = bm.verts.new((cx - hx, cy + hy, z0))
    v_ar = bm.verts.new((cx - hx, cy - hy, z0))
    v_rf = bm.verts.new((cx + hx, cy, zr))
    v_ra = bm.verts.new((cx - hx, cy, zr))

    for quad, m in (
        ((v_al, v_fl, v_rf, v_ra), glass_mat),
        ((v_fr, v_ar, v_ra, v_rf), glass_mat),
        ((v_fl, v_fr, v_rf), white_mat),
        ((v_ar, v_al, v_ra), white_mat),
    ):
        f = bm.faces.new(quad)
        f.material_index = m
        f.smooth = False

    # Ridge beam & skylight glazing mullions
    S.bm_add_cylinder_segment(bm, (cx - hx, cy, zr + 0.02), (cx + hx, cy, zr + 0.02), 0.05, 0.05, segs=6, mat_idx=iron_mat)
    n_mull = max(3, int(length / 1.1))
    for k in range(n_mull + 1):
        mx = cx - hx + length * 0.96 * (k / n_mull)
        S.bm_add_cylinder_segment(bm, (mx, cy + hy, z0 + 0.02), (mx, cy, zr + 0.02), 0.03, 0.03, segs=6, mat_idx=iron_mat)
        S.bm_add_cylinder_segment(bm, (mx, cy - hy, z0 + 0.02), (mx, cy, zr + 0.02), 0.03, 0.03, segs=6, mat_idx=iron_mat)


def _build_boat_deck_and_houses(col, mats):
    """Build Boat Deck floor, overhanging fascia & brackets, Navigating Bridge +
    overhanging wings, Wheelhouse, Officers' Quarters, Grand Staircase Domes,
    Gymnasium, Lounge/Engine/Smoke Room raised roofs, and 2nd Class Entrance.
    """
    bm = bmesh.new()
    mat_list = [
        mats["white"],          # 0
        mats["deck_teak"],      # 1
        mats["teak_varnish"],   # 2
        mats["glass_window"],   # 3
        mats["glass_dome"],     # 4
        mats["iron_dark"],      # 5
        mats["brass"],          # 6
        mats["nav_red"],        # 7
        mats["nav_green"],      # 8
        mats["canvas_light"],   # 9
    ]
    W, TEAK, VARN, GLASS, DOME, IRON, BRASS, NRED, NGRN, CANV = range(10)

    # 1. Boat Deck Floor [-65.5 .. +69.5]
    _build_deck_floor_mesh(bm, S.BOAT_DECK_AFT_X, S.BOAT_DECK_FWD_X, S.BOAT_DECK_Z, 0.28, 0.08, TEAK, W, n_segs=38)

    # Under-Boat-Deck curved support brackets along A-deck overhang
    for side in (1, -1):
        for bx in [-62.0 + k * 4.5 for k in range(29)]:
            zb = S.BOAT_DECK_Z + S.sheer_z(bx)
            hb = S.superstructure_half_beam(bx, S.BOAT_DECK_Z) - 0.15
            S.bm_add_box(bm, (bx, side * (hb - 0.35), zb - 0.38), (0.12, 0.70, 0.32), mat_idx=W)

    # 2. NAVIGATING BRIDGE [+66.5 .. +69.5] + OVERHANGING BRIDGE WINGS (to Y = ±15.2 m!)
    z_br = S.BOAT_DECK_Z + S.sheer_z(68.0)
    hb_br = S.superstructure_half_beam(68.0, S.BOAT_DECK_Z)
    wing_half_y = 15.15  # Protrudes cleanly ~1.4 m past hull edge!

    # Extended bridge deck walkway out to wing tips
    S.bm_add_box(bm, (67.85, 0.0, z_br - 0.10), (2.75, wing_half_y * 2.0, 0.22), mat_idx=TEAK)
    S.bm_add_box(bm, (67.85, 0.0, z_br - 0.24), (2.82, wing_half_y * 2.04, 0.14), mat_idx=W)

    # Bridge front curved/angled steel screen + canvas dodger + teak top rail
    S.bm_add_box(bm, (69.15, 0.0, z_br + 0.65), (0.18, wing_half_y * 2.0, 1.30), mat_idx=W)
    S.bm_add_box(bm, (69.15, 0.0, z_br + 1.33), (0.24, wing_half_y * 2.02, 0.08), mat_idx=VARN)
    # Dark canvas weather dodger band along upper half of bridge front
    S.bm_add_box(bm, (69.25, 0.0, z_br + 0.96), (0.04, wing_half_y * 1.96, 0.62), mat_idx=CANV)

    # Overhanging Bridge Wing Cabs & Diagonal Cantilever Brackets + Sidelights (Port Red / Stbd Green)
    for side in (1, -1):
        # Wing cab end bulkhead & sheltered wing roof
        S.bm_add_box(bm, (67.85, side * wing_half_y, z_br + 1.15), (2.75, 0.18, 2.30), mat_idx=W)
        S.bm_add_box(bm, (67.85, side * (wing_half_y - 1.35), z_br + 2.34), (2.85, 2.75, 0.14), mat_idx=W)
        S.bm_add_box(bm, (66.52, side * (wing_half_y - 1.35), z_br + 1.15), (0.18, 2.70, 2.30), mat_idx=W)
        # Wing cab windows (forward & outboard)
        S.bm_add_framed_window(bm, Vector((69.20, side * (wing_half_y - 1.05), z_br + 1.55)),
                               Vector((1.0, 0.0, 0.0)), width=1.10, height=0.85, frame_mat=W, glass_mat=GLASS)
        S.bm_add_framed_window(bm, Vector((67.85, side * (wing_half_y + 0.08), z_br + 1.55)),
                               Vector((0.0, float(side), 0.0)), width=1.40, height=0.85, frame_mat=W, glass_mat=GLASS, mullions=1)
        # Diagonal cantilever support struts under bridge wings down to A-deck hull edge
        for bx in (66.7, 68.9):
            p_tip = Vector((bx, side * (wing_half_y - 0.15), z_br - 0.25))
            p_root = Vector((bx, side * (hb_br - 0.35), z_br - 1.55))
            S.bm_add_cylinder_segment(bm, p_root, p_tip, 0.09, 0.09, segs=8, mat_idx=W)
        # Port (Red) / Starboard (Green) Navigation Sidelight Boxes on forward outer wings
        light_mat = NRED if side > 0 else NGRN
        S.bm_add_box(bm, (69.18, side * (wing_half_y - 0.28), z_br + 1.98), (0.45, 0.34, 0.48), mat_idx=W)
        S.bm_add_box(bm, (69.42, side * (wing_half_y - 0.28), z_br + 1.98), (0.06, 0.22, 0.32), mat_idx=light_mat)

    # Bridge interior instruments (open bridge deck): central brass binnacle & twin engine telegraphs
    S.bm_add_cylinder_segment(bm, (67.8, 0.0, z_br), (67.8, 0.0, z_br + 1.25), 0.16, 0.20, segs=12, mat_idx=VARN)
    S.bm_add_cylinder_segment(bm, (67.8, 0.0, z_br + 1.25), (67.8, 0.0, z_br + 1.50), 0.22, 0.18, segs=12, mat_idx=BRASS)
    for ty in (-2.4, 2.4, -13.6, 13.6):
        S.bm_add_cylinder_segment(bm, (68.1, ty, z_br), (68.1, ty, z_br + 1.15), 0.09, 0.07, segs=10, mat_idx=BRASS)
        S.bm_add_cylinder_segment(bm, (68.1, ty - 0.12, z_br + 1.24), (68.1, ty + 0.12, z_br + 1.24), 0.20, 0.20, segs=12, mat_idx=BRASS)

    # 3. WHEELHOUSE [+62.2 .. +66.5, Y = ±4.5 m]
    z_wh = S.BOAT_DECK_Z + S.sheer_z(64.5)
    S.bm_add_box(bm, (64.35, 0.0, z_wh + 1.38), (4.30, 8.80, 2.76), mat_idx=W)
    S.bm_add_box(bm, (64.35, 0.0, z_wh + 2.82), (4.55, 9.10, 0.14), mat_idx=W)
    for wy in (-3.2, -1.6, 0.0, 1.6, 3.2):
        S.bm_add_framed_window(bm, Vector((66.52, wy, z_wh + 1.65)), Vector((1.0, 0.0, 0.0)),
                               width=0.88, height=1.05, frame_mat=W, glass_mat=GLASS)
    for side in (1, -1):
        _add_teak_door(bm, Vector((64.2, side * 4.42, z_wh + 1.05)), Vector((0.0, float(side), 0.0)),
                       white_mat=W, teak_mat=VARN, brass_mat=BRASS, glass_mat=GLASS)
    # Standard Compass platform pedestal on Wheelhouse roof
    S.bm_add_cylinder_segment(bm, (64.4, 0.0, z_wh + 2.88), (64.4, 0.0, z_wh + 4.05), 0.18, 0.18, segs=10, mat_idx=VARN)
    S.bm_add_cylinder_segment(bm, (64.4, 0.0, z_wh + 4.05), (64.4, 0.0, z_wh + 4.35), 0.24, 0.20, segs=12, mat_idx=BRASS)

    # 4. OFFICERS' QUARTERS & MARCONI WIRELESS ROOM [+38.0 .. +62.2, Y = ±7.8 m]
    z_oq = S.BOAT_DECK_Z + S.sheer_z(50.0)
    S.bm_add_box(bm, (50.1, 0.0, z_oq + 1.32), (24.2, 15.6, 2.64), mat_idx=W)
    S.bm_add_box(bm, (50.1, 0.0, z_oq + 2.70), (24.5, 16.0, 0.14), mat_idx=W)  # Roof holding Collapsibles A & B!
    for side in (1, -1):
        for wx in [39.5 + k * 2.15 for k in range(11)]:
            if abs(wx - 47.5) < 1.2:
                _add_teak_door(bm, Vector((wx, side * 7.82, z_oq + 1.02)), Vector((0.0, float(side), 0.0)),
                               white_mat=W, teak_mat=VARN, brass_mat=BRASS, glass_mat=GLASS)
            else:
                S.bm_add_framed_window(bm, Vector((wx, side * 7.82, z_oq + 1.48)), Vector((0.0, float(side), 0.0)),
                                       width=0.88, height=1.08, frame_mat=W, glass_mat=GLASS)
    # Marconi Room Lead-in insulator box on roof behind Funnel #1
    S.bm_add_box(bm, (40.5, 1.8, z_oq + 2.95), (1.8, 1.4, 0.42), mat_idx=W)

    # 5. FORWARD GRAND STAIRCASE ENTRANCE & BARREL-VAULTED DOME [+26.5 .. +38.0]
    z_gs = S.BOAT_DECK_Z + S.sheer_z(32.2)
    S.bm_add_box(bm, (32.25, 0.0, z_gs + 1.36), (11.5, 16.4, 2.72), mat_idx=W)
    S.bm_add_box(bm, (32.25, 0.0, z_gs + 2.78), (11.8, 16.8, 0.14), mat_idx=W)
    for side in (1, -1):
        for wx in (28.0, 30.2, 34.4, 36.6):
            S.bm_add_framed_window(bm, Vector((wx, side * 8.22, z_gs + 1.48)), Vector((0.0, float(side), 0.0)),
                                   width=1.05, height=1.22, frame_mat=W, glass_mat=GLASS, mullions=1)
        _add_teak_door(bm, Vector((32.25, side * 8.22, z_gs + 1.05)), Vector((0.0, float(side), 0.0)),
                       width=1.25, height=2.10, white_mat=W, teak_mat=VARN, brass_mat=BRASS, glass_mat=GLASS)
    _add_skylight_dome(bm, 32.25, 0.0, z_gs + 2.84, length=7.8, width=5.4, height=1.75,
                       white_mat=W, iron_mat=IRON, glass_mat=DOME)

    # 6. GYMNASIUM (Starboard +12.5..+25.0) & BOILER #2 CASING HOUSE [+12.0 .. +26.5]
    z_gym = S.BOAT_DECK_Z + S.sheer_z(19.0)
    S.bm_add_box(bm, (19.25, 0.0, z_gym + 1.34), (14.5, 16.2, 2.68), mat_idx=W)
    S.bm_add_box(bm, (19.25, 0.0, z_gym + 2.74), (14.8, 16.6, 0.14), mat_idx=W)
    # Iconic 6 tall Gymnasium windows on Starboard (-Y)
    for wx in [13.8 + k * 2.05 for k in range(6)]:
        S.bm_add_framed_window(bm, Vector((wx, -8.12, z_gym + 1.45)), Vector((0.0, -1.0, 0.0)),
                               width=1.35, height=1.65, frame_mat=W, glass_mat=GLASS, mullions=1)
    # Port side windows & doors
    for wx in [14.0 + k * 2.25 for k in range(5)]:
        S.bm_add_framed_window(bm, Vector((wx, 8.12, z_gym + 1.45)), Vector((0.0, 1.0, 0.0)),
                               width=0.95, height=1.15, frame_mat=W, glass_mat=GLASS)

    # 7. 1ST CLASS LOUNGE RAISED ROOF HOUSE [-12.0 .. +12.0, Y = ±7.2 m]
    z_lng = S.BOAT_DECK_Z + S.sheer_z(0.0)
    S.bm_add_box(bm, (0.0, 0.0, z_lng + 0.90), (24.0, 14.4, 1.80), mat_idx=W)
    S.bm_add_box(bm, (0.0, 0.0, z_lng + 1.86), (24.4, 14.8, 0.14), mat_idx=W)
    for side in (1, -1):
        for wx in [-10.0 + k * 2.5 for k in range(9)]:
            S.bm_add_framed_window(bm, Vector((wx, side * 7.22, z_lng + 1.15)), Vector((0.0, float(side), 0.0)),
                                   width=1.40, height=0.85, frame_mat=W, glass_mat=GLASS, mullions=1)
    _add_pitched_skylight(bm, -5.5, 0.0, z_lng + 1.92, length=7.5, width=4.6, ridge_h=0.95,
                          white_mat=W, glass_mat=DOME, iron_mat=IRON)
    _add_pitched_skylight(bm, 7.2, 0.0, z_lng + 1.92, length=5.2, width=4.2, ridge_h=0.85,
                          white_mat=W, glass_mat=DOME, iron_mat=IRON)

    # 8. ENGINE CASING, TANK ROOM & AFT GRAND STAIRCASE DOME [-38.0 .. -12.0]
    z_eng = S.BOAT_DECK_Z + S.sheer_z(-25.0)
    S.bm_add_box(bm, (-25.0, 0.0, z_eng + 1.25), (26.0, 13.8, 2.50), mat_idx=W)
    S.bm_add_box(bm, (-25.0, 0.0, z_eng + 2.56), (26.4, 14.2, 0.14), mat_idx=W)
    for side in (1, -1):
        for wx in [-36.0 + k * 2.4 for k in range(10)]:
            S.bm_add_framed_window(bm, Vector((wx, side * 6.92, z_eng + 1.42)), Vector((0.0, float(side), 0.0)),
                                   width=1.05, height=1.15, frame_mat=W, glass_mat=GLASS, mullions=1)
    # Reciprocating engine casing louvered skylight & Aft Grand Staircase Dome
    _add_pitched_skylight(bm, -23.5, 0.0, z_eng + 2.62, length=8.5, width=5.8, ridge_h=1.10,
                          white_mat=W, glass_mat=DOME, iron_mat=IRON)
    _add_skylight_dome(bm, -32.8, 0.0, z_eng + 2.62, length=6.2, width=4.4, height=1.35,
                       white_mat=W, iron_mat=IRON, glass_mat=DOME)

    # 9. 1ST CLASS SMOKE ROOM & TURBINE CASING [-56.0 .. -38.0]
    z_smk = S.BOAT_DECK_Z + S.sheer_z(-47.0)
    S.bm_add_box(bm, (-47.0, 0.0, z_smk + 1.15), (18.0, 13.6, 2.30), mat_idx=W)
    S.bm_add_box(bm, (-47.0, 0.0, z_smk + 2.36), (18.4, 14.0, 0.14), mat_idx=W)
    for side in (1, -1):
        for wx in [-54.5 + k * 2.4 for k in range(7)]:
            S.bm_add_framed_window(bm, Vector((wx, side * 6.82, z_smk + 1.32)), Vector((0.0, float(side), 0.0)),
                                   width=1.08, height=1.05, frame_mat=W, glass_mat=GLASS, mullions=1)
    _add_pitched_skylight(bm, -52.8, 0.0, z_smk + 2.42, length=4.5, width=4.2, ridge_h=0.75,
                          white_mat=W, glass_mat=DOME, iron_mat=IRON)

    # 10. 2ND CLASS ENTRANCE HOUSE [-63.2 .. -56.5]
    z_2c = S.BOAT_DECK_Z + S.sheer_z(-59.8)
    S.bm_add_box(bm, (-59.85, 0.0, z_2c + 1.25), (6.7, 11.4, 2.50), mat_idx=W)
    S.bm_add_box(bm, (-59.85, 0.0, z_2c + 2.56), (7.0, 11.8, 0.14), mat_idx=W)
    for wy in (-3.6, -1.6, 1.6, 3.6):
        S.bm_add_framed_window(bm, Vector((-63.22, wy, z_2c + 1.45)), Vector((-1.0, 0.0, 0.0)),
                               width=0.90, height=1.10, frame_mat=W, glass_mat=GLASS)
    _add_teak_door(bm, Vector((-63.22, 0.0, z_2c + 1.05)), Vector((-1.0, 0.0, 0.0)),
                   white_mat=W, teak_mat=VARN, brass_mat=BRASS, glass_mat=GLASS)
    _add_pitched_skylight(bm, -59.85, 0.0, z_2c + 2.62, length=3.4, width=3.4, ridge_h=0.60,
                          white_mat=W, glass_mat=DOME, iron_mat=IRON)

    S.finalize_bmesh_to_object(
        bm, "Superstructure_Boat_Deck_and_Houses", col, materials=mat_list,
        smooth_all=False, uv_mode="DECK", uv_scale=0.25
    )


def build(col_super, mats):
    """Build complete Step 3 Multi-Tier Superstructure & Teak Decks."""
    _build_weather_decks(col_super, mats)
    _build_b_deck(col_super, mats)
    _build_a_deck(col_super, mats)
    _build_boat_deck_and_houses(col_super, mats)
