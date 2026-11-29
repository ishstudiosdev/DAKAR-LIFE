import bpy,os
bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.gltf(filepath=os.path.abspath('.local-data/vertex-pack/female-rigged.glb'));o=bpy.data.objects['MESH - Female Basemesh']
for side in [-1,1]:
 v=[p.co for p in o.data.vertices if p.co.z<.13 and p.co.x*side>0];print('FOOT',side,[(min(p[i] for p in v),max(p[i] for p in v)) for i in range(3)])
