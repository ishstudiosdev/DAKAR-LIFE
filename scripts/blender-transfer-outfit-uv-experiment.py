import bpy,os
root=os.path.abspath('.local-data/vertex-pack')
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=os.path.join(root,'outfit-navy-optimized.glb'))
source=next(o for o in bpy.context.scene.objects if o.type=='MESH')
old=set(bpy.context.scene.objects)
bpy.ops.import_scene.gltf(filepath=os.path.join(root,'outfit-navy-untextured-optimized.glb'))
target=next(o for o in bpy.context.scene.objects if o.type=='MESH' and o not in old)
if not source.data.uv_layers:raise RuntimeError('Textured source has no UV map')
if not target.data.uv_layers: target.data.uv_layers.new(name='Transferred UV')
mod=target.modifiers.new('Transfer source UV','DATA_TRANSFER');mod.object=source;mod.use_loop_data=True;mod.data_types_loops={'UV'};mod.loop_mapping='POLYINTERP_NEAREST';mod.layers_uv_select_src=source.data.uv_layers.active.name;mod.layers_uv_select_dst=target.data.uv_layers.active.name
bpy.ops.object.select_all(action='DESELECT');target.select_set(True);bpy.context.view_layer.objects.active=target;bpy.ops.object.modifier_apply(modifier=mod.name)
target.data.materials.clear()
for mat in source.data.materials:target.data.materials.append(mat)
for p in target.data.polygons:p.material_index=0
bpy.ops.export_scene.gltf(filepath=os.path.join(root,'outfit-navy-untextured-uv-test.glb'),export_format='GLB',use_selection=True,export_animations=False)
print('UV_RANGE', min(u.uv.x for u in target.data.uv_layers.active.data),max(u.uv.x for u in target.data.uv_layers.active.data))


