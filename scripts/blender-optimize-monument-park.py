"""Prepare local, static Meshy park assets for the browser; never modify source files."""
import bpy, os, sys, json

source, destination, target = sys.argv[sys.argv.index('--') + 1:]
target = int(target)
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=source)
meshes = [o for o in bpy.context.scene.objects if o.type == 'MESH']
before = sum(sum(len(p.vertices)-2 for p in o.data.polygons) for o in meshes)
if not meshes or not before: raise RuntimeError('No usable mesh in source')
ratio = min(1.0, target / before)
for o in meshes:
    bpy.context.view_layer.objects.active = o
    o.select_set(True)
    if ratio < 1:
        modifier = o.modifiers.new('Browser triangle budget', 'DECIMATE')
        modifier.ratio = ratio
        bpy.ops.object.modifier_apply(modifier=modifier.name)
    o.select_set(False)
for image in bpy.data.images:
    w, h = image.size
    if max(w, h) > 2048:
        scale = 2048 / max(w, h)
        image.scale(max(1, round(w * scale)), max(1, round(h * scale)))
        image.pack()
os.makedirs(os.path.dirname(destination), exist_ok=True)
bpy.ops.export_scene.gltf(filepath=destination, export_format='GLB', export_animations=False)
after = sum(sum(len(p.vertices)-2 for p in o.data.polygons) for o in meshes)
print('RESULT ' + json.dumps({'source':source, 'output':destination, 'before':before, 'after':after, 'bytes':os.path.getsize(destination)}))
