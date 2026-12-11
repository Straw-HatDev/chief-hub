"""Procedural NumPy texture generator (packed into .blend) and historically
accurate 1912 White Star Line PBR materials for Blender 5.3 (Cycles & EEVEE).
"""

import numpy as np
import bpy


# ==============================================================================
# 1. BLENDER 5.3 SAFE SHADER GRAPH HELPERS
# ==============================================================================
def _ensure_material(name: str):
    if name in bpy.data.materials:
        mat = bpy.data.materials[name]
    else:
        mat = bpy.data.materials.new(name=name)
    if mat.node_tree is None:
        mat.use_nodes = True
    nt = mat.node_tree
    nt.nodes.clear()
    out = nt.nodes.new("ShaderNodeOutputMaterial")
    out.location = (600, 0)
    bsdf = nt.nodes.new("ShaderNodeBsdfPrincipled")
    bsdf.location = (260, 0)
    nt.links.new(bsdf.outputs["BSDF"], out.inputs["Surface"])
    return mat, nt, bsdf, out


def _mix_rgba(nt, blend_type: str = "MIX", factor: float = 0.5, loc=(0, 0)):
    """Blender 5.3 safe ShaderNodeMix (data_type='RGBA') returning (node, fac, A, B, Out)."""
    node = nt.nodes.new("ShaderNodeMix")
    node.data_type = "RGBA"
    node.blend_type = blend_type
    node.clamp_result = True
    node.location = loc
    fac_in = [s for s in node.inputs if s.enabled and s.name == "Factor"][0]
    a_in = [s for s in node.inputs if s.enabled and s.name == "A"][0]
    b_in = [s for s in node.inputs if s.enabled and s.name == "B"][0]
    res_out = [s for s in node.outputs if s.enabled and s.name == "Result"][0]
    fac_in.default_value = factor
    return node, fac_in, a_in, b_in, res_out


def _pack_numpy_image(name: str, rgb_or_gray: np.ndarray, colorspace: str = "sRGB"):
    """Create a Blender Image from a float32 HxW or HxWx3 NumPy array [0..1] and pack it."""
    if name in bpy.data.images:
        bpy.data.images.remove(bpy.data.images[name])

    h, w = rgb_or_gray.shape[:2]
    rgba = np.ones((h, w, 4), dtype=np.float32)
    if rgb_or_gray.ndim == 2:
        rgba[:, :, 0] = rgb_or_gray
        rgba[:, :, 1] = rgb_or_gray
        rgba[:, :, 2] = rgb_or_gray
    else:
        rgba[:, :, :3] = rgb_or_gray[:, :, :3]

    rgba = np.clip(rgba, 0.0, 1.0)
    img = bpy.data.images.new(name=name, width=w, height=h, alpha=False, float_buffer=False)
    img.colorspace_settings.name = colorspace
    img.pixels.foreach_set(rgba.ravel())
    img.pack()
    return img


def _add_tex_image_node(nt, img, uv_scale=(1.0, 1.0), loc=(-600, 0)):
    tc = nt.nodes.new("ShaderNodeTexCoord")
    tc.location = (loc[0] - 420, loc[1])
    mp = nt.nodes.new("ShaderNodeMapping")
    mp.location = (loc[0] - 220, loc[1])
    mp.inputs["Scale"].default_value = (uv_scale[0], uv_scale[1], 1.0)
    nt.links.new(tc.outputs["UV"], mp.inputs["Vector"])

    tex = nt.nodes.new("ShaderNodeTexImage")
    tex.location = loc
    tex.image = img
    nt.links.new(mp.outputs["Vector"], tex.inputs["Vector"])
    return tex, mp


# ==============================================================================
# 2. SEAMLESS NUMPY TEXTURE GENERATION (PACKED INTO .BLEND)
# ==============================================================================
def generate_and_pack_textures():
    """Generate high-res hull plating, teak deck planking, and canvas weave textures."""
    rng = np.random.default_rng(1912)
    textures = {}

    # --------------------------------------------------------------------------
    # A. HULL STEEL PLATING BUMP & VARIATION (2048 x 1024)
    #    1 UV tile = 12 m longitudinal x 6 m vertical -> ~6 horizontal strakes,
    #    plate length ~4 m (3 plates across tile) with staggered butt-joints & rivets
    # --------------------------------------------------------------------------
    w, h = 2048, 1024
    n_courses = 8
    n_plates_x = 3
    y_idx = np.linspace(0.0, n_courses, h, endpoint=False)[:, None]
    x_idx = np.linspace(0.0, n_plates_x, w, endpoint=False)[None, :]

    course_id = np.floor(y_idx).astype(np.int32)
    course_v = y_idx - course_id  # [0..1) inside strake

    # Staggered half-plate offset on alternating courses
    x_shifted = (x_idx + (course_id % 2) * 0.5) % n_plates_x
    plate_id_x = np.floor(x_shifted).astype(np.int32)
    plate_u = x_shifted - plate_id_x  # [0..1) inside plate

    # In-and-out Harland & Wolff clinker-style overlapped strakes
    in_out = (course_id % 2).astype(np.float32) * 0.22 + 0.42
    # Lap bevel at bottom and top of outer strake
    seam_v = np.minimum(course_v, 1.0 - course_v)
    seam_u = np.minimum(plate_u, 1.0 - plate_u)
    lap_groove = np.clip(seam_v * 35.0, 0.0, 1.0) * np.clip(seam_u * 45.0, 0.0, 1.0)

    # Subtle oil-canning pillowing per plate
    pillow = 0.06 * np.sin(plate_u * np.pi) * np.sin(course_v * np.pi)

    # Micro-rivets along horizontal strake laps and vertical butt-straps
    rivet_grid_x = np.sin(x_shifted * np.pi * 64.0) ** 8
    rivet_grid_y = np.sin(y_idx * np.pi * 16.0) ** 8
    horiz_rivet_band = ((course_v > 0.03) & (course_v < 0.09)) | ((course_v > 0.91) & (course_v < 0.97))
    vert_rivet_band = ((plate_u > 0.025) & (plate_u < 0.065)) | ((plate_u > 0.935) & (plate_u < 0.975))
    rivets = np.where(horiz_rivet_band, rivet_grid_x * 0.22, 0.0) + np.where(vert_rivet_band, rivet_grid_y * 0.18, 0.0)

    # Per-plate roughness/tone seed
    plate_rand = rng.uniform(-1.0, 1.0, size=(n_courses, n_plates_x)).astype(np.float32)
    per_plate = plate_rand[course_id, plate_id_x]

    # Fine rolled steel micro-grain
    fine_noise = rng.normal(0.0, 0.025, size=(h, w)).astype(np.float32)

    hull_bump = in_out * (0.70 + 0.30 * lap_groove) + pillow + rivets + fine_noise + per_plate * 0.04
    hull_bump = np.clip(hull_bump, 0.0, 1.0)
    hull_var = np.clip(0.5 + per_plate * 0.22 + (1.0 - lap_groove) * 0.12 + fine_noise * 1.4, 0.0, 1.0)

    textures["hull_bump"] = _pack_numpy_image("Tex_Hull_Plating_Bump", hull_bump, colorspace="Non-Color")
    textures["hull_var"] = _pack_numpy_image("Tex_Hull_Plating_Var", hull_var, colorspace="Non-Color")

    # --------------------------------------------------------------------------
    # B. WEATHERED TEAK DECK PLANKING (2048 x 2048)
    #    1 UV tile = 4 m x 4 m -> 32 planks (~12.5 cm wide) with dark pitch caulking
    # --------------------------------------------------------------------------
    dw, dh = 2048, 2048
    n_planks_y = 32
    n_planks_x = 4
    py = np.linspace(0.0, n_planks_y, dh, endpoint=False)[:, None]
    px = np.linspace(0.0, n_planks_x, dw, endpoint=False)[None, :]

    plank_row = np.floor(py).astype(np.int32)
    plank_v = py - plank_row

    # 4-step staggered butt joints
    stagger = ((plank_row * 3) % 4) * 0.25 + ((plank_row * 7) % 5) * 0.07
    px_s = (px + stagger) % n_planks_x
    plank_col = np.floor(px_s).astype(np.int32)
    plank_u = px_s - plank_col

    # Caulking pitch lines (~7% of plank width horizontally, narrow vertical butt seams)
    caulk_v = np.clip((np.minimum(plank_v, 1.0 - plank_v) - 0.045) * 35.0, 0.0, 1.0)
    caulk_u = np.clip((np.minimum(plank_u, 1.0 - plank_u) - 0.008) * 180.0, 0.0, 1.0)
    wood_mask = caulk_v * caulk_u

    # Per-plank tint and brightness
    plank_tone = rng.uniform(-0.10, 0.10, size=(n_planks_y, n_planks_x)).astype(np.float32)
    plank_warm = rng.uniform(-0.04, 0.04, size=(n_planks_y, n_planks_x)).astype(np.float32)
    p_tone = plank_tone[plank_row, plank_col]
    p_warm = plank_warm[plank_row, plank_col]

    # Longitudinal wood grain fibers (smooth low-freq + high-freq streaks along X)
    freq1 = np.sin(py * 18.0 + px * 1.8 + p_tone * 20.0)
    freq2 = np.sin(py * 47.0 - px * 3.1 + p_warm * 35.0)
    fine_grain = rng.normal(0.0, 0.025, size=(dh, dw)).astype(np.float32)
    grain = 0.5 + 0.28 * freq1 + 0.16 * freq2 + fine_grain

    # Sun-bleached golden-tan marine teak/yellow-pine (#B39162 average) vs dark pitch (#1A1612)
    base_r = np.clip(0.50 + p_tone * 0.8 + p_warm * 0.6 + (grain - 0.5) * 0.14, 0.25, 0.80)
    base_g = np.clip(0.37 + p_tone * 0.65 + p_warm * 0.2 + (grain - 0.5) * 0.11, 0.18, 0.68)
    base_b = np.clip(0.21 + p_tone * 0.45 - p_warm * 0.2 + (grain - 0.5) * 0.08, 0.09, 0.46)

    pitch_r, pitch_g, pitch_b = 0.035, 0.028, 0.022
    deck_rgb = np.stack([
        pitch_r + (base_r - pitch_r) * wood_mask,
        pitch_g + (base_g - pitch_g) * wood_mask,
        pitch_b + (base_b - pitch_b) * wood_mask,
    ], axis=-1).astype(np.float32)

    deck_bump = np.clip(0.15 + wood_mask * (0.55 + 0.25 * grain + p_tone * 0.35), 0.0, 1.0).astype(np.float32)
    deck_rough = np.clip(0.88 - wood_mask * (0.28 - 0.10 * grain - p_tone * 0.25), 0.35, 0.95).astype(np.float32)

    textures["teak_albedo"] = _pack_numpy_image("Tex_Teak_Deck_Albedo", deck_rgb, colorspace="sRGB")
    textures["teak_bump"] = _pack_numpy_image("Tex_Teak_Deck_Bump", deck_bump, colorspace="Non-Color")
    textures["teak_rough"] = _pack_numpy_image("Tex_Teak_Deck_Rough", deck_rough, colorspace="Non-Color")

    # --------------------------------------------------------------------------
    # C. WOVEN MARINE CANVAS BUMP (512 x 512)
    # --------------------------------------------------------------------------
    cw = 512
    u = np.linspace(0.0, 96.0 * np.pi, cw, endpoint=False)[None, :]
    v = np.linspace(0.0, 96.0 * np.pi, cw, endpoint=False)[:, None]
    weave = 0.5 + 0.25 * np.sin(u) + 0.25 * np.sin(v) + rng.normal(0.0, 0.05, size=(cw, cw)).astype(np.float32)
    textures["canvas_bump"] = _pack_numpy_image("Tex_Canvas_Bump", np.clip(weave, 0.0, 1.0), colorspace="Non-Color")

    return textures


# ==============================================================================
# 3. HISTORICALLY ACCURATE 1912 WHITE STAR LINE MATERIAL SUITE
# ==============================================================================
def build_all_materials():
    """Create and return a dictionary of all Titanic exterior PBR materials."""
    tex = generate_and_pack_textures()
    mats = {}

    # 1. Hull Black Enamel / Riveted Steel
    mat, nt, bsdf, _ = _ensure_material("Mat_Hull_Black_Steel")
    t_bump, _ = _add_tex_image_node(nt, tex["hull_bump"], uv_scale=(1.0, 1.0), loc=(-720, -240))
    t_var, _ = _add_tex_image_node(nt, tex["hull_var"], uv_scale=(1.0, 1.0), loc=(-720, 80))

    # Subtle grime / tonal micro-variation across plates
    mix_col, fac_in, a_in, b_in, out_col = _mix_rgba(nt, "MIX", 0.35, loc=(-240, 120))
    a_in.default_value = (0.008, 0.009, 0.011, 1.0)   # Deep marine charcoal black
    b_in.default_value = (0.015, 0.017, 0.020, 1.0)   # Subtle plate steel variation
    nt.links.new(t_var.outputs["Color"], fac_in)
    nt.links.new(out_col, bsdf.inputs["Base Color"])

    ramp_r = nt.nodes.new("ShaderNodeValToRGB")
    ramp_r.location = (-240, -60)
    ramp_r.color_ramp.elements[0].position = 0.2
    ramp_r.color_ramp.elements[0].color = (0.30, 0.30, 0.30, 1.0)
    ramp_r.color_ramp.elements[1].position = 0.85
    ramp_r.color_ramp.elements[1].color = (0.44, 0.44, 0.44, 1.0)
    nt.links.new(t_var.outputs["Color"], ramp_r.inputs["Fac"])
    nt.links.new(ramp_r.outputs["Color"], bsdf.inputs["Roughness"])

    bump = nt.nodes.new("ShaderNodeBump")
    bump.location = (-160, -260)
    bump.inputs["Strength"].default_value = 0.14
    bump.inputs["Distance"].default_value = 0.012
    nt.links.new(t_bump.outputs["Color"], bump.inputs["Height"])
    nt.links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])

    bsdf.inputs["Metallic"].default_value = 0.06
    bsdf.inputs["Specular IOR Level"].default_value = 0.35
    bsdf.inputs["Coat Weight"].default_value = 0.12
    bsdf.inputs["Coat Roughness"].default_value = 0.25
    mats["hull_black"] = mat

    # 2. Hull Red Antifouling (White Star oxide brick-red)
    mat, nt, bsdf, _ = _ensure_material("Mat_Hull_Red_Antifouling")
    t_bump, _ = _add_tex_image_node(nt, tex["hull_bump"], uv_scale=(1.0, 1.0), loc=(-720, -220))
    t_var, _ = _add_tex_image_node(nt, tex["hull_var"], uv_scale=(1.0, 1.0), loc=(-720, 80))

    mix_col, fac_in, a_in, b_in, out_col = _mix_rgba(nt, "MIX", 0.5, loc=(-240, 120))
    a_in.default_value = (0.145, 0.025, 0.019, 1.0)   # Rich oxide brick-red
    b_in.default_value = (0.185, 0.036, 0.026, 1.0)
    nt.links.new(t_var.outputs["Color"], fac_in)
    nt.links.new(out_col, bsdf.inputs["Base Color"])

    ramp_r = nt.nodes.new("ShaderNodeValToRGB")
    ramp_r.location = (-240, -60)
    ramp_r.color_ramp.elements[0].color = (0.48, 0.48, 0.48, 1.0)
    ramp_r.color_ramp.elements[1].color = (0.64, 0.64, 0.64, 1.0)
    nt.links.new(t_var.outputs["Color"], ramp_r.inputs["Fac"])
    nt.links.new(ramp_r.outputs["Color"], bsdf.inputs["Roughness"])

    bump = nt.nodes.new("ShaderNodeBump")
    bump.location = (-160, -260)
    bump.inputs["Strength"].default_value = 0.14
    bump.inputs["Distance"].default_value = 0.012
    nt.links.new(t_bump.outputs["Color"], bump.inputs["Height"])
    nt.links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])
    mats["hull_red"] = mat

    # 3. Gold Sheer Stripe & Gilded Bow/Stern Lettering
    mat, nt, bsdf, _ = _ensure_material("Mat_Gold_Sheer_Stripe")
    bsdf.inputs["Base Color"].default_value = (0.84, 0.54, 0.055, 1.0)  # Rich gilded ochre-gold
    bsdf.inputs["Metallic"].default_value = 0.68
    bsdf.inputs["Roughness"].default_value = 0.24
    bsdf.inputs["Coat Weight"].default_value = 0.15
    mats["gold"] = mat

    # 4. Superstructure Warm Marine White Enamel (with subtle AO crevice shading)
    mat, nt, bsdf, _ = _ensure_material("Mat_Superstructure_White")
    ao = nt.nodes.new("ShaderNodeAmbientOcclusion")
    ao.location = (-500, 140)
    ao.samples = 8
    ao.inputs["Distance"].default_value = 1.6
    ao.inputs["Color"].default_value = (0.74, 0.715, 0.665, 1.0)  # Warm cream-white enamel

    mix_ao, fac_in, a_in, b_in, out_col = _mix_rgba(nt, "MIX", 0.22, loc=(-220, 140))
    a_in.default_value = (0.52, 0.50, 0.46, 1.0)  # Sheltered warm shadow tint
    nt.links.new(ao.outputs["AO"], fac_in)
    nt.links.new(ao.outputs["Color"], b_in)
    nt.links.new(out_col, bsdf.inputs["Base Color"])

    tc = nt.nodes.new("ShaderNodeTexCoord")
    tc.location = (-740, -180)
    noise = nt.nodes.new("ShaderNodeTexNoise")
    noise.location = (-500, -180)
    noise.inputs["Scale"].default_value = 2.8
    noise.inputs["Detail"].default_value = 4.0
    nt.links.new(tc.outputs["Object"], noise.inputs["Vector"])

    bump = nt.nodes.new("ShaderNodeBump")
    bump.location = (-220, -200)
    bump.inputs["Strength"].default_value = 0.035
    bump.inputs["Distance"].default_value = 0.006
    nt.links.new(noise.outputs["Fac"], bump.inputs["Height"])
    nt.links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])

    bsdf.inputs["Roughness"].default_value = 0.30
    bsdf.inputs["Coat Weight"].default_value = 0.12
    bsdf.inputs["Coat Roughness"].default_value = 0.22
    mats["white"] = mat

    # 5. Authentic 1912 White Star Buff (warm salmon/pinkish-ochre tan, NOT neon yellow)
    mat, nt, bsdf, _ = _ensure_material("Mat_Funnel_WhiteStar_Buff")
    t_bump, _ = _add_tex_image_node(nt, tex["hull_bump"], uv_scale=(0.8, 0.8), loc=(-680, -200))
    tc = nt.nodes.new("ShaderNodeTexCoord")
    tc.location = (-700, 120)
    noise = nt.nodes.new("ShaderNodeTexNoise")
    noise.location = (-480, 120)
    noise.inputs["Scale"].default_value = 0.9
    noise.inputs["Detail"].default_value = 4.0
    nt.links.new(tc.outputs["Object"], noise.inputs["Vector"])

    mix_buff, fac_in, a_in, b_in, out_col = _mix_rgba(nt, "MIX", 0.4, loc=(-220, 120))
    a_in.default_value = (0.62, 0.31, 0.105, 1.0)   # Authentic White Star Buff
    b_in.default_value = (0.54, 0.26, 0.085, 1.0)
    nt.links.new(noise.outputs["Fac"], fac_in)
    nt.links.new(out_col, bsdf.inputs["Base Color"])

    bump = nt.nodes.new("ShaderNodeBump")
    bump.location = (-200, -200)
    bump.inputs["Strength"].default_value = 0.14
    bump.inputs["Distance"].default_value = 0.012
    nt.links.new(t_bump.outputs["Color"], bump.inputs["Height"])
    nt.links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])

    bsdf.inputs["Roughness"].default_value = 0.38
    bsdf.inputs["Coat Weight"].default_value = 0.08
    mats["funnel_buff"] = mat

    # 6. Funnel Black Top (matte soot-black steel)
    mat, nt, bsdf, _ = _ensure_material("Mat_Funnel_Black_Top")
    t_bump, _ = _add_tex_image_node(nt, tex["hull_bump"], uv_scale=(0.8, 0.8), loc=(-580, -180))
    bump = nt.nodes.new("ShaderNodeBump")
    bump.location = (-180, -180)
    bump.inputs["Strength"].default_value = 0.12
    bump.inputs["Distance"].default_value = 0.01
    nt.links.new(t_bump.outputs["Color"], bump.inputs["Height"])
    nt.links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])
    bsdf.inputs["Base Color"].default_value = (0.008, 0.009, 0.010, 1.0)
    bsdf.inputs["Roughness"].default_value = 0.78
    bsdf.inputs["Specular IOR Level"].default_value = 0.22
    mats["funnel_black"] = mat

    # 7. Planked Weathered Teak Deck (packed 2048x2048 textures)
    mat, nt, bsdf, _ = _ensure_material("Mat_Deck_Teak_Planking")
    t_alb, _ = _add_tex_image_node(nt, tex["teak_albedo"], uv_scale=(1.0, 1.0), loc=(-620, 220))
    t_bmp, _ = _add_tex_image_node(nt, tex["teak_bump"], uv_scale=(1.0, 1.0), loc=(-620, -240))
    t_rgh, _ = _add_tex_image_node(nt, tex["teak_rough"], uv_scale=(1.0, 1.0), loc=(-620, -20))

    nt.links.new(t_alb.outputs["Color"], bsdf.inputs["Base Color"])
    nt.links.new(t_rgh.outputs["Color"], bsdf.inputs["Roughness"])

    bump = nt.nodes.new("ShaderNodeBump")
    bump.location = (-180, -240)
    bump.inputs["Strength"].default_value = 0.18
    bump.inputs["Distance"].default_value = 0.01
    nt.links.new(t_bmp.outputs["Color"], bump.inputs["Height"])
    nt.links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])
    mats["deck_teak"] = mat

    # 8. Deep Varnished Burmese Teak (handrails, benches, doors, lifeboat gunwales)
    mat, nt, bsdf, _ = _ensure_material("Mat_Teak_Varnished")
    tc = nt.nodes.new("ShaderNodeTexCoord")
    tc.location = (-740, 0)
    noise = nt.nodes.new("ShaderNodeTexNoise")
    noise.location = (-520, 0)
    noise.inputs["Scale"].default_value = 8.0
    noise.inputs["Detail"].default_value = 5.0
    nt.links.new(tc.outputs["Object"], noise.inputs["Vector"])

    mix_w, fac_in, a_in, b_in, out_col = _mix_rgba(nt, "MIX", 0.5, loc=(-240, 80))
    a_in.default_value = (0.11, 0.040, 0.014, 1.0)
    b_in.default_value = (0.19, 0.072, 0.024, 1.0)
    nt.links.new(noise.outputs["Fac"], fac_in)
    nt.links.new(out_col, bsdf.inputs["Base Color"])
    bsdf.inputs["Roughness"].default_value = 0.25
    bsdf.inputs["Coat Weight"].default_value = 0.28
    bsdf.inputs["Coat Roughness"].default_value = 0.15
    mats["teak_varnish"] = mat

    # 9. Mast & Spar Ochre-Brown Pine
    mat, nt, bsdf, _ = _ensure_material("Mat_Mast_Spars")
    bsdf.inputs["Base Color"].default_value = (0.35, 0.165, 0.055, 1.0)
    bsdf.inputs["Roughness"].default_value = 0.40
    bsdf.inputs["Coat Weight"].default_value = 0.10
    mats["mast_spar"] = mat

    # 10. Polished Marine Brass (porthole bezels, whistles, telegraphs, binnacles)
    mat, nt, bsdf, _ = _ensure_material("Mat_Brass_Polished")
    bsdf.inputs["Base Color"].default_value = (0.76, 0.54, 0.14, 1.0)
    bsdf.inputs["Metallic"].default_value = 0.94
    bsdf.inputs["Roughness"].default_value = 0.22
    mats["brass"] = mat

    # 11. Manganese Bronze (triple propellers & capstan drums)
    mat, nt, bsdf, _ = _ensure_material("Mat_Bronze_Propellers")
    bsdf.inputs["Base Color"].default_value = (0.52, 0.35, 0.10, 1.0)
    bsdf.inputs["Metallic"].default_value = 0.90
    bsdf.inputs["Roughness"].default_value = 0.30
    mats["bronze"] = mat

    # 12. Dark Reflective Window & Porthole Glass
    mat, nt, bsdf, _ = _ensure_material("Mat_Glass_Window")
    bsdf.inputs["Base Color"].default_value = (0.012, 0.024, 0.036, 1.0)
    bsdf.inputs["Metallic"].default_value = 0.12
    bsdf.inputs["Roughness"].default_value = 0.04
    bsdf.inputs["IOR"].default_value = 1.52
    bsdf.inputs["Specular IOR Level"].default_value = 0.90
    bsdf.inputs["Coat Weight"].default_value = 0.35
    bsdf.inputs["Coat Roughness"].default_value = 0.02
    mats["glass_window"] = mat

    # 13. Translucent Leaded Skylight Dome Glass (Grand Staircase Domes & Lounge)
    mat, nt, bsdf, _ = _ensure_material("Mat_Glass_Dome")
    bsdf.inputs["Base Color"].default_value = (0.58, 0.52, 0.38, 1.0)
    bsdf.inputs["Roughness"].default_value = 0.14
    bsdf.inputs["IOR"].default_value = 1.50
    bsdf.inputs["Coat Weight"].default_value = 0.45
    bsdf.inputs["Emission Color"].default_value = (0.85, 0.72, 0.48, 1.0)
    bsdf.inputs["Emission Strength"].default_value = 0.18
    mats["glass_dome"] = mat

    # 14. Light Canvas (Lifeboat Weather Covers)
    mat, nt, bsdf, _ = _ensure_material("Mat_Canvas_Light")
    t_can, _ = _add_tex_image_node(nt, tex["canvas_bump"], uv_scale=(4.0, 4.0), loc=(-580, -180))
    bump = nt.nodes.new("ShaderNodeBump")
    bump.location = (-180, -180)
    bump.inputs["Strength"].default_value = 0.15
    bump.inputs["Distance"].default_value = 0.006
    nt.links.new(t_can.outputs["Color"], bump.inputs["Height"])
    nt.links.new(bump.outputs["Normal"], bsdf.inputs["Normal"])
    bsdf.inputs["Base Color"].default_value = (0.67, 0.62, 0.52, 1.0)
    bsdf.inputs["Roughness"].default_value = 0.85
    mats["canvas_light"] = mat

    # 15. Hatch Tarpaulin Canvas
    mat, nt, bsdf, _ = _ensure_material("Mat_Canvas_Hatch")
    t_can2, _ = _add_tex_image_node(nt, tex["canvas_bump"], uv_scale=(4.0, 4.0), loc=(-580, -180))
    bump2 = nt.nodes.new("ShaderNodeBump")
    bump2.location = (-180, -180)
    bump2.inputs["Strength"].default_value = 0.18
    bump2.inputs["Distance"].default_value = 0.008
    nt.links.new(t_can2.outputs["Color"], bump2.inputs["Height"])
    nt.links.new(bump2.outputs["Normal"], bsdf.inputs["Normal"])
    bsdf.inputs["Base Color"].default_value = (0.24, 0.21, 0.16, 1.0)
    bsdf.inputs["Roughness"].default_value = 0.86
    mats["canvas_hatch"] = mat

    # 16. Dark Cast Iron / Forged Steel (Anchors, Chains, Winches, Bench Legs, Rigging)
    mat, nt, bsdf, _ = _ensure_material("Mat_Cast_Iron_Dark")
    bsdf.inputs["Base Color"].default_value = (0.032, 0.034, 0.038, 1.0)
    bsdf.inputs["Metallic"].default_value = 0.72
    bsdf.inputs["Roughness"].default_value = 0.48
    mats["iron_dark"] = mat

    # 17. Vent Interior Red & Lifebuoy Red
    mat, nt, bsdf, _ = _ensure_material("Mat_Vent_Interior_Red")
    bsdf.inputs["Base Color"].default_value = (0.38, 0.025, 0.020, 1.0)
    bsdf.inputs["Roughness"].default_value = 0.45
    mats["vent_red"] = mat

    mat, nt, bsdf, _ = _ensure_material("Mat_Lifebuoy_Red")
    bsdf.inputs["Base Color"].default_value = (0.52, 0.040, 0.028, 1.0)
    bsdf.inputs["Roughness"].default_value = 0.38
    mats["lifebuoy_red"] = mat

    # 18. Navigation Sidelight Lenses (Port Red / Starboard Green)
    mat, nt, bsdf, _ = _ensure_material("Mat_Sidelight_Port_Red")
    bsdf.inputs["Base Color"].default_value = (0.55, 0.02, 0.02, 1.0)
    bsdf.inputs["Roughness"].default_value = 0.12
    bsdf.inputs["Emission Color"].default_value = (0.85, 0.05, 0.03, 1.0)
    bsdf.inputs["Emission Strength"].default_value = 0.6
    mats["nav_red"] = mat

    mat, nt, bsdf, _ = _ensure_material("Mat_Sidelight_Stbd_Green")
    bsdf.inputs["Base Color"].default_value = (0.02, 0.45, 0.12, 1.0)
    bsdf.inputs["Roughness"].default_value = 0.12
    bsdf.inputs["Emission Color"].default_value = (0.04, 0.75, 0.20, 1.0)
    bsdf.inputs["Emission Strength"].default_value = 0.6
    mats["nav_green"] = mat

    return mats
