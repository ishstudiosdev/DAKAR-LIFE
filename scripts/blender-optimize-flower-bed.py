"""Prepare a lightweight copy of the user's flower-bed FBX for local preview."""
import bpy, json, os, sys

source, destination = sys.argv[sys.argv.index('--') + 1:]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.fbx(filepath=source, use_anim=False)
meshes = [o for o in bpy.context.scene.objects if o.type == 'MESH']
before = sum(sum(len(p.vertices)-2 for p in o.data.polygons) for o in meshes)
if not before: raise RuntimeError('The flower bed has no mesh')
for obj in meshes:
    bpy.context.view_layer.objects.active = obj
    obj.select_set(True)
    modifier = obj.modifiers.new('Browser triangle reduction', 'DECIMATE')
    modifier.ratio = min(1, 15000 / before)
    bpy.ops.object.modifier_apply(modifier=modifier.name)
    obj.select_set(False)
for image in bpy.data.images:
    w,h=image.size
    if max(w,h)>2048:
        factor=2048/max(w,h)
        image.scale(max(1,round(w*factor)),max(1,round(h*factor)))
    if image.has_data: image.pack()
os.makedirs(os.path.dirname(destination),exist_ok=True)
bpy.ops.export_scene.gltf(filepath=destination,export_format='GLB',export_animations=False)
after=sum(sum(len(p.vertices)-2 for p in o.data.polygons) for o in meshes)
print('RESULT '+json.dumps({'before':before,'after':after,'bytes':os.path.getsize(destination)}))
