"""Single source of truth for RMS Titanic 1:1 metric dimensions, hull lines,
sheer curves, deck heights, longitudinal stations, and bmesh/UV helpers.

Coordinate system (1 Blender Unit = 1.0 Meter):
  +X : Forward (Bow stem at +134.53 m, Stern counter at -134.53 m; LOA = 269.06 m)
  +Y : Port (+14.095 m), -Y : Starboard (-14.095 m); Beam = 28.19 m
  +Z : Up (Design Waterline = 0.0 m, Keel = -10.54 m, Red/Black paint split = +0.20 m)
"""

import math
import bpy
import bmesh
from mathutils import Vector, Matrix


# ==============================================================================
# 1. HISTORICAL PRINCIPAL DIMENSIONS (METERS)
# ==============================================================================
LOA = 269.06
HALF_LOA = LOA * 0.5          # 134.53 m
BEAM = 28.19
HALF_BEAM = BEAM * 0.5        # 14.095 m
KEEL_Z = -10.54               # 34 ft 7 in draft
WATERLINE_Z = 0.0
PAINT_SPLIT_Z = 0.20          # Strictly horizontal red/black boot-top line

# Deck base heights at midships (add sheer_z(x) for deck centerline Z)
G_DECK_Z = -2.90
F_DECK_Z = -0.45
E_DECK_Z = 2.15
D_DECK_Z = 5.05
C_DECK_Z = 7.95               # Shelter deck / Well deck floor
B_DECK_Z = 10.70              # Bridge deck / Forecastle / Poop deck floor
A_DECK_Z = 13.45              # Promenade deck floor
BOAT_DECK_Z = 16.20           # Boat deck floor

DECK_HEIGHT = 2.75            # Standard deck-to-deck height (9 ft)
WELL_BULWARK_H = 1.35         # C-deck well bulwark above C_DECK_Z
FORECASTLE_BULWARK_H = 1.25   # Forecastle bulwark above B_DECK_Z
POOP_BULWARK_H = 0.35         # Solid white coaming above B_DECK_Z (+ railing above)

# Key Longitudinal Stations (X in meters, +Fwd / -Aft)
BOW_X = HALF_LOA              # +134.53
FORECASTLE_AFT_X = 95.00
FWD_WELL_AFT_X = 75.50
SUPER_FWD_X = 75.50           # B-deck forward face
SUPER_AFT_X = -78.50          # B-deck aft terrace extremity
AFT_WELL_AFT_X = -98.00
POOP_FWD_X = -98.00
STERN_X = -HALF_LOA           # -134.53

# A-Deck and Boat Deck Stations
A_DECK_FWD_X = 71.00
A_DECK_AFT_X = -70.50
A_DECK_ENCLOSED_AFT_X = 6.00  # Titanic's forward 50% enclosed A-deck ends near here

BOAT_DECK_FWD_X = 69.50
BOAT_DECK_AFT_X = -65.50

# Funnels (4 elliptical raked funnels, Boat Deck base X centers)
FUNNEL_X = [47.50, 16.00, -15.50, -47.00]
FUNNEL_RAKE_DEG = 9.5
FUNNEL_SEMI_A = 3.73          # Fore-aft radius (7.46 m major diameter)
FUNNEL_SEMI_B = 2.90          # Port-stbd radius (5.80 m minor diameter)
FUNNEL_TOP_Z = 35.40          # Height above waterline

# Masts
FOREMAST_X = 96.50
FOREMAST_TOP_Z = 52.00
MAINMAST_X = -82.50
MAINMAST_TOP_Z = 49.50
MAST_RAKE_DEG = 9.5

# Gold sheer stripe height
GOLD_STRIPE_H = 0.22


# ==============================================================================
# 2. SHEER CURVE, DECK HEIGHTS, & HULL SURFACE FORMULATION
# ==============================================================================
def sheer_z(x: float) -> float:
    """Classic Olympic-class sheer curve: lowest at X = -15.0 m (0.0 m),
    rising +3.40 m at bow stem and +1.95 m at stern counter.
    """
    x0 = -15.0
    if x >= x0:
        t = min(max((x - x0) / (BOW_X - x0), 0.0), 1.0)
        return 3.40 * (t ** 2.15)
    t = min(max((x0 - x) / (x0 - STERN_X), 0.0), 1.0)
    return 1.95 * (t ** 2.15)


def camber_z(y: float, half_b: float = HALF_BEAM) -> float:
    """Subtle parabolic deck camber (-0.10 m at extreme beam)."""
    if half_b <= 0.1:
        return 0.0
    r = min(abs(y) / half_b, 1.0)
    return -0.10 * (r * r)


def deck_z(base_z: float, x: float, y: float = 0.0, with_camber: bool = True) -> float:
    """Exact deck Z height at (x, y) including sheer and optional camber."""
    z = base_z + sheer_z(x)
    if with_camber:
        z += camber_z(y, max(hull_half_beam(x, z), 2.0))
    return z


def _smoothstep(edge0: float, edge1: float, x: float) -> float:
    if edge1 <= edge0:
        return 1.0 if x >= edge1 else 0.0
    t = min(max((x - edge0) / (edge1 - edge0), 0.0), 1.0)
    return t * t * (3.0 - 2.0 * t)


def bow_stem_x(z: float) -> float:
    """Forward-most hull centerline X at nominal Z (sharp raked stem + rounded forefoot)."""
    if z >= -3.5:
        # Very slight forward rake (stem leans slightly forward toward top)
        t = min(max((z + 3.5) / 18.0, 0.0), 1.0)
        return 133.10 + 1.43 * t
    # Rounded bow forefoot down to keel at +124.5
    t = min(max((z - KEEL_Z) / (-3.5 - KEEL_Z), 0.0), 1.0)
    return 124.50 + 8.60 * math.sqrt(max(t, 0.0))


def stern_profile_x(z: float) -> float:
    """Aft-most hull centerline X at nominal Z:
    narrow underwater skeg ending forward of rudder post, sweeping aft into
    classic overhanging elliptical counter stern above Z = -0.4 m.
    """
    if z <= -0.4:
        # Underwater hull tapers to sternpost/propeller skeg around -118.2..-123.5
        t = min(max((z - KEEL_Z) / (-0.4 - KEEL_Z), 0.0), 1.0)
        return -118.20 - 5.30 * (t ** 0.72)
    # Graceful overhanging counter sweep from -123.5 at Z=-0.4 to -134.53 at Z=+13.0
    t = min(max((z + 0.4) / 13.40, 0.0), 1.15)
    if t <= 1.0:
        return -123.50 - 11.03 * (t ** 0.85)
    return -134.53 - 0.05 * (t - 1.0)


def hull_half_beam(x: float, z: float) -> float:
    """Analytical Olympic-class hull lines returning exact half-beam Y (>= 0) at (x, z).

    Features:
      - Parallel midbody [-40, +40] with flat keel floor and smooth rounded turn of bilge
      - Hollowed lower clipper bow entry below waterline flaring into fuller upper bow
      - Wineglass/elliptical counter stern above Z = -0.4 m, slim deadwood skeg below
    """
    z_clamped = max(KEEL_Z, min(z, 17.5))
    bx = bow_stem_x(z_clamped)
    sx = stern_profile_x(z_clamped)

    if x >= bx or x <= sx:
        return 0.0

    # Vertical fullness factor (0 at keel, 1 above turn of bilge)
    h_above_keel = max(0.0, z_clamped - KEEL_Z)
    # Turn of bilge radius ~2.7 m at midships, taller/V-shaped near ends
    bilge_h = 2.75
    if h_above_keel < bilge_h:
        v_t = h_above_keel / bilge_h
        # Smooth circular/elliptical bilge arc with flat keel bottom width (~0.45 m)
        bilge_profile = 0.03 + 0.97 * math.sqrt(max(0.0, 1.0 - (1.0 - v_t) ** 2))
    else:
        bilge_profile = 1.0

    # Slight tumblehome/flare above waterline
    z_norm = min(max((z_clamped - WATERLINE_Z) / 13.0, -1.0), 1.2)
    if z_norm > 0.0:
        # Subtle outward flare forward, slight 1% tumblehome midships at top
        mid_flare = 1.0 - 0.008 * max(0.0, z_norm - 0.4)
    else:
        mid_flare = 1.0

    # Longitudinal envelope factor
    if x > 42.0:
        # Forward body: [42.0 .. bx]
        u = min(max((bx - x) / max(bx - 42.0, 0.5), 0.0), 1.0)
        # Waterline height factor for hollow-waterline vs fuller upper-bow flare
        z_flare = min(max((z_clamped + 4.0) / 16.0, 0.0), 1.0)
        # At deck (z_flare~1): fuller parabolic entry (p~0.68); underwater (z_flare~0): hollow entry (p~1.15)
        p_bow = 1.12 - 0.44 * (z_flare ** 0.85)
        # Blend smoothly at shoulder (u -> 1)
        lon_factor = (math.sin(u * math.pi * 0.5)) ** p_bow
        # Extra bow upper flare near stem
        flare_boost = 1.0 + 0.10 * z_flare * ((1.0 - u) ** 1.5)
        y = HALF_BEAM * lon_factor * bilge_profile * flare_boost * mid_flare
        # Ensure sharp stem closure near bx
        stem_taper = _smoothstep(0.0, 0.06, u)
        return max(0.0, y * (0.45 + 0.55 * stem_taper))

    if x < -42.0:
        # Aft body: [sx .. -42.0] with smooth C1 blend across counter knuckle z in [-2.4 .. +1.6]
        u = min(max((x - sx) / max(-42.0 - sx, 0.5), 0.0), 1.0)
        z_under = min(max((z_clamped - KEEL_Z) / (-0.4 - KEEL_Z), 0.0), 1.0)
        p_aft = 1.38 - 0.56 * z_under
        run_pinch = 1.0 - 0.35 * (1.0 - z_under) * ((1.0 - u) ** 1.4)
        y_under = HALF_BEAM * ((math.sin(u * math.pi * 0.5)) ** p_aft) * bilge_profile * run_pinch

        z_stern = min(max((z_clamped + 0.4) / 13.4, 0.0), 1.0)
        counter_exp = 0.82 - 0.34 * z_stern  # 0.82 at waterline -> 0.48 (broad ellipse) at Poop Deck
        y_over = HALF_BEAM * ((math.sin(u * math.pi * 0.5)) ** counter_exp) * bilge_profile

        w_over = _smoothstep(-2.4, 1.6, z_clamped)
        return max(0.0, y_under * (1.0 - w_over) + y_over * w_over)

    # Parallel midbody [-42.0 .. +42.0]
    return max(0.0, HALF_BEAM * bilge_profile * mid_flare)


def hull_surface_point_and_normal(x: float, z: float, side: int):
    """Return (Vector(x, y, z), outward Vector normal) on hull skin.
    side = +1 for Port (+Y), -1 for Starboard (-Y).
    """
    hb = hull_half_beam(x, z)
    y = side * hb
    eps_x = 0.25
    eps_z = 0.15
    dh_dx = (hull_half_beam(x + eps_x, z) - hull_half_beam(x - eps_x, z)) / (2.0 * eps_x)
    dh_dz = (hull_half_beam(x, z + eps_z) - hull_half_beam(x, z - eps_z)) / (2.0 * eps_z)
    # Implicit surface f(x,y,z) = |y| - hb(x,z) = 0 -> grad f = (-dh_dx, side, -dh_dz)
    n = Vector((-dh_dx, float(side), -dh_dz))
    if n.length < 1e-6:
        n = Vector((0.0, float(side), 0.0))
    else:
        n.normalize()
    return Vector((x, y, z)), n


def hull_zone_top_z(x: float) -> float:
    """Top solid outer hull / bulwark Z height across the 5 exterior zones."""
    sz = sheer_z(x)
    if x >= FORECASTLE_AFT_X:
        return B_DECK_Z + sz + FORECASTLE_BULWARK_H
    if x > FWD_WELL_AFT_X:
        return C_DECK_Z + sz + WELL_BULWARK_H
    if x >= SUPER_AFT_X:
        return B_DECK_Z + sz
    if x > AFT_WELL_AFT_X:
        return C_DECK_Z + sz + WELL_BULWARK_H
    return B_DECK_Z + sz + POOP_BULWARK_H


def superstructure_half_beam(x: float, deck_base_z: float) -> float:
    """Outer half-beam of superstructure decks (B-Deck flush to hull, A-Deck & Boat Deck stepped)."""
    z_mid = deck_base_z + sheer_z(x)
    hb = hull_half_beam(x, z_mid)
    if abs(deck_base_z - B_DECK_Z) < 0.3:
        return hb
    if abs(deck_base_z - A_DECK_Z) < 0.3:
        return max(0.0, hb - 0.15)
    if abs(deck_base_z - BOAT_DECK_Z) < 0.3:
        # Boat deck overhangs slightly less or matches A-deck beam cleanly
        return max(0.0, hb - 0.10)
    return hb


# ==============================================================================
# 3. COLLECTION, MESH, BMESH & UV HELPERS
# ==============================================================================
def get_or_create_collection(name: str, parent=None):
    if name in bpy.data.collections:
        col = bpy.data.collections[name]
    else:
        col = bpy.data.collections.new(name)
        if parent is None:
            bpy.context.scene.collection.children.link(col)
        else:
            parent.children.link(col)
    return col


def link_object_to_collection(obj, col):
    for c in list(obj.users_collection):
        c.objects.unlink(obj)
    col.objects.link(obj)


def assign_materials(obj, materials):
    mesh = obj.data
    saved_idx = [p.material_index for p in mesh.polygons] if len(mesh.materials) > 0 else None
    if len(mesh.materials) > 0:
        mesh.materials.clear()
    for m in materials:
        mesh.materials.append(m)
    if saved_idx is not None and len(materials) > 0:
        max_idx = len(materials) - 1
        mesh.polygons.foreach_set("material_index", [min(i, max_idx) for i in saved_idx])


def finalize_bmesh_to_object(bm, name: str, collection, materials=None,
                             smooth_all: bool = False, edge_split_deg: float = None,
                             uv_mode: str = "BOX", uv_scale: float = 0.25):
    """Convert bmesh into a clean Blender Mesh Object with UVs, normals, and materials."""
    bmesh.ops.recalc_face_normals(bm, faces=bm.faces)
    bm.faces.ensure_lookup_table()
    bm.edges.ensure_lookup_table()
    bm.verts.ensure_lookup_table()

    if smooth_all:
        for f in bm.faces:
            f.smooth = True

    if uv_mode is not None:
        uv_layer = bm.loops.layers.uv.verify()
        for f in bm.faces:
            n = f.normal
            ax, ay, az = abs(n.x), abs(n.y), abs(n.z)
            for loop in f.loops:
                co = loop.vert.co
                if uv_mode == "DECK":
                    loop[uv_layer].uv = (co.x * uv_scale, co.y * uv_scale)
                elif uv_mode == "SIDE":
                    loop[uv_layer].uv = (co.x * uv_scale, co.z * uv_scale)
                else:
                    # Box projection aligned with real-world meters
                    if az >= ax and az >= ay:
                        loop[uv_layer].uv = (co.x * uv_scale, co.y * uv_scale)
                    elif ay >= ax:
                        loop[uv_layer].uv = (co.x * uv_scale, co.z * uv_scale)
                    else:
                        loop[uv_layer].uv = (co.y * uv_scale, co.z * uv_scale)

    mesh = bpy.data.meshes.new(name)
    bm.to_mesh(mesh)
    bm.free()

    obj = bpy.data.objects.new(name, mesh)
    collection.objects.link(obj)
    if materials:
        assign_materials(obj, materials)

    if edge_split_deg is not None:
        mod = obj.modifiers.new("EdgeSplit", 'EDGE_SPLIT')
        mod.use_edge_angle = True
        mod.split_angle = math.radians(edge_split_deg)
        mod.use_edge_sharp = True

    return obj


def bm_add_box(bm, center, size, mat_idx: int = 0, rot_euler=None, smooth: bool = False):
    """Add an oriented rectangular prism centered at `center` with dimensions `size`."""
    sx, sy, sz = size[0] * 0.5, size[1] * 0.5, size[2] * 0.5
    mat = Matrix.Translation(Vector(center))
    if rot_euler is not None:
        mat = mat @ rot_euler.to_matrix().to_4x4()
    local_verts = [
        Vector((-sx, -sy, -sz)), Vector((sx, -sy, -sz)),
        Vector((sx, sy, -sz)), Vector((-sx, sy, -sz)),
        Vector((-sx, -sy, sz)), Vector((sx, -sy, sz)),
        Vector((sx, sy, sz)), Vector((-sx, sy, sz)),
    ]
    verts = [bm.verts.new(mat @ v) for v in local_verts]
    face_indices = [
        (0, 3, 2, 1), (4, 5, 6, 7),
        (0, 1, 5, 4), (1, 2, 6, 5),
        (2, 3, 7, 6), (3, 0, 4, 7),
    ]
    faces = []
    for fi in face_indices:
        f = bm.faces.new([verts[i] for i in fi])
        f.material_index = mat_idx
        f.smooth = smooth
        faces.append(f)
    return faces


def bm_add_prism_x(bm, x0: float, x1: float, y_center: float, half_w0: float, half_w1: float,
                   z_bot0: float, z_bot1: float, z_top0: float, z_top1: float,
                   mat_idx: int = 0, cap_ends: bool = True):
    """Add a tapered deck/wall prism spanning [x0, x1] in X."""
    v0 = bm.verts.new((x0, y_center - half_w0, z_bot0))
    v1 = bm.verts.new((x0, y_center + half_w0, z_bot0))
    v2 = bm.verts.new((x0, y_center + half_w0, z_top0))
    v3 = bm.verts.new((x0, y_center - half_w0, z_top0))

    v4 = bm.verts.new((x1, y_center - half_w1, z_bot1))
    v5 = bm.verts.new((x1, y_center + half_w1, z_bot1))
    v6 = bm.verts.new((x1, y_center + half_w1, z_top1))
    v7 = bm.verts.new((x1, y_center - half_w1, z_top1))

    quads = [
        (v0, v1, v5, v4),  # bottom
        (v3, v7, v6, v2),  # top
        (v0, v4, v7, v3),  # -Y side
        (v1, v2, v6, v5),  # +Y side
    ]
    if cap_ends:
        quads.append((v0, v3, v2, v1))
        quads.append((v4, v5, v6, v7))
    for q in quads:
        f = bm.faces.new(q)
        f.material_index = mat_idx
        f.smooth = False


def bm_add_cylinder_segment(bm, p0, p1, r0: float, r1: float = None, segs: int = 12,
                            mat_idx: int = 0, cap_ends: bool = True, smooth: bool = True):
    """Add a tapered cylinder/tube directly between 3D points p0 and p1."""
    if r1 is None:
        r1 = r0
    p0 = Vector(p0)
    p1 = Vector(p1)
    axis = p1 - p0
    length = axis.length
    if length < 1e-6:
        return
    z_dir = axis / length
    ref = Vector((0.0, 0.0, 1.0)) if abs(z_dir.z) < 0.9 else Vector((1.0, 0.0, 0.0))
    x_dir = ref.cross(z_dir).normalized()
    y_dir = z_dir.cross(x_dir).normalized()

    ring0 = []
    ring1 = []
    for i in range(segs):
        ang = 2.0 * math.pi * i / segs
        ca, sa = math.cos(ang), math.sin(ang)
        offset = x_dir * ca + y_dir * sa
        ring0.append(bm.verts.new(p0 + offset * r0))
        ring1.append(bm.verts.new(p1 + offset * r1))

    for i in range(segs):
        j = (i + 1) % segs
        f = bm.faces.new((ring0[i], ring0[j], ring1[j], ring1[i]))
        f.material_index = mat_idx
        f.smooth = smooth

    if cap_ends and segs >= 3:
        if r0 > 1e-5:
            f0 = bm.faces.new(list(reversed(ring0)))
            f0.material_index = mat_idx
            f0.smooth = False
        if r1 > 1e-5:
            f1 = bm.faces.new(ring1)
            f1.material_index = mat_idx
            f1.smooth = False


def bm_add_ring_extrude(bm, pts_bottom, pts_top, mat_idx: int = 0, smooth: bool = False):
    """Connect two closed or open loops of equal length with quad strip."""
    n = len(pts_bottom)
    vb = [bm.verts.new(p) for p in pts_bottom]
    vt = [bm.verts.new(p) for p in pts_top]
    for i in range(n - 1):
        f = bm.faces.new((vb[i], vb[i + 1], vt[i + 1], vt[i]))
        f.material_index = mat_idx
        f.smooth = smooth


def bm_add_framed_window(bm, pos: Vector, normal: Vector, width: float, height: float,
                         frame_mat: int, glass_mat: int, frame_depth: float = 0.08,
                         frame_border: float = 0.055, sill_depth: float = 0.09,
                         mullions: int = 0):
    """Add a recessed 3D architectural window frame + dark glass pane oriented outward along `normal`."""
    n = normal.normalized()
    up = Vector((0.0, 0.0, 1.0))
    if abs(n.dot(up)) > 0.95:
        up = Vector((1.0, 0.0, 0.0))
    right = up.cross(n).normalized()
    up = n.cross(right).normalized()

    def wpt(rx, uz, nz):
        return pos + right * rx + up * uz + n * nz

    hw = width * 0.5
    hh = height * 0.5
    b = frame_border

    # Recessed glass pane behind outer wall face
    gv = [
        bm.verts.new(wpt(-hw + b * 0.5, -hh + b * 0.5, -0.025)),
        bm.verts.new(wpt(hw - b * 0.5, -hh + b * 0.5, -0.025)),
        bm.verts.new(wpt(hw - b * 0.5, hh - b * 0.5, -0.025)),
        bm.verts.new(wpt(-hw + b * 0.5, hh - b * 0.5, -0.025)),
    ]
    gf = bm.faces.new(gv)
    gf.material_index = glass_mat
    gf.smooth = False

    # Build 4 frame bars + optional vertical mullions
    rot_m = Matrix((right, up, n)).transposed().to_euler()
    # Top & Bottom frame
    bm_add_box(bm, wpt(0.0, hh - b * 0.5, frame_depth * 0.25), (width, b, frame_depth),
               mat_idx=frame_mat, rot_euler=rot_m)
    bm_add_box(bm, wpt(0.0, -hh + b * 0.5, sill_depth * 0.3), (width + 0.03, b * 1.15, sill_depth),
               mat_idx=frame_mat, rot_euler=rot_m)
    # Left & Right stiles
    bm_add_box(bm, wpt(-hw + b * 0.5, 0.0, frame_depth * 0.25), (b, height - b, frame_depth),
               mat_idx=frame_mat, rot_euler=rot_m)
    bm_add_box(bm, wpt(hw - b * 0.5, 0.0, frame_depth * 0.25), (b, height - b, frame_depth),
               mat_idx=frame_mat, rot_euler=rot_m)
    # Center mullions
    for m in range(1, mullions + 1):
        mx = -hw + width * (m / (mullions + 1))
        bm_add_box(bm, wpt(mx, 0.0, frame_depth * 0.15), (b * 0.65, height - b, frame_depth * 0.8),
                   mat_idx=frame_mat, rot_euler=rot_m)
