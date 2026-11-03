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
# Merge the exposed skin and neckline onto one material to remove the material boundary.
for obj in bpy.context.scene.objects:
 if obj.type=='MESH' and obj.name.startswith('MESH - Female Basemesh'):
  body_index=next((i for i,m in enumerate(obj.data.materials) if m and m.name=='Body'),None)
  neckline_index=next((i for i,m in enumerate(obj.data.materials) if m and m.name=='Outfit neckline skin'),None)
  if body_index is None or neckline_index is None: raise RuntimeError('Missing body or neckline material')
  for poly in obj.data.polygons:
   if poly.material_index==neckline_index: poly.material_index=body_index
bpy.ops.object.select_all(action='SELECT')
bpy.ops.export_scene.gltf(filepath=os.path.join(root,'outfit-navy-dark-skin-merged-test.glb'),export_format='GLB',use_selection=True,export_animations=False,export_morph=False,export_def_bones=False)
