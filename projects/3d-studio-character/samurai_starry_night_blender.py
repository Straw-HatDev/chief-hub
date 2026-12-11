"""
Blender Scene Setup Script — Humanized Samurai in Starry Night (Low Camera Angle)
---------------------------------------------------------------------------------
Works directly from Blender's Scripting tab (Open -> Run Script / Alt+P)
or from the command line:  blender --python samurai_starry_night_blender.py

Compatible with Blender 3.x, 4.x, and 5.x.
"""

import os
import math
import bpy
from mathutils import Vector

DEFAULT_PROJECT_DIR = r"c:\Users\User\OneDrive\Documents\3D-STUDIO charachter development"


def find_project_dir():
    candidates = []

    # 1. Exact workspace folder where samurai_starry_night.glb was generated
    candidates.append(DEFAULT_PROJECT_DIR)

    # 2. Real filepath of this text datablock inside Blender's Text Editor
    try:
        for txt in bpy.data.texts:
            if txt.filepath and "samurai_starry_night" in txt.name.lower():
                candidates.append(os.path.dirname(bpy.path.abspath(txt.filepath)))
    except Exception:
        pass

    # 3. __file__ directory (when launched via blender --python)
    try:
        if "__file__" in globals():
            candidates.append(os.path.dirname(os.path.abspath(__file__)))
    except Exception:
        pass

    # 4. Current .blend file directory (if saved)
    try:
        if bpy.data.filepath:
            candidates.append(os.path.dirname(bpy.data.filepath))
    except Exception:
        pass

    for folder in candidates:
        if folder and os.path.isfile(os.path.join(folder, "samurai_starry_night.glb")):
            return folder

    raise FileNotFoundError(
        "Could not find samurai_starry_night.glb in any checked folder:\n  - "
        + "\n  - ".join(c for c in candidates if c)
    )


def clear_existing_objects():
    # Cleanly remove default Cube / Light / Camera without destroying Blender's UI layout
    for obj in list(bpy.data.objects):
        bpy.data.objects.remove(obj, do_unlink=True)
    for mesh in list(bpy.data.meshes):
        if mesh.users == 0:
            bpy.data.meshes.remove(mesh)
    for cam in list(bpy.data.cameras):
        if cam.users == 0:
            bpy.data.cameras.remove(cam)
    for light in list(bpy.data.lights):
        if light.users == 0:
            bpy.data.lights.remove(light)


def setup_world_starry_night(scene):
    world = scene.world
    if world is None:
        world = bpy.data.worlds.new("Starry_Night_World")
        scene.world = world
    world.use_nodes = True
    nt = world.node_tree
    nt.nodes.clear()

    out = nt.nodes.new("ShaderNodeOutputWorld")
    bg = nt.nodes.new("ShaderNodeBackground")
    bg.inputs["Color"].default_value = (0.004, 0.008, 0.025, 1.0)
    bg.inputs["Strength"].default_value = 0.80
    nt.links.new(bg.outputs["Background"], out.inputs["Surface"])


def add_moonlit_lights(scene):
    # Cool moonlit key light (front-right high)
    key_data = bpy.data.lights.new("Moonlight_Key", type="AREA")
    key_data.energy = 450.0
    key_data.color = (0.86, 0.94, 1.0)
    key_data.size = 3.2
    key_obj = bpy.data.objects.new("Moonlight_Key", key_data)
    scene.collection.objects.link(key_obj)
    key_obj.location = (4.2, -5.2, 6.2)
    key_obj.rotation_euler = (math.radians(52), 0.0, math.radians(38))

    # Violet-indigo cosmic rim light (rear-left carving out armor & kabuto silhouette)
    rim_data = bpy.data.lights.new("Starlight_Rim", type="AREA")
    rim_data.energy = 620.0
    rim_data.color = (0.65, 0.56, 1.0)
    rim_data.size = 2.8
    rim_obj = bpy.data.objects.new("Starlight_Rim", rim_data)
    scene.collection.objects.link(rim_obj)
    rim_obj.location = (-4.5, 4.4, 4.5)
    rim_obj.rotation_euler = (math.radians(-62), 0.0, math.radians(-135))

    # Subtle cool bounce fill from glossy cosmic floor
    fill_data = bpy.data.lights.new("Cosmic_Fill", type="POINT")
    fill_data.energy = 110.0
    fill_data.color = (0.48, 0.68, 1.0)
    fill_data.shadow_soft_size = 1.6
    fill_obj = bpy.data.objects.new("Cosmic_Fill", fill_data)
    scene.collection.objects.link(fill_obj)
    fill_obj.location = (-2.4, -3.5, 1.4)


def configure_low_angle_camera(scene):
    cam_obj = None
    for obj in bpy.data.objects:
        if obj.type == "CAMERA" and "lowangle" in obj.name.lower():
            cam_obj = obj
            break
    if cam_obj is None:
        for obj in bpy.data.objects:
            if obj.type == "CAMERA":
                cam_obj = obj
                break
    if cam_obj is None:
        cam_data = bpy.data.cameras.new("LowAngle_HeroCamera")
        cam_data.lens = 35.0
        cam_obj = bpy.data.objects.new("LowAngle_HeroCamera", cam_data)
        scene.collection.objects.link(cam_obj)
        # Blender Z-up coordinates matching Three.js (1.55, 0.74, 4.95) -> lookAt (0, 1.92, 0)
        cam_obj.location = (1.55, -4.95, 0.74)
        rot_quat = Vector((-1.55, 4.95, 1.92 - 0.74)).to_track_quat("-Z", "Y")
        cam_obj.rotation_euler = rot_quat.to_euler()

    cam_obj.data.clip_start = 0.05
    cam_obj.data.clip_end = 250.0
    scene.camera = cam_obj


def configure_render_and_viewport(scene):
    scene.render.resolution_x = 1920
    scene.render.resolution_y = 1080
    scene.render.resolution_percentage = 100

    try:
        valid_transforms = [
            i.identifier
            for i in scene.view_settings.bl_rna.properties["view_transform"].enum_items
        ]
        if "AgX" in valid_transforms:
            scene.view_settings.view_transform = "AgX"
        elif "Filmic" in valid_transforms:
            scene.view_settings.view_transform = "Filmic"
        scene.view_settings.exposure = 0.2
    except Exception:
        pass

    # Optional soft glow on emissive stars & ringed planet (safe across Blender 3.x / 4.x / 5.x)
    try:
        scene.use_nodes = True
        nt = scene.node_tree
        if nt is not None:
            rl = next((n for n in nt.nodes if n.type == "R_LAYERS"), None)
            comp = next((n for n in nt.nodes if n.type == "COMPOSITE"), None)
            if rl and comp:
                glare = next((n for n in nt.nodes if n.type == "GLARE"), None)
                if glare is None:
                    glare = nt.nodes.new("CompositorNodeGlare")
                glare.glare_type = "FOG_GLOW"
                glare.quality = "HIGH"
                glare.threshold = 1.2
                glare.size = 7
                nt.links.new(rl.outputs["Image"], glare.inputs["Image"])
                nt.links.new(glare.outputs["Image"], comp.inputs["Image"])
    except Exception:
        pass

    # Switch any open 3D Viewport immediately to the Low-Angle Camera & Rendered preview
    try:
        for window in bpy.context.window_manager.windows:
            for area in window.screen.areas:
                if area.type == "VIEW_3D":
                    space = area.spaces.active
                    if space and space.region_3d:
                        space.region_3d.view_perspective = "CAMERA"
                    if space and space.shading:
                        space.shading.type = "RENDERED"
    except Exception:
        pass


def main():
    project_dir = find_project_dir()
    glb_path = os.path.join(project_dir, "samurai_starry_night.glb")
    blend_out = os.path.join(project_dir, "samurai_starry_night.blend")

    clear_existing_objects()
    scene = bpy.context.scene

    bpy.ops.import_scene.gltf(filepath=glb_path)

    # Smooth-shade organic & curved armor meshes cleanly
    for obj in bpy.data.objects:
        if obj.type == "MESH" and obj.data and len(obj.data.polygons) > 24:
            try:
                obj.data.polygons.foreach_set(
                    "use_smooth", [True] * len(obj.data.polygons)
                )
            except Exception:
                for poly in obj.data.polygons:
                    poly.use_smooth = True

    setup_world_starry_night(scene)
    add_moonlit_lights(scene)
    configure_low_angle_camera(scene)
    configure_render_and_viewport(scene)

    bpy.ops.wm.save_as_mainfile(filepath=blend_out)
    print(f"[OK] Imported {glb_path} and saved Blender scene to: {blend_out}")


if __name__ == "__main__":
    main()
