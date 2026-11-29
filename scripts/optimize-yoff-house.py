import bpy, os, sys, json
from mathutils import Vector

source, output = sys.argv[sys.argv.index('--')+1:][:2]
args = sys.argv[sys.argv.index('--')+1:]
decimation_ratio = float(args[2]) if len(args) > 2 else .12
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=source)
meshes=[o for o in bpy.context.scene.objects if o.type=='MESH']
before=sum(len(o.data.polygons) for o in meshes)
for ob in meshes:
    bpy.context.view_layer.objects.active=ob
    mod=ob.modifiers.new('Mobile geometry','DECIMATE')
    mod.ratio=decimation_ratio
    bpy.ops.object.modifier_apply(modifier=mod.name)
for image in bpy.data.images:
    if image.size[0]>2048 or image.size[1]>2048:
        ratio=min(2048/image.size[0],2048/image.size[1])
        image.scale(max(1,round(image.size[0]*ratio)),max(1,round(image.size[1]*ratio)))
        image.pack()
bpy.context.view_layer.update()
corners=[o.matrix_world @ Vector(c) for o in meshes for c in o.bound_box]
mins=[min(v[i] for v in corners) for i in range(3)]
maxs=[max(v[i] for v in corners) for i in range(3)]
print('HOUSE_STATS '+json.dumps({'before':before,'after':sum(len(o.data.polygons) for o in meshes),'min':mins,'max':maxs}))
os.makedirs(os.path.dirname(output),exist_ok=True)
bpy.ops.export_scene.gltf(filepath=output,export_format='GLB')
