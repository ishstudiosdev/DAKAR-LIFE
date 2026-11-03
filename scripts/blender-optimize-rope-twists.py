import bpy,os
source='C:/Users/ISH/Downloads/Meshy_AI_jumbo_rope_twists_hai_1029110319_image-to-3d-texture.glb'
out=os.path.abspath('.local-data/vertex-pack/meshy-rope-twists-optimized.glb')
bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.gltf(filepath=source)
for o in [o for o in bpy.context.scene.objects if o.type=='MESH']:
 bpy.context.view_layer.objects.active=o;o.select_set(True)
 print('AFRO_ORIGINAL',len(o.data.vertices),len(o.data.polygons),flush=True)
 mod=o.modifiers.new('Game preview reduction','DECIMATE');mod.ratio=.025;bpy.ops.object.modifier_apply(modifier=mod.name)
 print('AFRO_REDUCED',len(o.data.vertices),len(o.data.polygons),flush=True)
for img in bpy.data.images:
 if img.size[0]>2048 or img.size[1]>2048:img.scale(2048,2048)
bpy.ops.object.select_all(action='SELECT');bpy.ops.export_scene.gltf(filepath=out,export_format='GLB',use_selection=True,export_animations=False)
print('AFRO_EXPORT',out,os.path.getsize(out),flush=True)
