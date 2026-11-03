import bpy,os
root=os.path.abspath('.local-data/vertex-pack')
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=os.path.join(root,'outfit-navy-neckline-moderate-test.glb'))
body=bpy.data.objects['MESH - Female Basemesh']
for mat in body.data.materials:
 if mat and mat.name=='Body':
  replacement=mat.copy();replacement.name='Outfit neckline skin';texture=next(n for n in replacement.node_tree.nodes if n.type=='TEX_IMAGE');texture.image=bpy.data.images.load(os.path.join(root,'skin-bake-study/Body.png'),check_existing=True);body.data.materials.append(replacement);break
else:raise RuntimeError('Body material missing')
idx=len(body.data.materials)-1
for p in body.data.polygons:
 if body.data.materials[p.material_index].name=='Body' and all(body.data.vertices[i].co.z>1.18 for i in p.vertices):p.material_index=idx
bpy.ops.object.select_all(action='SELECT')
bpy.ops.export_scene.gltf(filepath=os.path.join(root,'outfit-navy-moderate-skin-test.glb'),export_format='GLB',use_selection=True,export_animations=False,export_morph=False,export_def_bones=False)

