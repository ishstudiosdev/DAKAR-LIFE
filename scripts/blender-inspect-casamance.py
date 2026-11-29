"""Read-only source intake: audit and render a separate imported FBX copy."""
import bpy,bmesh,json,hashlib,os,shutil
from mathutils import Vector

ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
INPUT='C:/Users/ISH/Downloads/DK LIFE/source/casamance.fbx'
OUT=os.path.join(ROOT,'art/characters/casamance-intake')

def bounds(objects):
 bpy.context.view_layer.update();points=[]
 for obj in objects:
  points.extend(obj.matrix_world@Vector(p) for p in obj.bound_box)
 return {'min':[min(p[i] for p in points) for i in range(3)],'max':[max(p[i] for p in points) for i in range(3)]}

def main():
 os.makedirs(OUT,exist_ok=True)
 digest=hashlib.sha256(open(INPUT,'rb').read()).hexdigest()
 copy=os.path.join(OUT,'casamance-source.fbx')
 if not os.path.exists(copy):shutil.copy2(INPUT,copy)
 assert hashlib.sha256(open(copy,'rb').read()).hexdigest()==digest
 for obj in list(bpy.data.objects):bpy.data.objects.remove(obj,do_unlink=True)
 bpy.ops.import_scene.fbx(filepath=copy,use_image_search=False)
 bpy.context.view_layer.update()
 meshes=[o for o in bpy.data.objects if o.type=='MESH'];rigs=[o for o in bpy.data.objects if o.type=='ARMATURE']
 report={'blender':bpy.app.version_string,'sourceSha256':digest,'sourceBytes':os.path.getsize(INPUT),'sourceUnchanged':True,'meshes':[],'rigs':[],'images':[],'materials':[],'actions':[]}
 for obj in meshes:
  mesh=obj.data;mesh.calc_loop_triangles();bm=bmesh.new();bm.from_mesh(mesh)
  counts={str(i):sum(p.material_index==i for p in mesh.polygons) for i in range(len(mesh.materials))}
  entry={'name':obj.name,'parent':obj.parent.name if obj.parent else None,'vertices':len(mesh.vertices),'polygons':len(mesh.polygons),'triangles':len(mesh.loop_triangles),'quads':sum(len(p.vertices)==4 for p in mesh.polygons),'bounds':bounds([obj]),'uvLayers':[u.name for u in mesh.uv_layers],'materials':[m.name if m else None for m in mesh.materials],'materialFaceCounts':counts,'shapeKeys':[k.name for k in mesh.shape_keys.key_blocks] if mesh.shape_keys else [],'modifiers':[{'type':m.type,'object':getattr(getattr(m,'object',None),'name',None)} for m in obj.modifiers],'vertexGroups':[g.name for g in obj.vertex_groups],'unweighted':sum(not any(g.weight>1e-6 for g in v.groups) for v in mesh.vertices),'maxInfluences':max((sum(g.weight>1e-6 for g in v.groups) for v in mesh.vertices),default=0),'boundaryEdges':sum(e.is_boundary for e in bm.edges),'nonManifoldEdges':sum(not e.is_manifold for e in bm.edges)}
  bmesh.ops.remove_doubles(bm,verts=list(bm.verts),dist=1e-5)
  entry['weldedBoundaryEdges']=sum(e.is_boundary for e in bm.edges);entry['weldedNonManifoldEdges']=sum(not e.is_manifold for e in bm.edges);bm.free()
  report['meshes'].append(entry)
 for obj in rigs:
  report['rigs'].append({'name':obj.name,'bones':[b.name for b in obj.data.bones],'deformBones':[b.name for b in obj.data.bones if b.use_deform]})
 for image in bpy.data.images:
  if image.type!='IMAGE':continue
  report['images'].append({'name':image.name,'size':list(image.size),'channels':image.channels,'packed':bool(image.packed_file),'hasData':image.has_data,'path':image.filepath})
  if image.has_data and not image.packed_file:image.pack()
 for mat in bpy.data.materials:
  nodes=mat.node_tree.nodes if mat.node_tree else []
  report['materials'].append({'name':mat.name,'color':list(mat.diffuse_color),'textures':[{'node':n.name,'image':n.image.name if n.image else None} for n in nodes if n.type=='TEX_IMAGE'],'links':[{'from':l.from_node.name+':'+l.from_socket.name,'to':l.to_node.name+':'+l.to_socket.name} for l in mat.node_tree.links] if mat.node_tree else []})
 for action in bpy.data.actions:
  action.use_fake_user=True;report['actions'].append({'name':action.name,'range':list(action.frame_range),'slots':len(action.slots)})
 report['bounds']=bounds(meshes)
 with open(os.path.join(OUT,'audit.json'),'w') as f:json.dump(report,f,indent=2)
 bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT,'casamance-inspected.blend'))
 assert hashlib.sha256(open(INPUT,'rb').read()).hexdigest()==digest
 print('RESULT '+json.dumps({'meshCount':len(meshes),'rigCount':len(rigs),'images':report['images'],'meshes':[{'name':m['name'],'triangles':m['triangles'],'bounds':m['bounds'],'materials':m['materials'],'shapeKeys':m['shapeKeys'],'unweighted':m['unweighted']} for m in report['meshes']],'actions':report['actions']}))

if __name__=='__main__':main()
