import bpy,os
bpy.ops.wm.open_mainfile(filepath=os.path.abspath('.local-data/vertex-pack/meshy-hair-clean.blend'))
for m in bpy.data.materials:
 if m.use_nodes:
  for n in m.node_tree.nodes:
   if n.type=='TEX_IMAGE':print('IMG',n.name,n.image.name if n.image else None,[(l.to_node.name,l.to_socket.name) for l in n.outputs[0].links])
