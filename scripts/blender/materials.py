"""Self-contained PBR materials. Each repeat is a small bank of window bays."""

import bpy
import numpy as np


def pattern(kind, folder):
    w, h = (512, 512) if kind in ("Roof", "Garden") else (1024, 256)
    if kind == "Garden":
        w = h = 256
    v, u = np.mgrid[0:h, 0:w]
    rand = np.random.default_rng(702)
    out = np.empty((h, w, 3), dtype=np.float32)
    t = v / h
    if kind == "Roof":
        out[:] = [248, 248, 248]
        out[(v % 64 == 0) | (u % 64 == 0)] = [190, 192, 192]
        out[(v % 64 == 1) | (u % 64 == 1)] = [220, 220, 221]
        out += rand.normal(0, 4, (h, w, 1))
    elif kind == "Garden":
        # Tileable low-frequency grass variation and granular ground cover.
        out[:] = [240, 242, 228]
        a = t * 2 * np.pi
        b = u / w * 2 * np.pi
        patch = 7 * np.sin(2 * a + np.cos(4 * b)) + 8 * np.cos(3 * b + np.sin(5 * a))
        out += (patch + rand.normal(0, 12, (h, w)))[:, :, None]
        out[(u + v * 5) % 71 == 3] *= 0.78
    elif kind == "Copper":
        x = u % 24
        out[:] = [186, 89, 43]
        out[x < 9] = [156, 69, 28]
        out[x < 4] = [99, 47, 31]
        out[x > 20] = [230, 143, 73]
        out[(v % 9 == 0) & (x % 5 < 2)] *= 0.73
        out *= (0.8 + 0.2 * np.sin(t * np.pi))[:, :, None]
    else:
        # Overhang shadows, reflected horizon, spandrels and varying internal blinds.
        lab = kind == "Laboratory"
        dorm = kind == "Residence"
        step = 128 if dorm else 64
        bay = u // step
        x = u % step
        tint = rand.uniform(0.8, 1.13, w // step)
        tone = np.array([66.0, 94.0, 111.0] if not dorm else [55.0, 74.0, 88.0])
        out[:] = tone * (0.55 + t[:, :, None] * 0.92)
        out *= tint[bay, None]
        out += np.minimum(29, np.power(np.sin((u * 0.011 + t * 1.35)) + 1, 5))[:, :, None] * 0.65
        out += (np.cos(u * 0.027 + t * 3) * 4)[:, :, None]
        blinds = rand.choice([0, 0.07, 0.24, 0.36, 0.52], w // step)
        out[t > 1 - blinds[bay]] = np.array([132, 147, 153])
        out[(t > 1 - blinds[bay]) & (v % 5 == 1)] *= 0.85
        out[(t < 0.13) | (t > 0.91)] *= 0.73
        out[(x < 3) | (x >= step - 1)] = [33, 44, 56]
        out[x == 3] = [187, 193, 197]
        out[(v >= 193) & (v < 196)] = [37, 51, 56]
        out[(v == 196)] = [165, 170, 172]
        if lab:
            out[(v < 33) | (v >= 234)] = [219, 221, 218]
            out[((u // 64) % 8 == 0) & (x < 24)] = [222, 222, 220]
            out[(v == 33) | (v == 234)] = [78, 88, 93]
        if dorm:
            out[(x > 45) & (x < 49)] = [154, 161, 160]
            out[x > 85] = [121, 72, 44]
            out[(x > 85) & (x % 8 < 3)] = [197, 134, 78]
            out[(x > 85) & (x % 8 < 1)] = [50, 39, 29]
            out[(x < 86) & (t < 0.3)] *= 0.66
            out[(x < 86) & (v % 6 == 1) & (t < 0.31)] = [125, 130, 135]
            out[(x < 86) & (v >= 76) & (v < 81)] = [152, 158, 156]
            out[(t < 0.055) | (t > 0.964)] = [197, 193, 181]
        out *= (1 - 0.36 * np.exp(-12 * (1 - t)) - 0.11 * np.exp(-20 * t))[:, :, None]
    img = bpy.data.images.new(kind + " • bays", width=w, height=h, alpha=False)
    img.colorspace_settings.name = "sRGB"
    rgba = np.ones((h, w, 4), dtype=np.float32)
    rgba[:, :, :3] = np.clip(out / 255, 0, 1)
    img.pixels.foreach_set(rgba.ravel())
    img.filepath_raw = str(folder / (kind + ".png"))
    img.file_format = "PNG"
    img.save()
    img.pack()
    return img


def create(folder):
    materials = {}
    for name, rough, metal in [
        ("Stone", 0.74, 0.025),
        ("Glass", 0.26, 0.22),
        ("Laboratory", 0.36, 0.18),
        ("Residence", 0.49, 0.13),
        ("Roof", 0.92, 0),
        ("Garden", 0.98, 0),
        ("Copper", 0.49, 0.23),
        ("Enamel", 0.24, 0.17),
    ]:
        m = bpy.data.materials.new("GZ_" + name)
        m.use_nodes = True
        n = m.node_tree.nodes
        bsdf = n.get("Principled BSDF")
        bsdf.inputs["Roughness"].default_value = rough
        bsdf.inputs["Metallic"].default_value = metal
        color = n.new("ShaderNodeVertexColor")
        color.layer_name = "Tint"
        color.location = (-780, 60)
        result = color.outputs["Color"]
        if name not in ("Stone", "Enamel"):
            m["pattern"] = True
            tex = n.new("ShaderNodeTexImage")
            tex.image = pattern(name, folder)
            tex.location = (-780, 380)
            blend = n.new("ShaderNodeMixRGB")
            blend.blend_type = "MULTIPLY"
            blend.inputs[0].default_value = 1
            blend.location = (-440, 290)
            m.node_tree.links.new(tex.outputs["Color"], blend.inputs[1])
            m.node_tree.links.new(result, blend.inputs[2])
            result = blend.outputs["Color"]
        m.node_tree.links.new(result, bsdf.inputs["Base Color"])
        materials[name] = m
    return materials
