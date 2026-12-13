"""Export the ID-bearing buildings only, including from an edited .blend."""

import sys
from pathlib import Path
import bpy


def export_web(output):
    bpy.ops.object.select_all(action="DESELECT")
    for obj in bpy.context.scene.objects:
        if obj.type == "MESH" and obj.get("assetId"):
            obj.select_set(True)
    if not bpy.context.selected_objects:
        raise ValueError("The file has no architecture with assetId properties")
    result = bpy.ops.export_scene.gltf(
        filepath=str(output / "architecture.glb"),
        export_format="GLB",
        use_selection=True,
        export_extras=True,
        export_yup=True,
        export_texcoords=True,
        export_normals=True,
        export_vertex_color="NAME",
        export_vertex_color_name="Tint",
        export_cameras=False,
        export_lights=False,
        export_animations=False,
        export_skins=False,
    )
    if "FINISHED" not in result:
        raise RuntimeError("Blender glTF export failed")


if __name__ == "__main__":
    export_web(Path(sys.argv[sys.argv.index("--") + 1]))
