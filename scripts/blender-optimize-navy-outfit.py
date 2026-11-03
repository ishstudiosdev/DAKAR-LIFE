import bpy,os
source='C:/Users/ISH/Downloads/Meshy_AI_navy_tank_and_joggers_1029192005_image-to-3d-texture.glb';out=os.path.abspath('.local-data/vertex-pack')
bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.gltf(filepath=source)
o=next(o for o in bpy.data.objects if o.type=='MESH');bpy.context.view_layer.objects.active=o;o.select_set(True);mod=o.modifiers.new('Game fitting reduction','DECIMATE');mod.ratio=.12;bpy.ops.object.modifier_apply(modifier=mod.name)
for img in bpy.data.images:
 if img.size[0]>2048:img.scale(2048,2048)
bpy.ops.object.select_all(action='SELECT');target=os.path.join(out,'outfit-navy-optimized.glb');bpy.ops.export_scene.gltf(filepath=target,export_format='GLB',use_selection=True,export_animations=False);print('OUTFIT',len(o.data.polygons),os.path.getsize(target))
