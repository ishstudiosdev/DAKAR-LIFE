"""Make a separate, decimated fitting study; leave the source GLB intact."""
import bpy,os
source='C:/Users/ISH/Downloads/Meshy_AI_senegalese_shopkeeper_1029062513_image-to-3d-texture.glb'
out=os.path.abspath('.local-data/vertex-pack/meshy-senegal-dress-optimized.glb')
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=source)
for obj in [o for o in bpy.context.scene.objects if o.type=='MESH']:
    bpy.context.view_layer.objects.active=obj;obj.select_set(True)
    mod=obj.modifiers.new('Study triangle reduction','DECIMATE');mod.ratio=.02
    bpy.ops.object.modifier_apply(modifier=mod.name)
    print('DRESS_OPTIMIZED',len(obj.data.vertices),len(obj.data.polygons))
bpy.ops.object.select_all(action='SELECT')
bpy.ops.export_scene.gltf(filepath=out,export_format='GLB',use_selection=True,export_animations=False)
print('DRESS_STUDY_EXPORT',out,os.path.getsize(out))
