"""Rebuild the editable HKUST(GZ) architectural model and its web export."""

import json
import sys
from pathlib import Path
import bpy
from mathutils import Vector

sys.path.insert(0, str(Path(__file__).parent))

from mesh import Mesh, clockwise
from web_export import export_web
from materials import create
from landmarks import administration, library, activity, gardens, sundial, c11
from precincts import general, sports_hall, stands, high_street

output = Path(sys.argv[sys.argv.index("--") + 1])
data = json.loads((output / "layout.json").read_text(encoding="utf8"))
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
scene.unit_settings.system = "METRIC"
scene.unit_settings.scale_length = 1
scene.name = "HKUST(GZ) | Nansha"
scene["map_projection"] = "Local metres from src/data/osm.json • X east • Y north"
scene["credit"] = "© OpenStreetMap contributors • https://www.openstreetmap.org/copyright"
scene["reference"] = "Planning and aerial reconstruction. Heights unless verified are estimates."
scene["source_date"] = data["source"]["date"]
mats = create(output)
collections = {}


def add(key, category, label, base, details, center):
    if category not in collections:
        collections[category] = bpy.data.collections.new(category)
        scene.collection.children.link(collections[category])
    collection = collections[category]
    shell = base.emit(label, collection, key, mats, center)
    details.emit(label + " • details", collection, key, mats, center, True)
    return shell


for a in data["entries"]:
    key = a["id"]
    a["rings"] = [clockwise(r) for r in a["rings"]]
    b = Mesh()
    trim = Mesh()
    category = "01 • Central axis"
    if a["style"] == "admin":
        administration(b, trim, a, data)
    elif a["style"] == "library":
        library(b, trim, a)
    elif a["style"] == "halls":
        gardens(b, trim, a, data)
    elif a["style"] == "activity":
        activity(b, trim, a)
    elif key == "phase2-c11":
        category = "07 • Phase II • C-11"
        c11(b, trim, a)
    elif a["name"] == "体育馆":
        category = "05 • Athletic village"
        sports_hall(b, trim, a)
    elif a["name"] == "grandstand":
        category = "05 • Athletic village"
        stands(b, trim, a)
    else:
        category = {
            "residential": "03 • High Street" if a["center"][1] > 0 else "04 • Faculty housing",
            "academic": "02 • Research wings",
        }.get(a["style"], "06 • Campus services")
        for part in a.get("wings") or [a]:
            general(b, trim, part)
    node = add(key, category, (a["name"] or "Building") + " • " + key, b, trim, a["center"])
    node["roof_m"] = a["height"]
    node["height_basis"] = a.get("heightSource", "University")
    if a.get("place"):
        node["place"] = a["place"]

b, trim = Mesh(), Mesh()
sundial(b, trim, data)
add("sundial", "01 • Central axis", "Red Bird • sundial", b, trim, data["redBird"])
b, trim = Mesh(), Mesh()
high_street(b, trim)
if b.faces:
    add("high-street", "03 • High Street", "High Street • arcade", b, trim, [201, 344])

# Keep a materialized, editable original. Web compression happens on a copy.
landscape = output / "site.glb"
if landscape.exists():
    prior = set(scene.objects)
    bpy.ops.import_scene.gltf(filepath=str(landscape), import_pack_images=True, import_shading="NORMALS")
    site = bpy.data.collections.new("08 • Landscape")
    scene.collection.children.link(site)
    for obj in set(scene.objects) - prior:
        for collection in list(obj.users_collection):
            collection.objects.unlink(obj)
        site.objects.link(obj)
        # Paper-thin cartographic overlays sit above each other by centimetres.
        # They receive daylight, but should not cast shadows on one another.
        if obj.type == "MESH" and min(obj.dimensions) < 1.6 and max(obj.dimensions) > 40:
            obj.visible_shadow = False
    scene["landscape"] = "OSM + illustrative planting and paths • snapshot from local web map"

export_web(output)

# Editable but hidden by default. Do not invent massing for unfinished work.
plan = bpy.data.collections.new("09 • Phase II • planned footprints only")
scene.collection.children.link(plan)
for site in data["construction"]:
    geo = Mesh()
    for ring, *holes in site["footprints"]:
        geo.cap(ring, 0.58, "c29748", holes)
    node = geo.emit(site["code"] + " • in progress", plan, site["id"], mats, site["point"])
    del node["assetId"]
    node["status"] = "construction • illustrative placement"
plan.hide_render = True
plan.hide_viewport = True

world = bpy.data.worlds.new("Pearl River sky")
world.use_nodes = True
world.node_tree.nodes["Background"].inputs["Color"].default_value = (0.65, 0.79, 1, 1)
# Horizon haze fades into a cooler blue overhead, including in reflections.
nodes = world.node_tree.nodes
light_dir = nodes.new("ShaderNodeTexCoord")
z = nodes.new("ShaderNodeSeparateXYZ")
ramp = nodes.new("ShaderNodeValToRGB")
world.node_tree.links.new(light_dir.outputs["Normal"], z.inputs[0])
slope = nodes.new("ShaderNodeMath")
slope.operation = "MULTIPLY_ADD"
slope.inputs[1].default_value = -1.42
slope.inputs[2].default_value = 0.18
world.node_tree.links.new(z.outputs["Z"], slope.inputs[0])
world.node_tree.links.new(slope.outputs[0], ramp.inputs[0])
ramp.color_ramp.elements[0].color = (0.61, 0.69, 0.71, 1)
ramp.color_ramp.elements.new(0.18).color = (1.48, 1.67, 1.83, 1)
ramp.color_ramp.elements.new(0.54).color = (0.51, 0.97, 1.61, 1)
ramp.color_ramp.elements[-1].color = (0.22, 0.55, 1.01, 1)
world.node_tree.links.new(ramp.outputs[0], nodes["Background"].inputs["Color"])
nodes["Background"].inputs["Strength"].default_value = 0.85
scene.world = world
sun = bpy.data.lights.new("Morning sun", "SUN")
sun.energy = 3.3
sun.angle = 0.095
light = bpy.data.objects.new("Sun", sun)
scene.collection.objects.link(light)
light.rotation_euler = Vector((-0.54, 0.7, -1)).to_track_quat("-Z", "Y").to_euler()
# A second set of perspective cameras for close inspection in Blender.
for name, location, target, lens in [
    ("Red Bird Plaza", (-201.77, -121.74, 4.2), (-170, -69, 12.3), 20),
    ("Library court", (-61, 115, 12), (-35, 167, 14.6), 19),
    ("C-11", (163, -40, 12), (222.1, 52.57, 13.5), 24),
]:
    cam = bpy.data.cameras.new(name)
    cam.lens = lens
    cam.clip_end = 6000
    obj = bpy.data.objects.new(name, cam)
    scene.collection.objects.link(obj)
    obj.location = Vector(location)
    obj.rotation_euler = (Vector(target) - obj.location).to_track_quat("-Z", "Y").to_euler()
for name, target, v, width in [
    ("Entrance", (-187.61, -98.17, 9), (-0.46, -0.78, 0.33), 165),
    ("Library", (-35, 167, 12), (-0.44, -0.91, 0.39), 143),
    ("Forum", (-116, 55, 10), (-0.68, -0.75, 0.85), 303),
    ("Campus", (45, -8, 0), (-0.39, -0.69, 0.84), 1380),
]:
    camera = bpy.data.cameras.new(name)
    obj = bpy.data.objects.new(name, camera)
    scene.collection.objects.link(obj)
    camera.type = "ORTHO"
    camera.ortho_scale = width
    camera.clip_end = 6000
    obj.location = Vector(target) + Vector(v) * 1400
    obj.rotation_euler = (-Vector(v)).to_track_quat("-Z", "Y").to_euler()
    scene.camera = obj
for screen in bpy.data.screens:
    for area in screen.areas:
        if area.type == "VIEW_3D":
            space = area.spaces.active
            space.clip_end = 6500
            space.overlay.show_overlays = False
            space.shading.type = "MATERIAL"
            space.shading.color_type = "VERTEX"
            space.shading.show_cavity = True
            space.shading.cavity_type = "WORLD"
            space.region_3d.view_location = (40, -30, 10)
            space.region_3d.view_distance = 1060
            space.region_3d.view_perspective = "CAMERA"
            space.region_3d.view_camera_zoom = 12
scene.render.resolution_x = 1920
scene.render.resolution_y = 1200
scene.render.engine = "CYCLES"
scene.cycles.samples = 16
bpy.ops.object.select_all(action="DESELECT")
bpy.context.preferences.filepaths.save_version = 0
bpy.ops.wm.save_as_mainfile(filepath=str(output / "HKUST-GZ.blend"), compress=True)
