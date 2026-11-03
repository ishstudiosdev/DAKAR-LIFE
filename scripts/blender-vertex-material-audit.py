import bpy,json,os
bpy.ops.wm.open_mainfile(filepath='C:/Users/ISH/Downloads/DK LIFE/NEW PACK/customisable female basemesh v2.1.blend',use_scripts=False)
out={}
for m in bpy.data.materials:
 if m.name not in ['Body','Head','Eyes','Fake Eye Shine']:continue
 out[m.name]=[{'name':n.name,'type':n.type,'image':getattr(getattr(n,'image',None),'name',None),'inputs':{s.name:str(s.default_value) for s in n.inputs if hasattr(s,'default_value') and not s.is_linked},'links':[(l.from_node.name,l.from_socket.name,l.to_socket.name) for s in n.inputs for l in s.links]} for n in m.node_tree.nodes]
open(os.path.join(os.path.dirname(os.path.dirname(__file__)),'.local-data/vertex-pack/materials.json'),'w').write(json.dumps(out,indent=2))
print('RESULT materials saved')
