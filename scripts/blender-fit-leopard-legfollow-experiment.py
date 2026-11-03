import bpy,os,bmesh
from mathutils import Vector
from mathutils.kdtree import KDTree
out=os.path.abspath('.local-data/vertex-pack');bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.gltf(filepath=os.path.join(out,'female-rigged.glb'));body=bpy.data.objects['MESH - Female Basemesh'];rig=body.parent
for o in bpy.data.objects:
 if o.name=='StarterAfro':o.hide_set(True);o.hide_render=True
 if o.name=='MeshyCornrows':o.hide_set(False);o.hide_render=False
old=set(bpy.data.objects);bpy.ops.import_scene.gltf(filepath=os.path.join(out,'outfit-leopard-optimized.glb'));dress=next(o for o in bpy.data.objects if o not in old and o.type=='MESH');dress.name='LeopardOutfitStudy';world=dress.matrix_world.copy()
for v in dress.data.vertices:
 p=world@v.co;v.co=Vector((p.x*.24,p.y*.24,p.z*.31+.96))
# Merge coincident seam vertices before transferring weights, preserving loop
# UVs. Adjacent faces should not receive different weights at the same point.
bm=bmesh.new();bm.from_mesh(dress.data);before=len(bm.verts)
bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=.00001)
print('LEOPARD_WELD',before,len(bm.verts));bm.to_mesh(dress.data);bm.free();dress.data.update()
dress.parent=rig;dress.matrix_world=body.matrix_world.copy();tree=KDTree(len(body.data.vertices))
for v in body.data.vertices:tree.insert(v.co,v.index)
tree.balance()
for g in body.vertex_groups:dress.vertex_groups.new(name=g.name)
for v in dress.data.vertices:
 # A continuous short skirt cannot be weighted to alternating legs as if it
 # were trousers. Keep the hem mostly on the pelvis with modest blended leg
 # influence so the surface doesn't split during a stride.
 if v.co.z<.87:
  t=max(0,min(1,(.87-v.co.z)/.22));leg=.7*t;left=max(0,min(1,.5+v.co.x/.24))
  dress.vertex_groups['DEF-spine'].add([v.index],1-leg,'REPLACE')
  if leg*left>0:dress.vertex_groups['DEF-thigh.L'].add([v.index],leg*left,'REPLACE')
  if leg*(1-left)>0:dress.vertex_groups['DEF-thigh.R'].add([v.index],leg*(1-left),'REPLACE')
  continue
 # This sleeveless top is attached to the torso, not the upper arms. Closest
 # point transfer near the armpits otherwise tears the shoulder straps apart.
 if v.co.z>1.13:
  dress.vertex_groups['DEF-spine.003'].add([v.index],1,'REPLACE');continue
 weights={}
 for _,idx,dist in tree.find_n(v.co,8):
  factor=1/max(.006,dist)**2
  for g in body.data.vertices[idx].groups:weights[g.group]=weights.get(g.group,0)+factor*g.weight
 if 1.02<v.co.z<=1.13 and weights:
  # Fade smoothly into the upper-torso anchor rather than creating a hard
  # boundary that can crease the top when the spine bends.
  t=max(0,min(1,(v.co.z-1.02)/.11));t=t*t*(3-2*t);total=sum(weights.values())
  weights={i:w/total*(1-t) for i,w in weights.items()}
  anchor=dress.vertex_groups['DEF-spine.003'].index;weights[anchor]=weights.get(anchor,0)+t
 top=sorted(weights.items(),key=lambda x:x[1],reverse=True)[:4];total=sum(w for _,w in top)
 if total:
  for i,w in top:dress.vertex_groups[i].add([v.index],w/total,'REPLACE')
mod=dress.modifiers.new('Outfit rig study','ARMATURE');mod.object=rig
# Hide covered body triangles only; head, arms and hands stay visible.
hidden=bpy.data.materials.new('Outfit covered body');hidden.use_nodes=True;hidden.node_tree.nodes.get('Principled BSDF').inputs['Alpha'].default_value=0;hidden.surface_render_method='DITHERED';body.data.materials.append(hidden)
arm={g.index for g in body.vertex_groups if any(s in g.name for s in ('upper_arm','forearm','hand','finger','thumb','palm','f_'))}
for p in body.data.polygons:
 vs=[body.data.vertices[i] for i in p.vertices]
 if body.data.materials[p.material_index].name=='Body' and all(.80<v.co.z<1.23 and sum(g.weight for g in v.groups if g.group in arm)<.15 for v in vs):p.material_index=len(body.data.materials)-1
bpy.ops.object.select_all(action='SELECT');path=os.path.join(out,'outfit-leopard-legfollow-test.glb');bpy.ops.export_scene.gltf(filepath=path,export_format='GLB',use_selection=True,export_animations=False,export_morph=False,export_def_bones=False);print('LEOPARD_FIT',os.path.getsize(path))

