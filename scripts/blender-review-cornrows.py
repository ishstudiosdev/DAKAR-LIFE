"""Render the separate hairstyle working copy, never the original source file."""
import bpy
import os
from mathutils import Vector

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.environ.get("DAKAR_REVIEW_DIR", os.path.join(ROOT, "art", "characters", "cornrows-review"))
os.makedirs(OUT, exist_ok=True)
scene = bpy.context.scene
mode=os.environ.get('DAKAR_REVIEW_HAIR','bald')
if 'DAKAR_REVIEW_HAIR' in os.environ:
    for name,visible in [('Dakar_Cornrows',mode=='braids'),('Player_Part_03',mode=='original')]:
        ob=bpy.data.objects.get(name)
        if ob:ob.hide_render=not visible;ob.hide_set(not visible)
pose=float(os.environ.get('DAKAR_REVIEW_HEAD_TURN','0'))
if pose:
    bone=bpy.data.objects['Armature'].pose.bones['mixamorig:Head']
    bone.rotation_mode='XYZ';bone.rotation_euler.z=pose
scene.render.engine = "BLENDER_EEVEE"
scene.render.resolution_x = 640
scene.render.resolution_y = 640
scene.render.resolution_percentage = 100
scene.eevee.taa_render_samples = 32
scene.world.color = (0.18, 0.18, 0.18)
scene.view_settings.view_transform = "AgX"
for name, loc, energy, size in [
    ("ReviewKey", (-1, -2, 3), 180, 2),
    ("ReviewFill", (2, -1, 2), 100, 2),
    ("ReviewRim", (0, 2, 2.5), 180, 1.5),
]:
    data = bpy.data.lights.new(name, "AREA")
    data.energy = energy
    data.shape = "DISK"
    data.size = size
    ob = bpy.data.objects.new(name, data)
    scene.collection.objects.link(ob)
    ob.location = loc
    ob.rotation_euler = (Vector((0, 0, 1.4)) - ob.location).to_track_quat("-Z", "Y").to_euler()
data = bpy.data.cameras.new("ReviewCamera")
cam = bpy.data.objects.new("ReviewCamera", data)
scene.collection.objects.link(cam)
scene.camera = cam
data.type = "ORTHO"
data.ortho_scale = float(os.environ.get('DAKAR_REVIEW_SCALE','0.48'))
center=float(os.environ.get('DAKAR_REVIEW_CENTER_Z','1.43'))
for name, loc in [("front", (0, -2, center+.07)), ("side", (2, 0, center+.07)), ("back", (0, 2, center+.07)), ("top", (0, -0.3, center+1.57))]:
    cam.location = loc
    cam.rotation_euler = (Vector((0, 0.015, center)) - cam.location).to_track_quat("-Z", "Y").to_euler()
    scene.render.filepath = os.path.join(OUT, name + ".png")
    bpy.ops.render.render(write_still=True)
print("RESULT review=" + OUT)
