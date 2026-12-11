"""Master orchestrator for building, packing, saving, and rendering the
1:1 scale, historically accurate 1912 RMS Titanic exterior in Blender 5.3.

Usage:
  blender --background --python scripts/build_titanic.py
  blender --background --python scripts/build_titanic.py -- --views 1,4 --samples 24
  blender --background --python scripts/build_titanic.py -- --no-render
  blender --background --python scripts/build_titanic.py -- --render-only --views 4
"""

import os
import sys
import time
import math
import argparse
import bpy
from mathutils import Vector

SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
PROJECT_DIR = os.path.dirname(SCRIPT_DIR)
BLEND_PATH = os.path.join(PROJECT_DIR, "Titanic_Exterior.blend")
RENDER_DIR = os.path.join(PROJECT_DIR, "renders")

if SCRIPT_DIR not in sys.path:
    sys.path.insert(0, SCRIPT_DIR)

import titanic_spec as S
import titanic_textures as T
import build_hull
import build_superstructure
import build_funnels_masts
import build_lifeboats
import build_deck_details


def _setup_world_and_lighting(col_studio):
    """Configure maritime daylight sky and directional sunlight modeling."""
    scene = bpy.context.scene
    if scene.world is None:
        scene.world = bpy.data.worlds.new("Titanic_Maritime_World")
    world = scene.world
    if world.node_tree is None:
        world.use_nodes = True
    nt = world.node_tree
    nt.nodes.clear()

    out = nt.nodes.new("ShaderNodeOutputWorld")
    out.location = (620, 0)
    bg_sky = nt.nodes.new("ShaderNodeBackground")
    bg_sky.location = (140, 120)
    bg_sky.inputs["Strength"].default_value = 0.28

    sky = nt.nodes.new("ShaderNodeTexSky")
    sky.location = (-160, 120)
    sky.sky_type = "SINGLE_SCATTERING"
    sky.sun_disc = False
    sky.sun_elevation = math.radians(32.0)
    sky.sun_rotation = math.radians(220.0)
    sky.air_density = 1.15
    sky.aerosol_density = 0.35
    sky.ozone_density = 1.2
    sky.ground_albedo = 0.15
    nt.links.new(sky.outputs["Color"], bg_sky.inputs["Color"])

    # Clean deep maritime slate-blue for downward rays (Top Ortho backdrop & ocean bounce)
    bg_sea = nt.nodes.new("ShaderNodeBackground")
    bg_sea.location = (140, -120)
    bg_sea.inputs["Color"].default_value = (0.022, 0.052, 0.088, 1.0)
    bg_sea.inputs["Strength"].default_value = 0.85

    tc = nt.nodes.new("ShaderNodeTexCoord")
    tc.location = (-480, -180)
    sep = nt.nodes.new("ShaderNodeSeparateXYZ")
    sep.location = (-280, -180)
    nt.links.new(tc.outputs["Generated"], sep.inputs["Vector"])
    gt = nt.nodes.new("ShaderNodeMath")
    gt.location = (-80, -180)
    gt.operation = "GREATER_THAN"
    gt.inputs[1].default_value = 0.0
    nt.links.new(sep.outputs["Z"], gt.inputs[0])

    mix_sh = nt.nodes.new("ShaderNodeMixShader")
    mix_sh.location = (400, 0)
    nt.links.new(gt.outputs["Value"], mix_sh.inputs["Fac"])
    nt.links.new(bg_sea.outputs["Background"], mix_sh.inputs[1])
    nt.links.new(bg_sky.outputs["Background"], mix_sh.inputs[2])
    nt.links.new(mix_sh.outputs["Shader"], out.inputs["Surface"])

    # Primary warm daylight key sun angled from Bow-Starboard 3/4
    def _add_sun(name, loc, target, energy, color, angle_deg, cast_shadow=True):
        ld = bpy.data.lights.new(name=name, type='SUN')
        ld.energy = energy
        ld.color = color
        ld.angle = math.radians(angle_deg)
        ld.use_shadow = cast_shadow
        lo = bpy.data.objects.new(name, ld)
        col_studio.objects.link(lo)
        lo.location = loc
        direction = (Vector(target) - Vector(loc)).normalized()
        lo.rotation_euler = direction.to_track_quat('-Z', 'Y').to_euler()
        return lo

    _add_sun("Sun_Maritime_Key", (140.0, -150.0, 95.0), (0.0, 0.0, 12.0),
             energy=2.65, color=(1.0, 0.965, 0.91), angle_deg=1.1, cast_shadow=True)
    # Soft cool sky/ocean fill from Port-Stern & subtle underside fill so red hull/propellers read cleanly
    _add_sun("Sun_Sky_Fill_Port", (-110.0, 150.0, 80.0), (0.0, 0.0, 8.0),
             energy=0.52, color=(0.76, 0.86, 1.0), angle_deg=18.0, cast_shadow=False)
    _add_sun("Sun_Ocean_Bounce_Fill", (40.0, -80.0, -75.0), (0.0, 0.0, -5.0),
             energy=0.38, color=(0.74, 0.84, 0.96), angle_deg=35.0, cast_shadow=False)


def _add_tracked_camera(col_studio, name: str, location, target,
                        lens: float = 38.0, ortho_scale: float = None,
                        clip_end: float = 1500.0, top_down: bool = False):
    """Create a camera explicitly oriented toward `target` (safe across all Blender versions)."""
    cam_data = bpy.data.cameras.new(name)
    cam_data.clip_start = 0.2
    cam_data.clip_end = clip_end
    if ortho_scale is not None:
        cam_data.type = 'ORTHO'
        cam_data.ortho_scale = ortho_scale
    else:
        cam_data.type = 'PERSP'
        cam_data.lens = lens

    cam_obj = bpy.data.objects.new(name, cam_data)
    cam_obj.location = location
    col_studio.objects.link(cam_obj)

    if top_down:
        # Looking straight down -Z: +X (Bow) points right, +Y (Port) points up
        cam_obj.rotation_euler = (0.0, 0.0, 0.0)
    else:
        direction = (Vector(target) - Vector(location)).normalized()
        cam_obj.rotation_euler = direction.to_track_quat('-Z', 'Y').to_euler()
    return cam_obj


def _setup_cameras(col_studio):
    """Create 6 named cameras matching standard architectural & close-up inspection views."""
    cams = {}
    cams[1] = (
        _add_tracked_camera(col_studio, "Cam_01_Hero_Bow", (218.0, -182.0, 44.0), (2.0, 0.0, 12.0), lens=34.0),
        "01_hero_bow_3quarter.png",
    )
    cams[2] = (
        _add_tracked_camera(col_studio, "Cam_02_Side_Ortho", (0.0, -240.0, 18.0), (0.0, 0.0, 18.0), ortho_scale=285.0),
        "02_side_profile_ortho.png",
    )
    cams[3] = (
        _add_tracked_camera(col_studio, "Cam_03_Top_Ortho", (0.0, 0.0, 220.0), (0.0, 0.0, 16.0), ortho_scale=285.0, top_down=True),
        "03_top_plan_ortho.png",
    )
    cams[4] = (
        _add_tracked_camera(col_studio, "Cam_04_Bow_Closeup", (166.0, -34.0, 10.5), (105.0, -2.0, 11.8), lens=44.0),
        "04_bow_closeup.png",
    )
    cams[5] = (
        _add_tracked_camera(col_studio, "Cam_05_Stern_Poop_Closeup", (-152.0, -28.0, 31.0), (-96.0, 0.0, 11.5), lens=42.0),
        "05_stern_poop_closeup.png",
    )
    cams[6] = (
        _add_tracked_camera(col_studio, "Cam_06_BoatDeck_Closeup", (112.0, -54.0, 44.0), (36.0, -2.0, 18.0), lens=42.0),
        "06_boat_deck_closeup.png",
    )
    return cams


def build_scene():
    """Construct complete Titanic scene from scratch, pack textures, and save .blend."""
    t_start = time.time()
    bpy.ops.wm.read_factory_settings(use_empty=True)

    scene = bpy.context.scene
    scene.unit_settings.system = 'METRIC'
    scene.unit_settings.scale_length = 1.0

    # Create clean collection hierarchy
    c_hull = S.get_or_create_collection("01_Hull_and_Propulsion")
    c_super = S.get_or_create_collection("02_Superstructure")
    c_fm = S.get_or_create_collection("03_Funnels_and_Masts")
    c_boats = S.get_or_create_collection("04_Lifeboats_and_Davits")
    c_eq = S.get_or_create_collection("05_Cranes_and_Deck_Equipment")
    c_fur = S.get_or_create_collection("06_Railings_Stairs_and_Furniture")
    c_rig = S.get_or_create_collection("07_Rigging_and_Lettering")
    c_studio = S.get_or_create_collection("99_Studio_Lighting_and_Cameras")

    print("[1/7] Generating textures & 1912 White Star PBR materials...")
    mats = T.build_all_materials()

    print("[2/7] Building hull, portholes, anchors, propulsion & bow/stern lettering...")
    build_hull.build(c_hull, c_rig, mats)

    print("[3/7] Building multi-tier superstructure, B/A/Boat decks & domes...")
    build_superstructure.build(c_super, mats)

    print("[4/7] Building 4 elliptical funnels, masts, Crow's Nest & Marconi aerial...")
    build_funnels_masts.build(c_fm, c_rig, mats)

    print("[5/7] Building 20 lifeboats & 16 pairs of Welin quadrant davits...")
    build_lifeboats.build(c_boats, mats)

    print("[6/7] Building 9 cranes, ground tackle, railings, stairs, benches & vents...")
    build_deck_details.build(c_eq, c_fur, mats)

    print("[7/7] Configuring maritime daylight, 6 verification cameras, & packing...")
    _setup_world_and_lighting(c_studio)
    cams = _setup_cameras(c_studio)
    scene.camera = cams[1][0]

    # Configure color management and save defaults cleanly for EEVEE/Cycles compatibility
    try:
        scene.view_settings.view_transform = 'AgX'
    except Exception:
        pass
    scene.view_settings.exposure = -0.15

    scene.render.engine = 'BLENDER_EEVEE'
    if hasattr(scene, "cycles"):
        scene.cycles.device = 'CPU'
        scene.cycles.samples = 28
        scene.cycles.use_denoising = False

    bpy.ops.file.pack_all()
    unpacked = [i.name for i in bpy.data.images if i.packed_file is None and i.name not in ("Render Result", "Viewer Node")]
    if unpacked:
        raise RuntimeError(f"Unpacked images detected: {unpacked}")

    bpy.ops.wm.save_as_mainfile(filepath=BLEND_PATH)
    total_polys = sum(len(o.data.polygons) for o in bpy.data.objects if o.type == 'MESH')
    print(f"Saved {BLEND_PATH} in {time.time() - t_start:.2f}s | Meshes: {len([o for o in bpy.data.objects if o.type == 'MESH'])}, Polygons: {total_polys}")
    return cams


def render_views(view_ids, samples: int = 28, res_x: int = 1280, res_y: int = 720):
    """Render selected camera views using Cycles CPU."""
    os.makedirs(RENDER_DIR, exist_ok=True)
    scene = bpy.context.scene
    scene.render.engine = 'CYCLES'
    scene.cycles.device = 'CPU'
    scene.cycles.samples = samples
    scene.cycles.use_adaptive_sampling = True
    scene.cycles.adaptive_threshold = 0.03
    scene.cycles.max_bounces = 4
    scene.cycles.diffuse_bounces = 2
    scene.cycles.glossy_bounces = 2
    scene.cycles.transmission_bounces = 2
    scene.cycles.use_denoising = False

    scene.render.resolution_x = res_x
    scene.render.resolution_y = res_y
    scene.render.resolution_percentage = 100
    scene.render.image_settings.file_format = 'PNG'
    scene.render.film_transparent = False

    cam_map = {
        1: ("Cam_01_Hero_Bow", "01_hero_bow_3quarter.png"),
        2: ("Cam_02_Side_Ortho", "02_side_profile_ortho.png"),
        3: ("Cam_03_Top_Ortho", "03_top_plan_ortho.png"),
        4: ("Cam_04_Bow_Closeup", "04_bow_closeup.png"),
        5: ("Cam_05_Stern_Poop_Closeup", "05_stern_poop_closeup.png"),
        6: ("Cam_06_BoatDeck_Closeup", "06_boat_deck_closeup.png"),
    }

    for vid in view_ids:
        cam_name, out_file = cam_map[vid]
        cam_obj = bpy.data.objects.get(cam_name)
        if cam_obj is None:
            print(f"Warning: camera {cam_name} not found, skipping.")
            continue
        scene.camera = cam_obj
        out_path = os.path.join(RENDER_DIR, out_file)
        t0 = time.time()
        scene.render.filepath = out_path
        bpy.ops.render.render(write_still=True)
        print(f"Rendered view {vid} ({cam_name}) -> {out_path} in {time.time() - t0:.2f}s")


def main():
    argv = sys.argv[sys.argv.index("--") + 1:] if "--" in sys.argv else []
    parser = argparse.ArgumentParser()
    parser.add_argument("--render-only", action="store_true")
    parser.add_argument("--no-render", action="store_true")
    parser.add_argument("--views", type=str, default="1,2,3,4,5,6")
    parser.add_argument("--samples", type=int, default=24)
    parser.add_argument("--res", type=str, default="1280x720")
    args = parser.parse_args(argv)

    view_ids = [int(v.strip()) for v in args.views.split(",") if v.strip()]
    rw, rh = [int(d) for d in args.res.lower().split("x")]

    if args.render_only:
        bpy.ops.wm.open_mainfile(filepath=BLEND_PATH)
    else:
        build_scene()

    if not args.no_render:
        render_views(view_ids, samples=args.samples, res_x=rw, res_y=rh)


if __name__ == "__main__":
    main()
