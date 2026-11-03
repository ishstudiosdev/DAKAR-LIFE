import bpy,os,math
from mathutils import Vector
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));OUT=os.path.join(ROOT,'.local-data/vertex-pack')
bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.gltf(filepath=os.path.join(OUT,'female-rigged.glb'))
body=bpy.data.objects['MESH - Female Basemesh'];rig=body.parent
# clip triangles exactly on the garment boundaries, interpolating all rig data.
def garment(name,low,high,color,width):
 verts=[];faces=[];bindings=[]
 def cut(poly,axis,limit,sign):
  result=[]
  for a,b in zip(poly,poly[1:]+poly[:1]):
   da=sign*(a[0][axis]-limit);db=sign*(b[0][axis]-limit)
   if da>=0:result.append(a)
   if (da>=0)!=(db>=0):
    t=da/(da-db); weights={k:a[1].get(k,0)*(1-t)+b[1].get(k,0)*t for k in set(a[1])|set(b[1])};result.append((a[0].lerp(b[0],t),weights))
  return result
 body.data.calc_loop_triangles()
 for tri in body.data.loop_triangles:
  if body.data.materials[tri.material_index].name!='Body':continue
  poly=[(body.data.vertices[i].co.copy(),{i:1.0}) for i in tri.vertices]
  for axis,limit,sign in [(2,low,1),(2,high,-1),(0,-width,1),(0,width,-1)]:
   if poly:poly=cut(poly,axis,limit,sign)
  if len(poly)<3:continue
  start=len(verts)
  for co,weights in poly:
   normal=sum((body.data.vertices[i].normal*w for i,w in weights.items()),Vector()).normalized();verts.append(co+normal*.006);bindings.append(weights)
  for j in range(1,len(poly)-1):faces.append((start,start+j,start+j+1))
 mesh=bpy.data.meshes.new(name);mesh.from_pydata(verts,[],faces);mesh.update();obj=bpy.data.objects.new(name,mesh);bpy.context.scene.collection.objects.link(obj);obj.parent=rig;obj.matrix_world=body.matrix_world.copy()
 for p in mesh.polygons:p.use_smooth=True
 normals=[sum((body.data.vertices[i].normal*w for i,w in bindings[loop.vertex_index].items()),Vector()).normalized() for loop in mesh.loops]
 mesh.normals_split_custom_set(normals)
 mat=bpy.data.materials.new(name);mat.diffuse_color=(*color,1);mat.use_nodes=True;bs=mat.node_tree.nodes.get('Principled BSDF');bs.inputs['Base Color'].default_value=(*color,1);bs.inputs['Roughness'].default_value=.86;mesh.materials.append(mat)
 for group in body.vertex_groups:obj.vertex_groups.new(name=group.name)
 for j,weights in enumerate(bindings):
  influence={}
  for i,w in weights.items():
   for g in body.data.vertices[i].groups:influence[g.group]=influence.get(g.group,0)+w*g.weight
  for group,weight in sorted(influence.items(),key=lambda x:x[1],reverse=True)[:4]:
   if weight>0:obj.vertex_groups[group].add([j],weight,'REPLACE')
 obj.shape_key_add(name='Basis');basis=body.data.shape_keys.key_blocks[0]
 for src in list(body.data.shape_keys.key_blocks)[1:]:
  key=obj.shape_key_add(name=src.name,from_mix=False);key.value=0
  for j,weights in enumerate(bindings):key.data[j].co=verts[j]+sum(((src.data[i].co-basis.data[i].co)*w for i,w in weights.items()),Vector())
 mod=obj.modifiers.new('Skin','ARMATURE');mod.object=rig;print(name,len(verts),len(faces));return obj
# Separate fitted garments retain body deformation and clean boundaries.
garment('MariemeSalonTop',.94,1.40,(.23,.055,.12),.26)
garment('MariemeSalonTrousers',.11,.94,(.026,.032,.040),.28)
# Refit the project's existing authored sneakers to the Vertex foot shape.
from mathutils.kdtree import KDTree
foot=[v for v in body.data.vertices if v.co.z<.15];tree=KDTree(len(foot))
for i,v in enumerate(foot):tree.insert(v.co,i)
tree.balance()
source=os.path.join(ROOT,'art/characters/modular-shoes-working.blend')
with bpy.data.libraries.load(source,link=False) as (src,dst):
 dst.objects=[n for n in src.objects if n.startswith('Shoe_Sneaker') or n.startswith('Shoe_Lace')]
basis=body.data.shape_keys.key_blocks[0]
for obj in dst.objects:
 if not obj:continue
 bpy.context.scene.collection.objects.link(obj);world=obj.matrix_world.copy();obj.parent=None
 for v in obj.data.vertices:
  p=world@v.co;v.co=Vector((p.x*.90,p.y*.90+.035,p.z*.90+.003))
 obj.parent=rig;obj.matrix_world=body.matrix_world.copy()
 for mod in list(obj.modifiers):obj.modifiers.remove(mod)
 obj.vertex_groups.clear()
 for group in body.vertex_groups:obj.vertex_groups.new(name=group.name)
 bind=[foot[tree.find(v.co)[1]].index for v in obj.data.vertices]
 for j,i in enumerate(bind):
  for g in body.data.vertices[i].groups:
   if g.weight>0:obj.vertex_groups[g.group].add([j],g.weight,'REPLACE')
 obj.shape_key_add(name='Basis')
 for src in list(body.data.shape_keys.key_blocks)[1:]:
  key=obj.shape_key_add(name=src.name,from_mix=False);key.value=0
  for j,i in enumerate(bind):key.data[j].co=obj.data.vertices[j].co+src.data[i].co-basis.data[i].co
 mod=obj.modifiers.new('Vertex skin','ARMATURE');mod.object=rig
 obj.name='Marieme_'+obj.name
# Coiled strands around the bun break up the smooth sphere silhouette.
import bmesh
bm=bmesh.new()
for index in range(16):
 angle=2*math.pi*index/16;res=bmesh.ops.create_icosphere(bm,subdivisions=2,radius=1)
 for v in res['verts']:
  v.co=Vector((v.co.x*.025+math.cos(angle)*.041,v.co.y*.028+.130+math.sin(angle)*.018,v.co.z*.025+1.53+math.sin(angle)*.041))
res=bmesh.ops.create_icosphere(bm,subdivisions=2,radius=1)
for v in res['verts']:v.co=Vector((v.co.x*.045,v.co.y*.038+.125,v.co.z*.045+1.53))
mesh=bpy.data.meshes.new('Marieme bun');bm.to_mesh(mesh);bm.free();mesh.update();bun=bpy.data.objects.new('MariemeBun',mesh);bpy.context.scene.collection.objects.link(bun);bun.parent=rig;bun.matrix_world=body.matrix_world.copy()
for p in mesh.polygons:p.use_smooth=True
group=bun.vertex_groups.new(name='DEF-spine.006');group.add(list(range(len(mesh.vertices))),1,'REPLACE');mod=bun.modifiers.new('Head','ARMATURE');mod.object=rig
matbun=bpy.data.materials.new('Marieme hair');matbun.use_nodes=True;bs=matbun.node_tree.nodes.get('Principled BSDF');bs.inputs['Base Color'].default_value=(.009,.005,.003,1);bs.inputs['Roughness'].default_value=.85;mesh.materials.append(matbun)
mat=bpy.data.materials.get('Eyes')
for n in mat.node_tree.nodes:
 if n.type=='TEX_IMAGE' and n.image:n.image=bpy.data.images.load(os.path.join(OUT,'Eyes-brown.png'),check_existing=True)
bpy.ops.object.select_all(action='SELECT');bpy.context.view_layer.objects.active=body
bpy.ops.export_scene.gltf(filepath=os.path.join(OUT,'marieme-review.glb'),export_format='GLB',use_selection=True,export_animations=False,export_morph=True,export_morph_normal=False,export_morph_tangent=False,export_def_bones=False)
print('RESULT marieme fitted and brown eyes exported')






