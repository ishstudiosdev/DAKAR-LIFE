"""Create a reversible, local fitting study for the supplied Meshy outfit."""
import bpy,bmesh,os,math
from mathutils import Vector
from mathutils.kdtree import KDTree
out=os.path.abspath('.local-data/vertex-pack')
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=os.path.join(out,'female-rigged.glb'))
body=bpy.data.objects['MESH - Female Basemesh'];rig=body.parent
for o in bpy.data.objects:
 if o.name=='StarterAfro':o.hide_render=True;o.hide_set(True)
 if o.name=='MeshyCornrows':o.hide_render=False;o.hide_set(False)
original=set(bpy.data.objects)
bpy.ops.import_scene.gltf(filepath=os.path.join(out,'meshy-senegal-dress-optimized.glb'))
parts=[o for o in bpy.data.objects if o not in original and o.type=='MESH']
assert len(parts)==1
dress=parts[0];dress.name='MeshySenegalDressStudy'
# The exported Meshy model splits vertices along face/UV boundaries. Weld
# coincident points while preserving loop UVs so adjacent faces share weights.
bm=bmesh.new();bm.from_mesh(dress.data)
before=len(bm.verts);bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=float(os.environ.get('DRESS_STUDY_WELD','.00001')))
print('DRESS_WELDED',before,len(bm.verts));bm.to_mesh(dress.data);bm.free();dress.data.update()
# Input is centered and spans 1.906 Blender units; align the dress and wrap
# with the 1.625 m Vertex character. This first fit must be reviewed visually.
matrix=dress.matrix_world.copy()
for v in dress.data.vertices:
 p=matrix@v.co
 # The separate floating headwrap starts above the empty gap at z=0.66 in
 # the source. Move only that component up, leaving the dress in place.
 wrap=p.z>.66
 v.co=Vector((p.x*.84,p.y*.84+(.025 if wrap else 0),p.z*.84+.81+(.13 if wrap else 0)))
# Remove the generated hanging ruffle geometry; fit plain sleeves separately.
bm=bmesh.new();bm.from_mesh(dress.data)
remove=[f for f in bm.faces if abs(f.calc_center_median().x)>.125 and .80<f.calc_center_median().z<1.34]
bmesh.ops.delete(bm,geom=remove,context='FACES');bm.to_mesh(dress.data);bm.free();dress.data.update()
dress.parent=rig;dress.matrix_world=body.matrix_world.copy()
tree=KDTree(len(body.data.vertices))
for v in body.data.vertices:tree.insert(v.co,v.index)
tree.balance()
for group in body.vertex_groups:dress.vertex_groups.new(name=group.name)
for v in dress.data.vertices:
 if v.co.z>1.49:
  dress.vertex_groups['DEF-spine.006'].add([v.index],1,'REPLACE');continue
 if v.co.z<.94 and not (abs(v.co.x)>.22 and v.co.z>.82):
  # A long continuous skirt cannot follow alternating legs vertex by vertex:
  # that splits its folds. Keep most weight on the pelvis with a modest,
  # smoothly blended influence from each thigh.
  t=max(0,min(1,(.94-v.co.z)/.72));leg=.16*t;left=max(0,min(1,.5+v.co.x/.34))
  dress.vertex_groups['DEF-spine'].add([v.index],1-leg,'REPLACE')
  dress.vertex_groups['DEF-thigh.L'].add([v.index],leg*left,'REPLACE')
  dress.vertex_groups['DEF-thigh.R'].add([v.index],leg*(1-left),'REPLACE');continue
 candidates=tree.find_n(v.co,12);weights={};arm_weights={}
 for _,index,distance in candidates:
  factor=1/max(distance,.005)**2
  for g in body.data.vertices[index].groups:
   name=body.vertex_groups[g.group].name
   # Wide ruffles are closer to the hips than the forearm; constrain their
   # weights to the corresponding arm rather than splitting them across bones.
   weights[g.group]=weights.get(g.group,0)+factor*g.weight
   if any(n in name for n in ('upper_arm','forearm','shoulder')) and not ((v.co.x>0 and name.endswith('.R')) or (v.co.x<0 and name.endswith('.L'))):
    arm_weights[g.group]=arm_weights.get(g.group,0)+factor*g.weight
 # Smoothly transition from body to sleeve influences at the armhole.
 if v.co.z>.82 and arm_weights:
  blend=max(0,min(1,(abs(v.co.x)-.16)/.12));blend=blend*blend*(3-2*blend)
  # Use one consistent upper-arm anchor throughout the ruffles. The loose
  # cloth should not inherit rapid nearest-point changes between forearm and
  # torso across adjacent folds.
  anchor=dress.vertex_groups['DEF-upper_arm.L' if v.co.x>0 else 'DEF-upper_arm.R'].index
  base_total=sum(weights.values())
  weights={i:(1-blend)*weights.get(i,0)/base_total+(blend if i==anchor else 0) for i in set(weights)|{anchor}}
 top=sorted(weights.items(),key=lambda item:item[1],reverse=True)[:4];total=sum(w for _,w in top)
 if total:
  for group,weight in top:dress.vertex_groups[group].add([v.index],weight/total,'REPLACE')
 else:
  fallback=('DEF-upper_arm.L' if v.co.x>0 else 'DEF-upper_arm.R') if abs(v.co.x)>.22 and v.co.z>.82 else 'DEF-spine'
  dress.vertex_groups[fallback].add([v.index],1,'REPLACE')
# Smooth discontinuous transferred weights over sleeve mesh edges. This keeps
# adjacent ruffle vertices from being pulled apart by different arm bones.
adj=[[] for _ in dress.data.vertices]
for edge in dress.data.edges:
 a,b=edge.vertices;adj[a].append(b);adj[b].append(a)
for iteration in range(2):
 values=[{g.group:g.weight for g in v.groups} for v in dress.data.vertices]
 updates=[]
 for v in dress.data.vertices:
  if not (.86<v.co.z<1.37 and .16<abs(v.co.x)<.48) or not adj[v.index]:continue
  merged={k:w*.5 for k,w in values[v.index].items()}
  for neighbor in adj[v.index]:
   for k,w in values[neighbor].items():merged[k]=merged.get(k,0)+.5*w/len(adj[v.index])
  top=sorted(merged.items(),key=lambda item:item[1],reverse=True)[:4];total=sum(w for _,w in top)
  if total:updates.append((v.index,[(k,w/total) for k,w in top],list(values[v.index])))
 for index,new,old in updates:
  for k in old:dress.vertex_groups[k].remove([index])
  for k,w in new:dress.vertex_groups[k].add([index],w,'REPLACE')
mod=dress.modifiers.new('Vertex study rig','ARMATURE');mod.object=rig
# Add an underlying fitted sleeve lining where the generated ruffles have
# holes. It follows the actual arm weights and sits just outside the skin.
arm_ids={g.index for g in body.vertex_groups if 'upper_arm' in g.name or 'forearm' in g.name}
body.data.calc_loop_triangles();vertices=[];faces=[];bindings=[]
for tri in body.data.loop_triangles:
 vs=[body.data.vertices[i] for i in tri.vertices]
 if body.data.materials[tri.material_index].name!='Body':continue
 if not all(.80<v.co.z<1.34 and sum(g.weight for g in v.groups if g.group in arm_ids)>.50 and abs(v.co.x)>.16 for v in vs):continue
 first=len(vertices)
 for v in vs:vertices.append(v.co+v.normal*.008);bindings.append(v.index)
 faces.append((first,first+1,first+2))
lining_mesh=bpy.data.meshes.new('Sleeve lining study');lining_mesh.from_pydata(vertices,[],faces);lining_mesh.update()
lining=bpy.data.objects.new('Sleeve lining study',lining_mesh);bpy.context.scene.collection.objects.link(lining);lining.parent=rig;lining.matrix_world=body.matrix_world.copy()
mat=bpy.data.materials.new('Sleeve lining green');mat.use_nodes=True;mat.node_tree.nodes.get('Principled BSDF').inputs['Base Color'].default_value=(.25,.31,.025,1);mat.node_tree.nodes.get('Principled BSDF').inputs['Roughness'].default_value=1;lining_mesh.materials.append(mat)
for group in body.vertex_groups:lining.vertex_groups.new(name=group.name)
for i,index in enumerate(bindings):
 for g in body.data.vertices[index].groups:
  if g.weight>0:lining.vertex_groups[g.group].add([i],g.weight,'REPLACE')
skin=lining.modifiers.new('Lining skin','ARMATURE');skin.object=rig
for face in lining_mesh.polygons:face.use_smooth=True
print('SLEEVE_LINING',len(vertices),len(faces))
# Close only the two cut-out side regions. These cloth panels bridge the
# garment's front/back edges; they do not duplicate or inflate the body.
edge_samples=[v.co.copy() for v in dress.data.vertices if .095<abs(v.co.x)<.132 and .76<v.co.z<1.36]
pv=[];pf=[]
rows=42;cols=20
for sign in (-1,1):
 start=len(pv)
 for j in range(rows+1):
  z=.785+(.555*j/rows)
  samples=[p for p in edge_samples if p.x*sign>0 and abs(p.z-z)<.025]
  if len(samples)<4:samples=sorted([p for p in edge_samples if p.x*sign>0],key=lambda p:abs(p.z-z))[:30]
  ys=sorted(p.y for p in samples)
  front=ys[max(0,int(len(ys)*.04))]-.003
  back=ys[min(len(ys)-1,int(len(ys)*.96))]+.003
  # Modest cloth curvature between seams, wider over the hip than the waist.
  width=.126-.035*math.exp(-((z-1.055)/.11)**2)
  for k in range(cols+1):
   t=k/cols
   pv.append((sign*(width-.008+.008*math.sin(math.pi*t)),front+(back-front)*t,z))
 for j in range(rows):
  for k in range(cols):
   a=start+j*(cols+1)+k
   face=(a,a+1,a+cols+2,a+cols+1)
   pf.append(face if sign>0 else tuple(reversed(face)))
pm=bpy.data.meshes.new('Local green side panels');pm.from_pydata(pv,[],pf);pm.update()
panel=bpy.data.objects.new('Local green side panels',pm);bpy.context.scene.collection.objects.link(panel);panel.parent=rig;panel.matrix_world=body.matrix_world.copy();pm.materials.append(mat)
for group in body.vertex_groups:panel.vertex_groups.new(name=group.name)
for v in pm.vertices:
 # Match the adjoining dress, without borrowing sleeve/arm motion.
 if v.co.z<.94:weights={'DEF-spine':1}
 else:
  weights={}
  for _,idx,dist in tree.find_n(v.co,8):
   for g in body.data.vertices[idx].groups:
    name=body.vertex_groups[g.group].name
    if 'spine' in name:weights[name]=weights.get(name,0)+g.weight/max(.005,dist)**2
  if not weights:weights={'DEF-spine':1}
 total=sum(weights.values())
 for name,w in weights.items():panel.vertex_groups[name].add([v.index],w/total,'REPLACE')
for f in pm.polygons:f.use_smooth=True
pmat=panel.modifiers.new('Panel skin','ARMATURE');pmat.object=rig
# Suppress only fully covered torso/leg faces; preserve head, arms and hands.
hidden=bpy.data.materials.new('Study covered body');hidden.use_nodes=True
hidden.node_tree.nodes.get('Principled BSDF').inputs['Alpha'].default_value=0;hidden.surface_render_method='DITHERED';body.data.materials.append(hidden)
arm={g.index for g in body.vertex_groups if any(s in g.name for s in ('upper_arm','forearm','hand','finger','thumb','palm','f_'))}
count=0
for poly in body.data.polygons:
 vs=[body.data.vertices[i] for i in poly.vertices]
 if body.data.materials[poly.material_index].name=='Body' and all(.15<v.co.z<1.31 and sum(g.weight for g in v.groups if g.group in arm)<.2 for v in vs):
  poly.material_index=len(body.data.materials)-1;count+=1
print('STUDY_MASKED',count,'DRESS_VERTICES',len(dress.data.vertices))
bpy.ops.object.select_all(action='SELECT')
bpy.ops.export_scene.gltf(filepath=os.path.join(out,'meshy-senegal-fitted-study.glb'),export_format='GLB',use_selection=True,export_animations=False,export_morph=False,export_def_bones=False)
print('STUDY_EXPORTED')



