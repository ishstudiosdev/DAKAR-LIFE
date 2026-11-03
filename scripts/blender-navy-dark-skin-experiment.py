import bpy,os
root=os.path.abspath('.local-data/vertex-pack')
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=os.path.join(root,'outfit-navy-moderate-skin-test.glb'))
for obj in bpy.context.scene.objects:
 if obj.type!='MESH' or not obj.name.startswith('MESH - Female Basemesh'): continue
 for mat in obj.data.materials:
  if not mat or not mat.use_nodes: continue
  filename='Body.png' if mat.name in ('Body','Outfit neckline skin') else 'Head.png' if mat.name=='Head' else None
  if filename:
   nodes=[n for n in mat.node_tree.nodes if n.type=='TEX_IMAGE']
   if not nodes: raise RuntimeError('Missing texture on '+mat.name)
   nodes[0].image=bpy.data.images.load(os.path.join(root,'skin-bake-dark-study',filename),check_existing=True)
bpy.ops.object.select_all(action='SELECT')
bpy.ops.export_scene.gltf(filepath=os.path.join(root,'outfit-navy-dark-skin-test.glb'),export_format='GLB',use_selection=True,export_animations=False,export_morph=False,export_def_bones=False)
