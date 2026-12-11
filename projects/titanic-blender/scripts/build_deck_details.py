"""Build RMS Titanic deck equipment and furniture:
  - 8 Electric Cargo Cranes + 1 Bow Anchor Crane
  - Forecastle Breakwater, 3 Capstans, Windlasses, Anchor Chains, Cargo Hatches #1-#6
  - Raised Compass Platform & Aft Docking Bridge (with spoked helm & telegraphs)
  - Continuous 4-Bar Stanchion Railings + Varnished Teak Top Caps
  - Exterior Companionway Stairs across Forecastle / Well / B / A / Boat Decks
  - 60+ Slatted Teak & Cast-Iron Benches, 50+ Red-Mouthed Cowl Vents, Bollards,
    Lamp Posts, and Red/White Lifebuoys.
"""

import math
import bpy
import bmesh
from mathutils import Vector, Matrix, Euler

import titanic_spec as S


def _add_electric_crane(bm, base_pos: Vector, yaw_deg: float, jibe_deg: float = 38.0,
                        with_buff_base: bool = False,
                        white_mat: int = 0, buff_mat: int = 1, iron_mat: int = 2, teak_mat: int = 3):
    """Build a detailed Harland & Wolff electric deck cargo crane with truss-lattice boom."""
    yaw = math.radians(yaw_deg)
    rot_z = Euler((0.0, 0.0, yaw), 'XYZ').to_matrix()

    def _p(lx, ly, lz):
        return base_pos + rot_z @ Vector((lx, ly, lz))

    # Heavy cylindrical pedestal base (buff band at bottom if specified, matching Ref Image 6)
    ped_h = 2.05
    if with_buff_base:
        S.bm_add_cylinder_segment(bm, _p(0, 0, -0.05), _p(0, 0, 0.50), 1.04, 1.04, segs=18, mat_idx=buff_mat)
        S.bm_add_cylinder_segment(bm, _p(0, 0, 0.50), _p(0, 0, ped_h), 1.02, 0.98, segs=18, mat_idx=white_mat)
    else:
        S.bm_add_cylinder_segment(bm, _p(0, 0, -0.05), _p(0, 0, ped_h), 1.04, 0.98, segs=18, mat_idx=white_mat)

    # Dark cast-iron slew ring collar
    S.bm_add_cylinder_segment(bm, _p(0, 0, ped_h), _p(0, 0, ped_h + 0.16), 1.02, 1.02, segs=18, mat_idx=iron_mat)

    # Rotating machinery turret / winch cab
    z_cab = ped_h + 0.16
    S.bm_add_box(bm, _p(-0.20, 0.0, z_cab + 1.15), (1.35, 1.25, 2.30), mat_idx=white_mat, rot_euler=Euler((0, 0, yaw)))
    S.bm_add_box(bm, _p(-0.35, 0.0, z_cab + 2.45), (1.05, 1.10, 0.45), mat_idx=white_mat, rot_euler=Euler((0, 0, yaw)))
    # Side winch drum & operator platform
    S.bm_add_box(bm, _p(0.15, 0.85, z_cab + 0.15), (1.20, 0.60, 0.12), mat_idx=teak_mat, rot_euler=Euler((0, 0, yaw)))
    S.bm_add_cylinder_segment(bm, _p(0.35, -0.68, z_cab + 0.70), _p(0.35, 0.68, z_cab + 0.70), 0.28, 0.28, segs=12, mat_idx=iron_mat)

    # Open Truss-Lattice Jib Boom extending along local +X tilted up by jibe_deg
    boom_len = 9.2
    elev = math.radians(jibe_deg)
    boom_dir = Vector((math.cos(elev), 0.0, math.sin(elev)))
    boom_up = Vector((-math.sin(elev), 0.0, math.cos(elev)))
    root_local = Vector((0.40, 0.0, z_cab + 0.75))

    def _bp(dist, off_y, off_z):
        return _p(*(root_local + boom_dir * dist + Vector((0.0, off_y, 0.0)) + boom_up * off_z))

    n_bays = 7
    # 4 longitudinal angle-chord rails tapering toward boom tip
    for i in range(n_bays):
        d0 = boom_len * (i / n_bays)
        d1 = boom_len * ((i + 1) / n_bays)
        hw0 = 0.26 * (1.0 - 0.50 * (i / n_bays))
        hw1 = 0.26 * (1.0 - 0.50 * ((i + 1) / n_bays))
        hh0 = 0.22 * (1.0 - 0.50 * (i / n_bays))
        hh1 = 0.22 * (1.0 - 0.50 * ((i + 1) / n_bays))
        corners0 = [(-hw0, -hh0), (hw0, -hh0), (hw0, hh0), (-hw0, hh0)]
        corners1 = [(-hw1, -hh1), (hw1, -hh1), (hw1, hh1), (-hw1, hh1)]
        for c in range(4):
            S.bm_add_cylinder_segment(bm, _bp(d0, *corners0[c]), _bp(d1, *corners1[c]), 0.032, 0.030, segs=6, mat_idx=white_mat)
            # Cross-frame batten & diagonal X-brace
            cn = (c + 1) % 4
            S.bm_add_cylinder_segment(bm, _bp(d0, *corners0[c]), _bp(d0, *corners0[cn]), 0.022, 0.022, segs=5, mat_idx=white_mat)
            S.bm_add_cylinder_segment(bm, _bp(d0, *corners0[c]), _bp(d1, *corners1[cn]), 0.018, 0.018, segs=5, mat_idx=white_mat)

    tip_pos = _bp(boom_len, 0.0, 0.0)
    top_head = _p(-0.35, 0.0, z_cab + 2.68)
    # Boom topping cables from turret head to boom tip
    for sy in (-0.18, 0.18):
        S.bm_add_cylinder_segment(bm, _p(-0.35, sy, z_cab + 2.68), _bp(boom_len, sy * 0.6, 0.08), 0.022, 0.022, segs=6, mat_idx=iron_mat)
    # Pulley sheave at tip & hanging steel hoist cable + hook block
    S.bm_add_cylinder_segment(bm, _bp(boom_len, -0.14, 0.0), _bp(boom_len, 0.14, 0.0), 0.22, 0.22, segs=12, mat_idx=iron_mat)
    hook_z = max(base_pos.z + 1.2, tip_pos.z - 4.2)
    p_hook = Vector((tip_pos.x, tip_pos.y, hook_z))
    S.bm_add_cylinder_segment(bm, tip_pos, p_hook, 0.020, 0.020, segs=6, mat_idx=iron_mat)
    S.bm_add_box(bm, p_hook, (0.24, 0.16, 0.34), mat_idx=iron_mat)


def _add_bow_anchor_crane(bm, base_pos: Vector, white_mat: int, iron_mat: int):
    """Build slender curved gooseneck anchor-handling crane at Forecastle stem (+131.5 m)."""
    pts = [
        base_pos + Vector((0.0, 0.0, 0.0)),
        base_pos + Vector((0.0, 0.0, 1.85)),
        base_pos + Vector((0.55, 0.0, 2.85)),
        base_pos + Vector((1.85, 0.0, 3.25)),
        base_pos + Vector((2.85, 0.0, 3.15)),
    ]
    rads = [0.16, 0.14, 0.12, 0.10, 0.08]
    for i in range(len(pts) - 1):
        S.bm_add_cylinder_segment(bm, pts[i], pts[i + 1], rads[i], rads[i + 1], segs=10, mat_idx=white_mat)
    # Diagonal jib brace & tackle cable down toward stem hawse
    S.bm_add_cylinder_segment(bm, pts[1], pts[3], 0.055, 0.055, segs=6, mat_idx=white_mat)
    S.bm_add_cylinder_segment(bm, pts[-1], pts[-1] - Vector((0.0, 0.0, 2.1)), 0.022, 0.022, segs=6, mat_idx=iron_mat)
    S.bm_add_box(bm, pts[-1] - Vector((0.0, 0.0, 2.15)), (0.20, 0.16, 0.28), mat_idx=iron_mat)


def _build_cranes_and_equipment(col_eq, mats):
    """Build all 9 cranes, Forecastle ground tackle, hatches, Compass Platform, and Docking Bridge."""
    bm = bmesh.new()
    mat_list = [
        mats["white"],          # 0
        mats["funnel_buff"],    # 1
        mats["iron_dark"],      # 2
        mats["teak_varnish"],   # 3
        mats["bronze"],         # 4
        mats["canvas_hatch"],   # 5
        mats["brass"],          # 6
    ]
    W, BUFF, IRON, TEAK, BRONZE, HATCH, BRASS = range(7)

    # 1. 8 Electric Cargo Cranes + 1 Bow Anchor Crane
    # Fwd Well Deck (2 cranes at X = +78.2, Y = ±9.2)
    for side in (1, -1):
        z_fw = S.C_DECK_Z + S.sheer_z(78.2)
        _add_electric_crane(bm, Vector((78.2, side * 9.2, z_fw)), yaw_deg=(15.0 if side < 0 else -15.0),
                            jibe_deg=40.0, with_buff_base=False,
                            white_mat=W, buff_mat=BUFF, iron_mat=IRON, teak_mat=TEAK)

    # B-Deck Aft Overhang (2 cranes at X = -73.5, Y = ±9.8)
    for side in (1, -1):
        z_bd = S.B_DECK_Z + S.sheer_z(-73.5)
        _add_electric_crane(bm, Vector((-73.5, side * 9.8, z_bd)), yaw_deg=(-155.0 if side > 0 else 155.0),
                            jibe_deg=38.0, with_buff_base=False,
                            white_mat=W, buff_mat=BUFF, iron_mat=IRON, teak_mat=TEAK)

    # Aft Well Deck (2 cranes at X = -84.5, Y = ±8.5, buff base ring matching Ref Image 6)
    for side in (1, -1):
        z_aw = S.C_DECK_Z + S.sheer_z(-84.5)
        _add_electric_crane(bm, Vector((-84.5, side * 8.5, z_aw)), yaw_deg=(-140.0 if side > 0 else 140.0),
                            jibe_deg=42.0, with_buff_base=True,
                            white_mat=W, buff_mat=BUFF, iron_mat=IRON, teak_mat=TEAK)

    # Poop Deck Forward Corners (2 cranes at X = -101.0, Y = ±7.8 angled fwd over Aft Well Deck)
    for side in (1, -1):
        z_pd = S.B_DECK_Z + S.sheer_z(-101.0)
        _add_electric_crane(bm, Vector((-101.0, side * 7.8, z_pd)), yaw_deg=(-28.0 if side > 0 else 28.0),
                            jibe_deg=34.0, with_buff_base=False,
                            white_mat=W, buff_mat=BUFF, iron_mat=IRON, teak_mat=TEAK)

    # Bow Anchor Crane (X = +131.5)
    _add_bow_anchor_crane(bm, Vector((131.2, 0.0, S.B_DECK_Z + S.sheer_z(131.2))), white_mat=W, iron_mat=IRON)

    # 2. FORECASTLE WAVE BREAKWATER, CAPSTANS, WINDLASSES & ANCHOR CHAINS
    # V-Shaped Curved Wave Breakwater at X ≈ +103.5 .. +106.0
    for side in (1, -1):
        n_bw = 6
        x_tip = 106.2
        x_edge = 102.0
        for i in range(n_bw):
            t0, t1 = i / n_bw, (i + 1) / n_bw
            x0 = x_tip + (x_edge - x_tip) * t0
            x1 = x_tip + (x_edge - x_tip) * t1
            z0 = S.B_DECK_Z + S.sheer_z(x0)
            z1 = S.B_DECK_Z + S.sheer_z(x1)
            hb0 = S.hull_half_beam(x0, z0) - 0.25
            hb1 = S.hull_half_beam(x1, z1) - 0.25
            y0 = side * hb0 * t0
            y1 = side * hb1 * t1
            p0 = Vector((x0, y0, z0))
            p1 = Vector((x1, y1, z1))
            seg = p1 - p0
            seg_len = seg.length
            yaw_bw = math.atan2(seg.y, seg.x)
            S.bm_add_box(bm, (p0 + p1) * 0.5 + Vector((0, 0, 0.62)), (seg_len + 0.04, 0.16, 1.24),
                         mat_idx=W, rot_euler=Euler((0, 0, yaw_bw)))
            # Aft triangular stiffener bracket
            if i % 2 == 1:
                S.bm_add_box(bm, p0 + Vector((-0.25, 0, 0.45)), (0.45, 0.08, 0.90),
                             mat_idx=W, rot_euler=Euler((0, 0, yaw_bw)))

    # 3 Heavy Capstans & Twin Anchor Windlasses [+116 .. +128]
    for cx, cy, cr in ((126.5, 0.0, 0.68), (120.2, -2.5, 0.62), (120.2, 2.5, 0.62)):
        zc = S.B_DECK_Z + S.sheer_z(cx)
        S.bm_add_cylinder_segment(bm, (cx, cy, zc), (cx, cy, zc + 0.35), cr * 1.15, cr * 0.92, segs=16, mat_idx=IRON)
        S.bm_add_cylinder_segment(bm, (cx, cy, zc + 0.35), (cx, cy, zc + 1.15), cr * 0.62, cr * 0.78, segs=16, mat_idx=BRONZE)
        S.bm_add_cylinder_segment(bm, (cx, cy, zc + 1.15), (cx, cy, zc + 1.32), cr * 0.96, cr * 0.90, segs=16, mat_idx=IRON)

    # Heavy Windlass Gear Box at X = +117.2
    zw = S.B_DECK_Z + S.sheer_z(117.2)
    S.bm_add_box(bm, (117.2, 0.0, zw + 0.65), (1.8, 4.4, 1.25), mat_idx=IRON)
    S.bm_add_cylinder_segment(bm, (117.2, -2.8, zw + 0.75), (117.2, 2.8, zw + 0.75), 0.52, 0.52, segs=14, mat_idx=IRON)

    # Heavy Linked Anchor Chains across Forecastle deck from hawsepipes to windlass
    for p_start, p_end in (
        (Vector((127.5, 2.1, S.B_DECK_Z + S.sheer_z(127.5) + 0.14)), Vector((117.5, 1.3, zw + 0.16))),
        (Vector((127.5, -2.1, S.B_DECK_Z + S.sheer_z(127.5) + 0.14)), Vector((117.5, -1.3, zw + 0.16))),
        (Vector((131.5, 0.0, S.B_DECK_Z + S.sheer_z(131.5) + 0.14)), Vector((126.5, 0.0, S.B_DECK_Z + S.sheer_z(126.5) + 0.16))),
    ):
        d = p_end - p_start
        n_links = int(d.length / 0.24)
        for il in range(n_links):
            lp = p_start.lerp(p_end, il / max(n_links, 1))
            rot_l = Euler((0.0 if il % 2 == 0 else math.radians(65), 0.0, math.atan2(d.y, d.x)))
            S.bm_add_box(bm, lp, (0.28, 0.16, 0.09), mat_idx=IRON, rot_euler=rot_l)

    # 3. CARGO HATCHES #1 - #6 (White Steel Coaming + Peaked Canvas Tarpaulin + Iron Battens)
    hatch_specs = [
        # (cx, base_z, length, width, coam_h)
        (110.5, S.B_DECK_Z, 5.8, 4.8, 0.85),   # Hatch #1 Forecastle
        (85.5, S.C_DECK_Z, 7.6, 6.2, 0.95),    # Hatch #2 Forward Well Deck
        (78.0, S.C_DECK_Z, 3.6, 4.8, 0.85),    # Hatch #3 Forward Well Deck
        (-90.5, S.C_DECK_Z, 6.6, 5.8, 0.95),   # Hatch #4 / #5 Aft Well Deck
        (-113.0, S.B_DECK_Z, 5.2, 4.4, 0.85),  # Hatch #6 Poop Deck
    ]
    for hx, h_base, hl, hw, ch in hatch_specs:
        zh = h_base + S.sheer_z(hx)
        S.bm_add_box(bm, (hx, 0.0, zh + ch * 0.5), (hl, hw, ch), mat_idx=W)
        # Slightly pitched dark canvas tarpaulin cover & iron batten bars
        S.bm_add_box(bm, (hx, 0.0, zh + ch + 0.12), (hl + 0.12, hw + 0.12, 0.24), mat_idx=HATCH)
        S.bm_add_box(bm, (hx, 0.0, zh + ch + 0.28), (hl - 0.1, hw * 0.55, 0.14), mat_idx=HATCH)
        for bx_rel in (-hl * 0.35, 0.0, hl * 0.35):
            S.bm_add_box(bm, (hx + bx_rel, 0.0, zh + ch + 0.36), (0.08, hw + 0.16, 0.05), mat_idx=IRON)

    # Steam Cargo Winches in Fwd & Aft Well Decks
    for wx, wy in ((80.8, -3.6), (80.8, 3.6), (-86.2, -3.5), (-86.2, 3.5)):
        zw_d = S.C_DECK_Z + S.sheer_z(wx)
        S.bm_add_box(bm, (wx, wy, zw_d + 0.45), (1.35, 1.85, 0.90), mat_idx=IRON)
        S.bm_add_cylinder_segment(bm, (wx, wy - 1.15, zw_d + 0.55), (wx, wy + 1.15, zw_d + 0.55), 0.30, 0.30, segs=12, mat_idx=IRON)

    # 4. COMPASS PLATFORM TOWER (X = +1.5, Y = 0 between Funnels #2 and #3)
    z_cp_base = S.BOAT_DECK_Z + S.sheer_z(1.5) + 1.88
    z_cp_top = z_cp_base + 3.85
    # 4 slim structural steel support pillars + diagonal X-bracing
    for px in (-1.45, 1.45):
        for py in (-1.45, 1.45):
            S.bm_add_cylinder_segment(bm, (1.5 + px, py, z_cp_base), (1.5 + px, py, z_cp_top), 0.09, 0.09, segs=8, mat_idx=W)
    S.bm_add_cylinder_segment(bm, (0.05, -1.45, z_cp_base + 0.4), (2.95, 1.45, z_cp_top - 0.4), 0.04, 0.04, segs=6, mat_idx=W)
    S.bm_add_cylinder_segment(bm, (2.95, -1.45, z_cp_base + 0.4), (0.05, 1.45, z_cp_top - 0.4), 0.04, 0.04, segs=6, mat_idx=W)
    # Compass Platform teak deck & white fascia + railings + central brass binnacle
    S.bm_add_box(bm, (1.5, 0.0, z_cp_top + 0.08), (3.4, 3.4, 0.16), mat_idx=W)
    S.bm_add_box(bm, (1.5, 0.0, z_cp_top + 0.17), (3.25, 3.25, 0.04), mat_idx=TEAK)
    for rx, ry in ((-1.6, -1.6), (1.6, -1.6), (1.6, 1.6), (-1.6, 1.6)):
        S.bm_add_cylinder_segment(bm, (1.5 + rx, ry, z_cp_top + 0.16), (1.5 + rx, ry, z_cp_top + 1.20), 0.04, 0.04, segs=6, mat_idx=W)
    for rz in (0.45, 0.78, 1.12):
        m_r = TEAK if rz > 1.0 else W
        S.bm_add_box(bm, (1.5, -1.6, z_cp_top + rz), (3.25, 0.05, 0.05), mat_idx=m_r)
        S.bm_add_box(bm, (1.5, 1.6, z_cp_top + rz), (3.25, 0.05, 0.05), mat_idx=m_r)
        S.bm_add_box(bm, (3.1, 0.0, z_cp_top + rz), (0.05, 3.25, 0.05), mat_idx=m_r)
        S.bm_add_box(bm, (-0.1, 0.0, z_cp_top + rz), (0.05, 3.25, 0.05), mat_idx=m_r)
    S.bm_add_cylinder_segment(bm, (1.5, 0.0, z_cp_top + 0.18), (1.5, 0.0, z_cp_top + 1.35), 0.16, 0.18, segs=12, mat_idx=TEAK)
    S.bm_add_cylinder_segment(bm, (1.5, 0.0, z_cp_top + 1.35), (1.5, 0.0, z_cp_top + 1.62), 0.22, 0.16, segs=12, mat_idx=BRASS)

    # 5. AFT DOCKING BRIDGE (X = -129.5 on Poop Deck) with Spoked Wooden Helm & Telegraphs
    z_db = S.B_DECK_Z + S.sheer_z(-129.5)
    z_db_top = z_db + 1.70
    S.bm_add_box(bm, (-129.5, 0.0, z_db_top), (2.40, 7.60, 0.16), mat_idx=W)
    S.bm_add_box(bm, (-129.5, 0.0, z_db_top + 0.09), (2.25, 7.45, 0.04), mat_idx=TEAK)
    for px in (-130.5, -128.5):
        for py in (-3.6, -1.2, 1.2, 3.6):
            S.bm_add_cylinder_segment(bm, (px, py, z_db), (px, py, z_db_top), 0.08, 0.08, segs=8, mat_idx=W)
    # Docking bridge railings
    for py in (-3.7, -1.8, 0.0, 1.8, 3.7):
        S.bm_add_cylinder_segment(bm, (-130.6, py, z_db_top + 0.1), (-130.6, py, z_db_top + 1.15), 0.035, 0.035, segs=6, mat_idx=W)
        S.bm_add_cylinder_segment(bm, (-128.4, py, z_db_top + 0.1), (-128.4, py, z_db_top + 1.15), 0.035, 0.035, segs=6, mat_idx=W)
    for rz in (0.42, 0.76, 1.10):
        m_r = TEAK if rz > 1.0 else W
        S.bm_add_box(bm, (-130.6, 0.0, z_db_top + rz), (0.06, 7.45, 0.05), mat_idx=m_r)
        S.bm_add_box(bm, (-128.4, 0.0, z_db_top + rz), (0.06, 7.45, 0.05), mat_idx=m_r)
        S.bm_add_box(bm, (-129.5, -3.7, z_db_top + rz), (2.25, 0.06, 0.05), mat_idx=m_r)
        S.bm_add_box(bm, (-129.5, 3.7, z_db_top + rz), (2.25, 0.06, 0.05), mat_idx=m_r)
    # Spoked wooden helm wheel & twin brass telegraphs on Docking Bridge
    helm_p = Vector((-129.8, 0.0, z_db_top + 1.12))
    S.bm_add_box(bm, (-129.6, 0.0, z_db_top + 0.60), (0.28, 0.34, 1.05), mat_idx=TEAK)
    # Wheel rim & 8 spokes
    n_sp = 8
    rim_r = 0.56
    for k in range(n_sp):
        a0 = 2.0 * math.pi * k / n_sp
        a1 = 2.0 * math.pi * (k + 1) / n_sp
        p0 = helm_p + Vector((0.0, math.cos(a0) * rim_r, math.sin(a0) * rim_r))
        p1 = helm_p + Vector((0.0, math.cos(a1) * rim_r, math.sin(a1) * rim_r))
        S.bm_add_cylinder_segment(bm, p0, p1, 0.032, 0.032, segs=6, mat_idx=TEAK)
        S.bm_add_cylinder_segment(bm, helm_p, helm_p + Vector((0.0, math.cos(a0) * (rim_r + 0.14), math.sin(a0) * (rim_r + 0.14))),
                                  0.022, 0.016, segs=6, mat_idx=TEAK)
    for ty in (-1.6, 1.6):
        S.bm_add_cylinder_segment(bm, (-129.4, ty, z_db_top + 0.1), (-129.4, ty, z_db_top + 1.15), 0.08, 0.065, segs=8, mat_idx=BRASS)
        S.bm_add_cylinder_segment(bm, (-129.4, ty - 0.10, z_db_top + 1.24), (-129.4, ty + 0.10, z_db_top + 1.24), 0.18, 0.18, segs=10, mat_idx=BRASS)

    S.finalize_bmesh_to_object(
        bm, "Deck_Cranes_Hatches_and_Equipment", col_eq, materials=mat_list,
        smooth_all=True, edge_split_deg=42.0, uv_mode="BOX", uv_scale=0.3
    )


def _add_railing_polyline(bm, pts, height: float = 1.08, white_mat: int = 0, teak_mat: int = 1, spacing: float = 1.55):
    """Create continuous 4-bar stanchion railing with varnished teak top cap along 3D polyline `pts`."""
    if len(pts) < 2:
        return
    # Resample stanchions uniformly along polyline
    stanchion_pts = [Vector(pts[0])]
    accum = 0.0
    for i in range(len(pts) - 1):
        p0 = Vector(pts[i])
        p1 = Vector(pts[i + 1])
        seg = p1 - p0
        slen = seg.length
        if slen < 1e-4:
            continue
        n_sub = max(1, int(round(slen / spacing)))
        for k in range(1, n_sub + 1):
            stanchion_pts.append(p0.lerp(p1, k / n_sub))

    # Stanchion vertical posts
    for p in stanchion_pts:
        S.bm_add_cylinder_segment(bm, p, p + Vector((0, 0, height)), 0.022, 0.020, segs=6, mat_idx=white_mat)

    # 3 Horizontal white steel rails + 1 varnished teak top cap rail
    for h_frac, rad, mat_i in (
        (0.28, 0.014, white_mat),
        (0.54, 0.014, white_mat),
        (0.80, 0.014, white_mat),
        (1.00, 0.032, teak_mat),
    ):
        z_off = Vector((0.0, 0.0, height * h_frac))
        for i in range(len(stanchion_pts) - 1):
            S.bm_add_cylinder_segment(bm, stanchion_pts[i] + z_off, stanchion_pts[i + 1] + z_off,
                                      rad, rad, segs=6, mat_idx=mat_i)


def _add_companionway_stair(bm, p_bot: Vector, p_top: Vector, width: float = 1.15,
                            white_mat: int = 0, teak_mat: int = 1):
    """Build detailed white steel companionway stair with teak treads and dual handrails."""
    delta = p_top - p_bot
    horiz = Vector((delta.x, delta.y, 0.0))
    hlen = horiz.length
    if hlen < 0.2:
        return
    fwd = horiz / hlen
    right = Vector((-fwd.y, fwd.x, 0.0))
    hw = width * 0.5
    # Side stringer beams
    for sy in (-hw, hw):
        off = right * sy
        S.bm_add_cylinder_segment(bm, p_bot + off + Vector((0, 0, 0.08)), p_top + off + Vector((0, 0, 0.08)),
                                  0.06, 0.06, segs=6, mat_idx=white_mat)
        # Handrail & posts
        S.bm_add_cylinder_segment(bm, p_bot + off, p_bot + off + Vector((0, 0, 0.98)), 0.024, 0.024, segs=6, mat_idx=white_mat)
        S.bm_add_cylinder_segment(bm, p_top + off, p_top + off + Vector((0, 0, 0.98)), 0.024, 0.024, segs=6, mat_idx=white_mat)
        S.bm_add_cylinder_segment(bm, p_bot + off + Vector((0, 0, 0.98)), p_top + off + Vector((0, 0, 0.98)),
                                  0.028, 0.028, segs=6, mat_idx=teak_mat)
    # Individual teak treads
    n_steps = max(4, int(abs(delta.z) / 0.24))
    yaw = math.atan2(fwd.y, fwd.x)
    for k in range(1, n_steps):
        tp = p_bot.lerp(p_top, k / n_steps)
        S.bm_add_box(bm, tp, (0.28, width - 0.06, 0.05), mat_idx=teak_mat, rot_euler=Euler((0, 0, yaw)))


def _add_deck_bench(bm, pos: Vector, yaw_deg: float, length: float = 2.10,
                    teak_mat: int = 1, iron_mat: int = 2):
    """Build classic Titanic slatted teak & scrolled cast-iron deck bench."""
    rot = Euler((0, 0, math.radians(yaw_deg)))
    rm = rot.to_matrix()

    def _bp(lx, ly, lz):
        return pos + rm @ Vector((lx, ly, lz))

    hl = length * 0.5
    # 3 cast-iron leg frames
    for lx in (-hl * 0.85, 0.0, hl * 0.85):
        S.bm_add_box(bm, _bp(lx, 0.0, 0.22), (0.05, 0.50, 0.44), mat_idx=iron_mat, rot_euler=rot)
        S.bm_add_box(bm, _bp(lx, -0.24, 0.62), (0.05, 0.08, 0.56), mat_idx=iron_mat, rot_euler=rot)
    # 4 seat slats + 4 backrest slats in varnished teak
    for sy in (-0.16, -0.05, 0.06, 0.17):
        S.bm_add_box(bm, _bp(0.0, sy, 0.45), (length, 0.08, 0.03), mat_idx=teak_mat, rot_euler=rot)
    for sz in (0.56, 0.67, 0.78, 0.89):
        S.bm_add_box(bm, _bp(0.0, -0.22, sz), (length, 0.03, 0.08), mat_idx=teak_mat, rot_euler=rot)


def _add_cowl_vent(bm, base_pos: Vector, yaw_deg: float, scale: float = 1.0,
                   white_mat: int = 0, red_mat: int = 3):
    """Build classic white swan-neck cowl ventilator with signal-red flared interior mouth."""
    rot_z = Euler((0, 0, math.radians(yaw_deg))).to_matrix()

    def _vp(lx, ly, lz):
        return base_pos + rot_z @ (Vector((lx, ly, lz)) * scale)

    # Vertical cylindrical standpipe + curved 90-degree flared bell mouth
    segs = 14
    n_arc = 7
    rings = []
    # Base ring
    rings.append(([Vector((math.cos(2 * math.pi * k / segs) * 0.22, math.sin(2 * math.pi * k / segs) * 0.22, 0.0)) for k in range(segs)]))
    rings.append(([Vector((math.cos(2 * math.pi * k / segs) * 0.22, math.sin(2 * math.pi * k / segs) * 0.22, 0.75)) for k in range(segs)]))
    # 90-degree curve toward local +X with growing bell radius
    center_pivot = Vector((0.45, 0.0, 0.75))
    for ia in range(1, n_arc + 1):
        at = ia / n_arc
        theta = at * (math.pi * 0.5)  # 0 (vertical) -> pi/2 (facing +X)
        # Tube center along arc around (0.45, 0, 0.75)
        r_arc = 0.45
        cx = center_pivot.x - r_arc * math.cos(theta)
        cz = center_pivot.z + r_arc * math.sin(theta)
        # Forward vector of tube section
        rad_dir = Vector((-math.cos(theta), 0.0, math.sin(theta)))
        y_dir = Vector((0.0, 1.0, 0.0))
        r_tube = 0.22 + 0.34 * (at ** 1.7)
        ring = [Vector((cx, 0.0, cz)) + rad_dir * (math.cos(2 * math.pi * k / segs) * r_tube) + y_dir * (math.sin(2 * math.pi * k / segs) * r_tube) for k in range(segs)]
        rings.append(ring)

    v_rings = [[bm.verts.new(_vp(p.x, p.y, p.z)) for p in ring] for ring in rings]
    for ir in range(len(v_rings) - 1):
        for k in range(segs):
            kn = (k + 1) % segs
            f = bm.faces.new((v_rings[ir][k], v_rings[ir][kn], v_rings[ir + 1][kn], v_rings[ir + 1][k]))
            f.material_index = white_mat
            f.smooth = True

    # Red interior funnel mouth recessed inside bell end
    mouth_outer = v_rings[-1]
    mouth_inner = [bm.verts.new(_vp(rings[-1][k].x - 0.22, rings[-1][k].y * 0.55, (rings[-1][k].z - 1.20) * 0.55 + 1.20)) for k in range(segs)]
    for k in range(segs):
        kn = (k + 1) % segs
        f = bm.faces.new((mouth_outer[kn], mouth_outer[k], mouth_inner[k], mouth_inner[kn]))
        f.material_index = red_mat
        f.smooth = True
    f_deep = bm.faces.new(list(reversed(mouth_inner)))
    f_deep.material_index = red_mat
    f_deep.smooth = False


def _build_railings_stairs_furniture(col_fur, mats):
    """Build all deck railings, exterior stairs, benches, cowl vents, lamp posts, bollards, and lifebuoys."""
    bm = bmesh.new()
    mat_list = [
        mats["white"],          # 0
        mats["teak_varnish"],   # 1
        mats["iron_dark"],      # 2
        mats["vent_red"],       # 3
        mats["lifebuoy_red"],   # 4
        mats["glass_dome"],     # 5
        mats["brass"],          # 6
    ]
    W, TEAK, IRON, VRED, LRED, LAMPG, BRASS = range(7)

    # --------------------------------------------------------------------------
    # 1. CONTINUOUS 4-BAR DECK RAILINGS WITH TEAK TOP CAPS
    # --------------------------------------------------------------------------
    # A. Poop Deck perimeter [-134.1 .. -98.0] atop solid 0.35 m coaming
    poop_pts_stbd = []
    poop_pts_port = []
    n_p = 26
    for i in range(n_p + 1):
        x = -134.10 + (-98.0 - (-134.10)) * (i / n_p)
        zp = S.B_DECK_Z + S.sheer_z(x) + S.POOP_BULWARK_H
        hb = max(0.0, S.hull_half_beam(x, zp) - 0.14)
        poop_pts_stbd.append((x, -hb, zp))
        poop_pts_port.append((x, hb, zp))
    # Continuous wrap around rounded elliptical stern counter
    poop_full = list(reversed(poop_pts_port)) + poop_pts_stbd
    _add_railing_polyline(bm, poop_full, height=0.88, white_mat=W, teak_mat=TEAK, spacing=1.55)
    # Poop Deck forward break rail (leaving twin stair openings at Y = ±4.5 m)
    z_pf = S.B_DECK_Z + S.sheer_z(-98.0)
    hb_pf = S.hull_half_beam(-98.0, z_pf) - 0.25
    _add_railing_polyline(bm, [(-98.0, -3.5, z_pf), (-98.0, 3.5, z_pf)], height=1.08, white_mat=W, teak_mat=TEAK)
    for side in (1, -1):
        _add_railing_polyline(bm, [(-98.0, side * 5.6, z_pf), (-98.0, side * hb_pf, z_pf)], height=1.08, white_mat=W, teak_mat=TEAK)

    # B. Forecastle perimeter railing atop white bulwark [+95.0 .. +134.1] + aft break rail (+95.0)
    fc_pts_p, fc_pts_s = [], []
    n_fc = 26
    for i in range(n_fc + 1):
        x = 95.0 + (134.10 - 95.0) * (i / n_fc)
        zf = S.B_DECK_Z + S.sheer_z(x) + S.FORECASTLE_BULWARK_H
        hb = max(0.0, S.hull_half_beam(x, zf) - 0.12)
        fc_pts_p.append((x, hb, zf))
        fc_pts_s.append((x, -hb, zf))
    _add_railing_polyline(bm, fc_pts_p + list(reversed(fc_pts_s)), height=0.82, white_mat=W, teak_mat=W, spacing=1.55)

    z_ff = S.B_DECK_Z + S.sheer_z(95.0)
    hb_ff = S.hull_half_beam(95.0, z_ff) - 0.25
    _add_railing_polyline(bm, [(95.0, -3.5, z_ff), (95.0, 3.5, z_ff)], height=1.08, white_mat=W, teak_mat=TEAK)
    for side in (1, -1):
        _add_railing_polyline(bm, [(95.0, side * 5.6, z_ff), (95.0, side * hb_ff, z_ff)], height=1.08, white_mat=W, teak_mat=TEAK)

    # C. B-Deck Aft Overhang Terrace [-78.5 .. -64.0], Fwd B-Deck Terrace [+71.0 .. +75.5], & A-Deck Aft [-70.5 .. -64.0]
    for x_aft, x_fwd, base_z in ((-78.5, -64.0, S.B_DECK_Z), (-70.5, -64.0, S.A_DECK_Z)):
        pts_p, pts_s = [], []
        for i in range(9):
            x = x_aft + (x_fwd - x_aft) * (i / 8.0)
            z = base_z + S.sheer_z(x)
            hb = S.superstructure_half_beam(x, base_z) - 0.16
            pts_p.append((x, hb, z))
            pts_s.append((x, -hb, z))
        _add_railing_polyline(bm, list(reversed(pts_p)) + pts_s, height=1.08, white_mat=W, teak_mat=TEAK)
    # Forward B-Deck exposed roof terrace [+71.0 .. +75.5]
    pts_bf_p, pts_bf_s = [], []
    for i in range(5):
        x = 71.0 + (75.5 - 71.0) * (i / 4.0)
        z = S.A_DECK_Z + S.sheer_z(x)
        hb = S.superstructure_half_beam(x, S.B_DECK_Z) - 0.16
        pts_bf_p.append((x, hb, z))
        pts_bf_s.append((x, -hb, z))
    _add_railing_polyline(bm, pts_bf_p + list(reversed(pts_bf_s)), height=1.08, white_mat=W, teak_mat=TEAK)

    # D. Boat Deck Railings (open amidships promenade [-15.0..+15.0], aft [-65.5..-58.5], fwd [+60.5..+66.5], aft edge [-65.5])
    for side in (1, -1):
        for r_x0, r_x1 in ((-65.5, -58.5), (-15.0, 15.0), (60.5, 66.5)):
            pts = []
            for i in range(13):
                x = r_x0 + (r_x1 - r_x0) * (i / 12.0)
                z = S.BOAT_DECK_Z + S.sheer_z(x)
                hb = S.superstructure_half_beam(x, S.BOAT_DECK_Z) - 0.18
                pts.append((x, side * hb, z))
            _add_railing_polyline(bm, pts, height=1.08, white_mat=W, teak_mat=TEAK)
    # Boat Deck aft railing [-65.5]
    z_ba = S.BOAT_DECK_Z + S.sheer_z(-65.5)
    hb_ba = S.superstructure_half_beam(-65.5, S.BOAT_DECK_Z) - 0.18
    _add_railing_polyline(bm, [(-65.5, -hb_ba, z_ba), (-65.5, -4.8, z_ba)], height=1.08, white_mat=W, teak_mat=TEAK)
    _add_railing_polyline(bm, [(-65.5, -2.5, z_ba), (-65.5, 2.5, z_ba)], height=1.08, white_mat=W, teak_mat=TEAK)
    _add_railing_polyline(bm, [(-65.5, 4.8, z_ba), (-65.5, hb_ba, z_ba)], height=1.08, white_mat=W, teak_mat=TEAK)

    # --------------------------------------------------------------------------
    # 2. EXTERIOR COMPANIONWAY STAIRS
    # --------------------------------------------------------------------------
    for side in (1, -1):
        # Forecastle <-> Fwd Well Deck
        _add_companionway_stair(bm, Vector((91.2, side * 4.5, S.C_DECK_Z + S.sheer_z(91.2))),
                                Vector((95.0, side * 4.5, S.B_DECK_Z + S.sheer_z(95.0))),
                                width=1.25, white_mat=W, teak_mat=TEAK)
        # Fwd Well Deck <-> B-Deck side steps
        _add_companionway_stair(bm, Vector((78.6, side * 5.0, S.C_DECK_Z + S.sheer_z(78.6))),
                                Vector((75.5, side * 5.0, S.B_DECK_Z + S.sheer_z(75.5))),
                                width=1.15, white_mat=W, teak_mat=TEAK)
        # Poop Deck <-> Aft Well Deck
        _add_companionway_stair(bm, Vector((-94.2, side * 4.5, S.C_DECK_Z + S.sheer_z(-94.2))),
                                Vector((-98.0, side * 4.5, S.B_DECK_Z + S.sheer_z(-98.0))),
                                width=1.25, white_mat=W, teak_mat=TEAK)
        # Aft Well Deck <-> B-Deck Aft
        _add_companionway_stair(bm, Vector((-81.6, side * 5.0, S.C_DECK_Z + S.sheer_z(-81.6))),
                                Vector((-78.5, side * 5.0, S.B_DECK_Z + S.sheer_z(-78.5))),
                                width=1.15, white_mat=W, teak_mat=TEAK)
        # B-Deck Aft <-> A-Deck Aft
        _add_companionway_stair(bm, Vector((-74.0, side * 4.4, S.B_DECK_Z + S.sheer_z(-74.0))),
                                Vector((-70.5, side * 4.4, S.A_DECK_Z + S.sheer_z(-70.5))),
                                width=1.15, white_mat=W, teak_mat=TEAK)
        # A-Deck Aft <-> Boat Deck Aft
        _add_companionway_stair(bm, Vector((-69.0, side * 3.6, S.A_DECK_Z + S.sheer_z(-69.0))),
                                Vector((-65.5, side * 3.6, S.BOAT_DECK_Z + S.sheer_z(-65.5))),
                                width=1.15, white_mat=W, teak_mat=TEAK)
        # Poop Deck <-> Docking Bridge
        _add_companionway_stair(bm, Vector((-126.8, side * 2.2, S.B_DECK_Z + S.sheer_z(-126.8))),
                                Vector((-128.4, side * 2.2, S.B_DECK_Z + S.sheer_z(-128.4) + 1.72)),
                                width=0.95, white_mat=W, teak_mat=TEAK)

    # --------------------------------------------------------------------------
    # 3. 60+ SLATTED WOODEN & CAST-IRON DECK BENCHES
    # --------------------------------------------------------------------------
    # Poop Deck bench rows (matching Reference Image 6, safely inside railing)
    for bx in (-123.5, -119.5, -106.5):
        for side in (1, -1):
            zb = S.B_DECK_Z + S.sheer_z(bx)
            y_outer = min(5.4, max(3.9, S.hull_half_beam(bx, zb) - 1.95))
            _add_deck_bench(bm, Vector((bx, side * 2.8, zb)), yaw_deg=(0.0 if bx > -121 else 180.0), length=2.2, teak_mat=TEAK, iron_mat=IRON)
            _add_deck_bench(bm, Vector((bx, side * y_outer, zb)), yaw_deg=(0.0 if bx > -121 else 180.0), length=2.2, teak_mat=TEAK, iron_mat=IRON)

    # Boat Deck promenades (amidships gap, beside lifeboats, & aft)
    for side in (1, -1):
        for bx in (-58.0, -48.0, -37.0, -26.0, -10.5, -4.5, 1.5, 7.5, 13.5, 27.0, 38.5, 50.0):
            zb = S.BOAT_DECK_Z + S.sheer_z(bx)
            # Placed backing against deckhouse walls facing outboard
            y_wall = 8.4 if bx > 12 else (7.6 if bx > -12 else 7.2)
            _add_deck_bench(bm, Vector((bx, side * y_wall, zb)), yaw_deg=(180.0 if side > 0 else 0.0), length=2.1, teak_mat=TEAK, iron_mat=IRON)

    # Open A-Deck Promenade benches [-60 .. +4]
    for side in (1, -1):
        for bx in (-56.0, -46.0, -36.0, -26.0, -16.0, -6.0, 2.0):
            za = S.A_DECK_Z + S.sheer_z(bx)
            hb = S.superstructure_half_beam(bx, S.A_DECK_Z) - 2.30
            _add_deck_bench(bm, Vector((bx, side * hb, za)), yaw_deg=(180.0 if side > 0 else 0.0), length=2.1, teak_mat=TEAK, iron_mat=IRON)

    # --------------------------------------------------------------------------
    # 4. 50+ WHITE / SIGNAL-RED COWL VENTILATORS & MUSHROOM VENTS
    # --------------------------------------------------------------------------
    vent_placements = [
        # Poop Deck (matching Ref Image 6)
        (-125.5, 5.2, S.B_DECK_Z, 180, 0.95), (-125.5, -5.2, S.B_DECK_Z, 180, 0.95),
        (-117.0, 5.6, S.B_DECK_Z, 45, 0.90), (-117.0, -5.6, S.B_DECK_Z, -45, 0.90),
        (-107.0, 6.2, S.B_DECK_Z, 0, 1.00), (-107.0, -6.2, S.B_DECK_Z, 0, 1.00),
        # Aft Well Deck & B-Deck Aft
        (-94.0, 6.8, S.C_DECK_Z, 20, 0.95), (-94.0, -6.8, S.C_DECK_Z, -20, 0.95),
        (-74.0, 5.2, S.B_DECK_Z, 160, 0.85), (-74.0, -5.2, S.B_DECK_Z, -160, 0.85),
        # Fwd Well Deck & Forecastle
        (88.5, 7.2, S.C_DECK_Z, 180, 0.95), (88.5, -7.2, S.C_DECK_Z, 180, 0.95),
        (108.5, 5.2, S.B_DECK_Z, 0, 0.95), (108.5, -5.2, S.B_DECK_Z, 0, 0.95),
        (114.0, 4.6, S.B_DECK_Z, 180, 0.88), (114.0, -4.6, S.B_DECK_Z, 180, 0.88),
    ]
    for vx, vy, v_base, vyaw, vsc in vent_placements:
        zv = v_base + S.sheer_z(vx)
        _add_cowl_vent(bm, Vector((vx, vy, zv)), yaw_deg=vyaw, scale=vsc, white_mat=W, red_mat=VRED)

    # Boat Deck & Boiler Casing Cowl Ventilators clustered around Funnels #1 - #4
    for fx in S.FUNNEL_X:
        zf_roof = S.BOAT_DECK_Z + S.sheer_z(fx) + 2.65
        offsets = [
            (-5.4, 4.2, 145, 0.95), (-5.4, -4.2, -145, 0.95),
            (-2.0, 5.4, 90, 0.80), (-2.0, -5.4, -90, 0.80),
            (2.0, 5.4, 90, 0.80), (2.0, -5.4, -90, 0.80),
        ]
        # Keep clear of Collapsibles A & B stowed on Officers' Quarters roof forward of Funnel #1
        if fx > 40.0:
            offsets += [(4.8, 2.2, 20, 0.85), (4.8, -2.2, -20, 0.85)]
        else:
            offsets += [(5.4, 4.2, 35, 0.95), (5.4, -4.2, -35, 0.95)]
        for dx, dy, yw, sc in offsets:
            _add_cowl_vent(bm, Vector((fx + dx, dy, zf_roof)), yaw_deg=yw, scale=sc, white_mat=W, red_mat=VRED)

    # --------------------------------------------------------------------------
    # 5. DECK LAMP POSTS, TWIN BOLLARDS & RED/WHITE LIFEBUOYS
    # --------------------------------------------------------------------------
    # Deck Lamp Posts on Poop Deck & Boat Deck
    for lx, ly, l_base in (
        (-127.0, 4.5, S.B_DECK_Z), (-127.0, -4.5, S.B_DECK_Z),
        (-114.0, 6.4, S.B_DECK_Z), (-114.0, -6.4, S.B_DECK_Z),
        (-102.0, 5.5, S.B_DECK_Z), (-102.0, -5.5, S.B_DECK_Z),
        (-64.5, 6.2, S.BOAT_DECK_Z), (-64.5, -6.2, S.BOAT_DECK_Z),
    ):
        zl = l_base + S.sheer_z(lx)
        S.bm_add_cylinder_segment(bm, (lx, ly, zl), (lx, ly, zl + 2.15), 0.06, 0.04, segs=8, mat_idx=W)
        S.bm_add_cylinder_segment(bm, (lx, ly, zl + 2.15), (lx, ly, zl + 2.48), 0.14, 0.10, segs=10, mat_idx=LAMPG)

    # Twin Cast-Iron Mooring Bollards along Forecastle, Well Decks & Poop Deck
    for bx_loc, b_base in (
        (124.5, S.B_DECK_Z), (112.0, S.B_DECK_Z), (99.5, S.B_DECK_Z),
        (90.0, S.C_DECK_Z), (80.0, S.C_DECK_Z),
        (-82.0, S.C_DECK_Z), (-93.5, S.C_DECK_Z),
        (-104.5, S.B_DECK_Z), (-116.5, S.B_DECK_Z), (-126.5, S.B_DECK_Z),
    ):
        zb = b_base + S.sheer_z(bx_loc)
        hb = S.hull_half_beam(bx_loc, zb) - 0.72
        for side in (1, -1):
            S.bm_add_box(bm, (bx_loc, side * hb, zb + 0.08), (1.05, 0.42, 0.16), mat_idx=IRON)
            S.bm_add_cylinder_segment(bm, (bx_loc - 0.28, side * hb, zb + 0.16), (bx_loc - 0.28, side * hb, zb + 0.56), 0.14, 0.15, segs=10, mat_idx=IRON)
            S.bm_add_cylinder_segment(bm, (bx_loc + 0.28, side * hb, zb + 0.16), (bx_loc + 0.28, side * hb, zb + 0.56), 0.14, 0.15, segs=10, mat_idx=IRON)

    # Red/White Circular Lifebuoys mounted on railings
    lifebuoy_spots = [
        (69.1, 14.9, S.BOAT_DECK_Z + 0.7, 0.0), (69.1, -14.9, S.BOAT_DECK_Z + 0.7, 0.0),
        (63.0, 12.2, S.BOAT_DECK_Z + 0.6, 90.0), (63.0, -12.2, S.BOAT_DECK_Z + 0.6, 90.0),
        (8.0, 13.7, S.BOAT_DECK_Z + 0.6, 90.0), (8.0, -13.7, S.BOAT_DECK_Z + 0.6, 90.0),
        (-8.0, 13.7, S.BOAT_DECK_Z + 0.6, 90.0), (-8.0, -13.7, S.BOAT_DECK_Z + 0.6, 90.0),
        (-74.0, 11.4, S.B_DECK_Z + 0.6, 90.0), (-74.0, -11.4, S.B_DECK_Z + 0.6, 90.0),
        (-125.0, 5.2, S.B_DECK_Z + 0.8, 90.0), (-125.0, -5.2, S.B_DECK_Z + 0.8, 90.0),
    ]
    for rx, ry, rz_b, ryaw in lifebuoy_spots:
        z_r = rz_b + S.sheer_z(rx)
        rot_r = Euler((0, 0, math.radians(ryaw))).to_matrix()
        n_lb = 12
        r_maj = 0.36
        for k in range(n_lb):
            a0 = 2.0 * math.pi * k / n_lb
            a1 = 2.0 * math.pi * (k + 1) / n_lb
            p0 = Vector((rx, ry, z_r)) + rot_r @ Vector((0.0, math.cos(a0) * r_maj, math.sin(a0) * r_maj))
            p1 = Vector((rx, ry, z_r)) + rot_r @ Vector((0.0, math.cos(a1) * r_maj, math.sin(a1) * r_maj))
            m_lb = W if (k % 3 == 0) else LRED
            S.bm_add_cylinder_segment(bm, p0, p1, 0.085, 0.085, segs=6, mat_idx=m_lb)

    S.finalize_bmesh_to_object(
        bm, "Deck_Railings_Stairs_and_Furniture", col_fur, materials=mat_list,
        smooth_all=True, edge_split_deg=42.0, uv_mode="BOX", uv_scale=0.35
    )


def build(col_eq, col_fur, mats):
    """Build Step 6 Deck Cranes, Ground Tackle, Railings, Stairs, Benches & Vents."""
    _build_cranes_and_equipment(col_eq, mats)
    _build_railings_stairs_furniture(col_fur, mats)
