import os
import sys

import bpy
from mathutils import Vector

RESOLUTION = 420
BACKGROUND_COLOR = (0.93, 0.93, 0.93)
FRAMING_MARGIN = 1.5
CAMERA_DISTANCE = 4
SIDE_CAMERA_HEIGHT = 1.2
TOP_VIEW_ROTATION = (0, 0, 0)


def gltf_to_blender_horizontal(x, z):
    return (x, -z)


SIDE_VIEWS = {
    "pZ": gltf_to_blender_horizontal(0, 1),
    "pX": gltf_to_blender_horizontal(1, 0),
    "mZ": gltf_to_blender_horizontal(0, -1),
    "mX": gltf_to_blender_horizontal(-1, 0),
}


def read_arguments():
    glb_path, output_dir, name = sys.argv[sys.argv.index("--") + 1 :][:3]
    return glb_path, output_dir, name


def import_model(glb_path):
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=glb_path)


def configure_render(scene):
    scene.render.engine = "BLENDER_WORKBENCH"
    scene.render.resolution_x = RESOLUTION
    scene.render.resolution_y = RESOLUTION
    scene.display.shading.light = "STUDIO"
    scene.display.shading.color_type = "TEXTURE"
    world = bpy.data.worlds.new("background")
    world.color = BACKGROUND_COLOR
    scene.world = world


def largest_dimension(scene):
    corners = [
        obj.matrix_world @ Vector(corner)
        for obj in scene.objects
        if obj.type == "MESH"
        for corner in obj.bound_box
    ]
    return max(
        max(corner[axis] for corner in corners) - min(corner[axis] for corner in corners)
        for axis in range(3)
    )


def create_camera(scene, size):
    data = bpy.data.cameras.new("preview")
    data.type = "ORTHO"
    data.ortho_scale = size * FRAMING_MARGIN
    camera = bpy.data.objects.new("preview", data)
    scene.collection.objects.link(camera)
    scene.camera = camera
    return camera


def aim_at_origin(camera):
    direction = Vector((0, 0, 0)) - camera.location
    camera.rotation_euler = direction.to_track_quat("-Z", "Y").to_euler()


def render(scene, output_dir, name, view):
    scene.render.filepath = os.path.join(output_dir, f"{name}_{view}.png")
    bpy.ops.render.render(write_still=True)


def render_side_views(scene, camera, size, output_dir, name):
    for view, (x, y) in SIDE_VIEWS.items():
        distance = size * CAMERA_DISTANCE
        camera.location = (x * distance, y * distance, size * SIDE_CAMERA_HEIGHT)
        aim_at_origin(camera)
        render(scene, output_dir, name, view)


def render_top_view(scene, camera, size, output_dir, name):
    camera.location = (0, 0, size * CAMERA_DISTANCE)
    camera.rotation_euler = TOP_VIEW_ROTATION
    render(scene, output_dir, name, "top")


def main():
    glb_path, output_dir, name = read_arguments()
    import_model(glb_path)
    scene = bpy.context.scene
    configure_render(scene)
    size = largest_dimension(scene)
    camera = create_camera(scene, size)
    render_side_views(scene, camera, size, output_dir, name)
    render_top_view(scene, camera, size, output_dir, name)


if __name__ == "__main__":
    main()
