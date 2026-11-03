import bpy,os,math
from mathutils import Vector
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));OUT=os.path.join(ROOT,'.local-data/vertex-pack')
bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.gltf(filepath=os.path.join(OUT,'female-rigged.glb'))
body=bpy.data.objects['MESH - Female Basemesh'];rig=body.parent
# The full-length skirt hides the covered legs. Mask those underlying body
# triangles to prevent skin poking through during walking, without changing
# the shared player mesh or hiding hands, ankles, or shoes.
hidden=bpy.data.materials.new('Fatou covered legs');hidden.use_nodes=True
bs=hidden.node_tree.nodes.get('Principled BSDF');bs.inputs['Alpha'].default_value=0
hidden.surface_render_method='DITHERED';body.data.materials.append(hidden);hidden_index=len(body.data.materials)-1
leg_groups={g.index for g in body.vertex_groups if g.name.startswith(('DEF-thigh.','DEF-shin.'))}
def leg_weight(v):return sum(g.weight for g in v.groups if g.group in leg_groups)
masked=0
mask_min=float(os.environ.get('FATOU_LEG_MASK_MIN','.30'))
for poly in body.data.polygons:
 vertices=[body.data.vertices[i] for i in poly.vertices]
 if body.data.materials[poly.material_index].name=='Body' and all(mask_min<v.co.z<.91 and leg_weight(v)>.48 for v in vertices):
  poly.material_index=hidden_index;masked+=1
print('Masked skirt-covered leg triangles:',masked)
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
  if body.data.materials[tri.material_index].name not in ('Body','Fatou covered legs'):continue
  poly=[(body.data.vertices[i].co.copy(),{i:1.0}) for i in tri.vertices]
  for axis,limit,sign in [(2,low,1),(2,high,-1),(0,-width,1),(0,width,-1)]:
   if poly:poly=cut(poly,axis,limit,sign)
  if len(poly)<3:continue
  start=len(verts)
  for co,weights in poly:
   normal=sum((body.data.vertices[i].normal*w for i,w in weights.items()),Vector()).normalized();verts.append(co+normal*(.018 if name=='FatouFittedBelt' else .006));bindings.append(weights)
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
garment('FatouMarketTop',.75,1.39,(.025,.19,.16),.29)
garment('FatouFittedBelt',.975,1.045,(.58,.34,.10),.28)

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
# Prototype adaptation: retain the authored dress silhouette and wrap,
# transfer weights and local morph offsets to the nearest new body surface.
from mathutils.kdtree import KDTree
allverts=list(body.data.vertices);kd=KDTree(len(allverts))
for i,v in enumerate(allverts):kd.insert(v.co,i)
kd.balance();basis=body.data.shape_keys.key_blocks[0]
source=os.path.join(ROOT,'art/characters/fatou-outfit-working.blend')
with bpy.data.libraries.load(source,link=False) as (src,dst):
 dst.objects=[n for n in src.objects if n in ['Fatou_FlaredDress','Fatou_DressHem','Fatou_Headwrap','Fatou_WrapFold','Fatou_WrapKnot']]
for obj in dst.objects:
 if not obj:continue
 bpy.context.scene.collection.objects.link(obj);world=obj.matrix_world.copy();obj.parent=None
 for v in obj.data.vertices:
  p=world@v.co
  if 'wrap' in obj.name.lower():p=Vector((p.x*1.12,p.y*1.12+.01,p.z+(-.020 if obj.name=='Fatou_WrapKnot' else .055)))
  else:
   waist=max(0,min(1,(p.z-.72)/.28));flare=(1.12+.38*waist)*float(os.environ.get('FATOU_SKIRT_WIDTH','1'));back=.045*waist if p.y>0 else 0;p=Vector((p.x*flare,p.y*flare+back,p.z-.02))
  v.co=p
 obj.parent=rig;obj.matrix_world=body.matrix_world.copy()
 for mod in list(obj.modifiers):obj.modifiers.remove(mod)
 obj.vertex_groups.clear()
 for group in body.vertex_groups:obj.vertex_groups.new(name=group.name)
 bind=[kd.find(v.co)[1] for v in obj.data.vertices]
 for j,i in enumerate(bind):
  if 'wrap' in obj.name.lower():obj.vertex_groups['DEF-spine.006'].add([j],1,'REPLACE')
  elif obj.name in ['Fatou_FlaredDress','Fatou_DressHem']:
   # Continuous weights around the circumference prevent separate leg panels tearing apart.
   p=obj.data.vertices[j].co; t=max(0,min(1,(.92-p.z)/.70)); leg=.22*t; left=max(0,min(1,.5+p.x/.30));
   obj.vertex_groups['DEF-spine'].add([j],1-leg,'REPLACE')
   obj.vertex_groups['DEF-thigh.L'].add([j],leg*left,'REPLACE')
   obj.vertex_groups['DEF-thigh.R'].add([j],leg*(1-left),'REPLACE')
  else:
   for g in body.data.vertices[i].groups:
    if g.weight>0:obj.vertex_groups[g.group].add([j],g.weight,'REPLACE')
 obj.shape_key_add(name='Basis')
 for src in list(body.data.shape_keys.key_blocks)[1:]:
  key=obj.shape_key_add(name=src.name,from_mix=False);key.value=0
  for j,i in enumerate(bind):
   if obj.name in ['Fatou_FlaredDress','Fatou_DressHem']:
    anchor=kd.find(Vector((obj.data.vertices[j].co.x*.35,0,.95)))[1];delta=src.data[anchor].co-basis.data[anchor].co
    key.data[j].co=obj.data.vertices[j].co+delta
   else:key.data[j].co=obj.data.vertices[j].co+src.data[i].co-basis.data[i].co
 mod=obj.modifiers.new('Vertex skin','ARMATURE');mod.object=rig
# Optional hijab study: open around the face, with a drape over the shoulders.
# The player and Fatou's default wrap remain separate options.
import math
from mathutils.bvhtree import BVHTree
# Project the lower cloth outside the real upper body instead of assuming the
# shoulder follows an ellipse. Exclude face and limbs below the shoulder.
body.data.calc_loop_triangles()
shoulder_faces=[tuple(tri.vertices) for tri in body.data.loop_triangles
 if all(1.23<body.data.vertices[i].co.z<1.42 for i in tri.vertices)]
shoulder_bvh=BVHTree.FromPolygons([v.co for v in body.data.vertices],shoulder_faces,all_triangles=True)
shirt=bpy.data.objects['FatouMarketTop'];shirt.data.calc_loop_triangles()
shirt_bvh=BVHTree.FromPolygons([v.co for v in shirt.data.vertices],
 [tuple(tri.vertices) for tri in shirt.data.loop_triangles],all_triangles=True)
verts=[];faces=[];segments=160;rows=80
for row in range(rows+1):
 t=row/rows;z=1.68-.43*t
 if t<.18:
  q=t/.18;rx=.025+.100*math.sqrt(q);ry=.025+.090*math.sqrt(q)
 else:
  q=(t-.18)/.82;rx=.125+.055*max(0,(q-.40)/.60);ry=.115+.040*max(0,(q-.47)/.53)
 for i in range(segments+1):
  # Each row follows the face opening exactly instead of cutting whole quads,
  # which produced a visibly jagged edge in the earlier study.
  face=1-((z-1.485)/.105)**2;opening=.96*math.sqrt(max(0,face))
  angle=opening+(2*math.pi-2*opening)*i/segments
  lower=max(0,(t-.4)/.6)
  # Flare over the shoulders but hang close to the chest and neck in front.
  side=abs(math.sin(angle))**3
  local_rx=rx+.06*side*lower
  fold=1+.035*math.sin(angle*7+z*18)*lower
  # Let the cloth fall lower at the front and back than at the shoulders,
  # creating a softer drape instead of a horizontal cone-shaped hem.
  fall=.075*max(0,(t-.56)/.44)**2*abs(math.cos(angle))
  # Shoulder clearance is directional: expanding only x leaves the front and
  # back of the deltoid exposed. Add depth around the sides as well.
  local_ry=ry+.07*side*lower
  p=Vector((local_rx*math.sin(angle)*fold,.005-local_ry*math.cos(angle)*fold,z-fall))
  if 1.23<p.z<1.42 and lower>0:
   direction=Vector((p.x,p.y-.005,0)).normalized()
   hits=[tree.ray_cast(Vector((0,.005,p.z)),direction,1) for tree in (shoulder_bvh,shirt_bvh)]
   distances=[hit[3] for hit in hits if hit[0] is not None]
   if distances:
    radius=Vector((p.x,p.y-.005,0)).length;distance=max(distances)
    if radius<distance+.012:p.x=direction.x*(distance+.012);p.y=.005+direction.y*(distance+.012)
  verts.append(p)
for row in range(rows):
 t=(row+.5)/rows
 for i in range(segments):
  a=row*(segments+1)+i;faces.append((a,a+1,a+segments+2,a+segments+1))
mesh=bpy.data.meshes.new('Hijab cloth');mesh.from_pydata(verts,[],faces);mesh.update();hood=bpy.data.objects.new('FatouHijab',mesh);bpy.context.scene.collection.objects.link(hood);hood.parent=rig;hood.matrix_world=body.matrix_world.copy()
for p in mesh.polygons:p.use_smooth=True
mat=bpy.data.materials.new('Hijab cloth');mat.use_nodes=True;bs=mat.node_tree.nodes.get('Principled BSDF');bs.inputs['Base Color'].default_value=(.12,.06,.10,1);bs.inputs['Roughness'].default_value=.96;mat.surface_render_method='DITHERED';bs.inputs['Alpha'].default_value=1;mesh.materials.append(mat)
for name in ['DEF-spine.006','DEF-spine.003']:hood.vertex_groups.new(name=name)
for i,v in enumerate(mesh.vertices):
 neck=max(0,min(1,(1.40-v.co.z)/.12));hood.vertex_groups['DEF-spine.006'].add([i],1-neck,'REPLACE')
 if neck:hood.vertex_groups['DEF-spine.003'].add([i],neck,'REPLACE')
hood.shape_key_add(name='Basis');bind=[kd.find(Vector((v.co.x*.65,v.co.y*.65,max(1.46,v.co.z))))[1] for v in mesh.vertices]
for src in list(body.data.shape_keys.key_blocks)[1:]:
 key=hood.shape_key_add(name=src.name,from_mix=False);key.value=0
 for i,j in enumerate(bind):key.data[i].co=mesh.vertices[i].co+src.data[j].co-basis.data[j].co
mod=hood.modifiers.new('Head and shoulders','ARMATURE');mod.object=rig
mat=bpy.data.materials.get('Eyes')
for n in mat.node_tree.nodes:
 if n.type=='TEX_IMAGE' and n.image:n.image=bpy.data.images.load(os.path.join(OUT,'Eyes-brown.png'),check_existing=True)
bpy.ops.object.select_all(action='SELECT');bpy.context.view_layer.objects.active=body
bpy.ops.export_scene.gltf(filepath=os.path.join(OUT,os.environ.get('FATOU_REVIEW_OUTPUT','fatou-review.glb')),export_format='GLB',use_selection=True,export_animations=False,export_morph=True,export_morph_normal=False,export_morph_tangent=False,export_def_bones=False)
print('RESULT Fatou fitting draft exported')



















