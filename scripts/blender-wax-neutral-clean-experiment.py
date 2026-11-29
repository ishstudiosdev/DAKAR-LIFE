import bpy, os
root=os.path.abspath('.local-data/vertex-pack')
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=os.path.join(root,'outfit-wax-optimized.glb'))
meshes=[o for o in bpy.context.scene.objects if o.type=='MESH']
if not meshes or not meshes[0].data.uv_layers: raise RuntimeError('Source UV is missing')
for obj in meshes:
 for mat in obj.data.materials:
  if not mat or not mat.use_nodes: continue
  bs=next((n for n in mat.node_tree.nodes if n.type=='BSDF_PRINCIPLED'),None)
  if not bs:raise RuntimeError('Expected principled garment material')
  socket=bs.inputs['Base Color']
  for link in list(socket.links):mat.node_tree.links.remove(link)
  socket.default_value=(.8,.8,.8,1)
  normal=bs.inputs['Normal']
  for link in list(normal.links):mat.node_tree.links.remove(link)
bpy.ops.object.select_all(action='SELECT')
out=os.path.join(root,'outfit-wax-neutral-clean-test.glb')
bpy.ops.export_scene.gltf(filepath=out,export_format='GLB',use_selection=True,export_animations=False)
print('EXPORTED',out,os.path.getsize(out))
