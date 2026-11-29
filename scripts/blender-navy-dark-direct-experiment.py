import bpy,os,bmesh
from mathutils import Vector
from mathutils.kdtree import KDTree
out=os.path.abspath('.local-data/vertex-pack');bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.gltf(filepath=os.path.join(out,'female-rigged.glb'));body=bpy.data.objects['MESH - Female Basemesh'];rig=body.parent
for o in bpy.data.objects:
 if o.name=='StarterAfro':o.hide_set(True);o.hide_render=True
 if o.name=='MeshyCornrows':o.hide_set(False);o.hide_render=False
old=set(bpy.data.objects);bpy.ops.import_scene.gltf(filepath=os.path.join(out,'outfit-navy-optimized.glb'));dress=next(o for o in bpy.data.objects if o not in old and o.type=='MESH');dress.name='NavyOutfitStudy';world=dress.matrix_world.copy()
for v in dress.data.vertices:
 p=world@v.co;z=p.z*.70+.68
 t=max(0,min(1,(z-1.00)/.18));scale=.8-.13*t;v.co=Vector((p.x*scale,p.y*scale,z))
 # Bring the upper strap tips toward the shoulders without changing the torso.
 strap=max(0,min(1,(z-1.20)/.10));strap=strap*strap*(3-2*strap)
 if abs(v.co.x)>.10:
  v.co.x*=1-.14*strap;v.co.z+=.02*strap
# Lift only the center-front top edge, leaving straps at shoulder height.
for v in dress.data.vertices:
 if v.co.y<-.04:
  height=max(0,min(1,(v.co.z-1.06)/.12))
  center=max(0,min(1,(.13-abs(v.co.x))/.05))
  v.co.z+=.045*height*center
# Experimental shoulder projection: move only the high rear strap toward
# nearby body surface while retaining a small outward clearance.
shoulder=KDTree(len(body.data.vertices));count=0
for bv in body.data.vertices:
 if bv.co.z>1.16 and bv.co.y>0 and abs(bv.co.x)>.06:
  shoulder.insert(bv.co,bv.index);count+=1
shoulder.balance()
for v in dress.data.vertices:
 if v.co.z>1.20 and v.co.y>.08 and abs(v.co.x)>.07:
  pos,idx,dist=shoulder.find(v.co)
  if dist<.16:
   normal=body.data.vertices[idx].normal.normalized()
   target=pos+normal*.012
   strength=max(0,min(1,(v.co.z-1.20)/.08))*.65
   v.co=v.co.lerp(target,strength)
# Generated pale feet belong to the source outfit, not to the character.
bm=bmesh.new();bm.from_mesh(dress.data)
feet=[f for f in bm.faces if f.calc_center_median().z<.105]
bmesh.ops.delete(bm,geom=feet,context='FACES');bmesh.ops.delete(bm,geom=[v for v in bm.verts if not v.link_faces],context='VERTS');bm.to_mesh(dress.data);bm.free();dress.data.update()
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
 if .88<v.co.z<1.04 and weights:
  # The waistband spans the center of the pelvis. Redirect side-pelvis and
  # leg weights gradually to the shared spine so the two halves stay joined.
  t=max(0,min(1,(v.co.z-.88)/.10));t=t*t*(3-2*t);removed=0
  for i in list(weights):
   if any(s in dress.vertex_groups[i].name for s in ('pelvis.','thigh','shin')):
    removed+=weights[i]*t;weights[i]*=1-t
  anchor=dress.vertex_groups['DEF-spine'].index;weights[anchor]=weights.get(anchor,0)+removed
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
# Use one skin-only texture for the entire exposed body before export,
# avoiding a new material boundary around the neckline.
for material in body.data.materials:
 if material and material.name in ('Body','Head'):
  tex=next((n for n in material.node_tree.nodes if n.type=='TEX_IMAGE'),None)
  if tex is None: raise RuntimeError('Missing skin texture '+material.name)
  tex.image=bpy.data.images.load(os.path.join(out,'skin-bake-dark-study',material.name+'.png'),check_existing=True)
# Hide covered body triangles only; head, arms and hands stay visible.
hidden=bpy.data.materials.new('Outfit covered body');hidden.use_nodes=True;hidden.node_tree.nodes.get('Principled BSDF').inputs['Alpha'].default_value=0;hidden.surface_render_method='DITHERED';body.data.materials.append(hidden)
arm={g.index for g in body.vertex_groups if any(s in g.name for s in ('upper_arm','forearm','hand','finger','thumb','palm','f_'))}
for p in body.data.polygons:
 vs=[body.data.vertices[i] for i in p.vertices]
 if body.data.materials[p.material_index].name=='Body' and all(.14<v.co.z<1.23 and sum(g.weight for g in v.groups if g.group in arm)<.15 for v in vs):p.material_index=len(body.data.materials)-1
bpy.ops.object.select_all(action='SELECT');path=os.path.join(out,'outfit-navy-dark-direct-test.glb');bpy.ops.export_scene.gltf(filepath=path,export_format='GLB',use_selection=True,export_animations=False,export_morph=False,export_def_bones=False);print('NAVY_FIT',os.path.getsize(path))



