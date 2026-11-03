import bpy,os,bmesh
from mathutils import Vector
from mathutils.kdtree import KDTree
out=os.path.abspath('.local-data/vertex-pack');bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.gltf(filepath=os.path.join(out,'female-rigged.glb'));body=bpy.data.objects['MESH - Female Basemesh'];rig=body.parent
for o in bpy.data.objects:
 if o.name=='StarterAfro':o.hide_set(True);o.hide_render=True
 if o.name=='MeshyCornrows':o.hide_set(False);o.hide_render=False
old=set(bpy.data.objects);bpy.ops.import_scene.gltf(filepath=os.path.join(out,'outfit-shopkeeper-b-optimized.glb'));dress=next(o for o in bpy.data.objects if o not in old and o.type=='MESH');dress.name='ShopkeeperBOutfitStudy';world=dress.matrix_world.copy()
for v in dress.data.vertices:
 p=world@v.co;z=p.z*.70+.68
 t=max(0,min(1,(z-1.00)/.18));scale=.70-.03*t;v.co=Vector((p.x*scale,p.y*scale,z))
dress.parent=rig;dress.matrix_world=body.matrix_world.copy();tree=KDTree(len(body.data.vertices))
for v in body.data.vertices:tree.insert(v.co,v.index)
tree.balance()
for g in body.vertex_groups:dress.vertex_groups.new(name=g.name)
for v in dress.data.vertices:
 # This sleeveless top is attached to the torso, not the upper arms. Closest
 # point transfer near the armpits otherwise tears the shoulder straps apart.
 if v.co.z>1.13:
  dress.vertex_groups['DEF-spine.003'].add([v.index],1,'REPLACE');continue
 weights={}
 for _,idx,dist in tree.find_n(v.co,8):
  factor=1/max(.006,dist)**2
  for g in body.data.vertices[idx].groups:weights[g.group]=weights.get(g.group,0)+factor*g.weight
 # Preserve the body weights transferred to the nearest skin; filter opposite
 # leg influences to keep each trouser leg attached to its own leg.
 if v.co.z < .90:
  for i in list(weights):
   name=dress.vertex_groups[i].name
   if any(part in name for part in ('thigh','shin','foot')) and ((v.co.x > .025 and name.endswith('.R')) or (v.co.x < -.025 and name.endswith('.L'))):
    del weights[i]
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
 if body.data.materials[p.material_index].name=='Body' and all(.14<v.co.z<1.27 and sum(g.weight for g in v.groups if g.group in arm)<.15 for v in vs):p.material_index=len(body.data.materials)-1
bpy.ops.object.select_all(action='SELECT');path=os.path.join(out,'outfit-shopkeeper-b-bodyweight-test.glb');bpy.ops.export_scene.gltf(filepath=path,export_format='GLB',use_selection=True,export_animations=False,export_morph=False,export_def_bones=False);print('SHOPKEEPER_B_FIT',os.path.getsize(path))


