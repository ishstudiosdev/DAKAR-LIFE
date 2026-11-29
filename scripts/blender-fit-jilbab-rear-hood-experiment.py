import bpy, os
from mathutils import Vector
out=os.path.abspath('.local-data/vertex-pack')
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=os.path.join(out,'female-rigged.glb'))
body=bpy.data.objects['MESH - Female Basemesh']; rig=body.parent
for o in bpy.data.objects:
 if o.name in ('StarterAfro','MeshyCornrows'): o.hide_set(True);o.hide_render=True
old=set(bpy.data.objects)
bpy.ops.import_scene.gltf(filepath=os.path.join(out,'outfit-jilbab-optimized.glb'))
dress=next(o for o in bpy.data.objects if o not in old and o.type=='MESH');dress.name='JilbabOutfitStudy'
world=dress.matrix_world.copy()
for v in dress.data.vertices:
 p=world@v.co;v.co=Vector((p.x*.84,p.y*.84,p.z*.84+.81))
 # Lift the hood without raising the hem or changing the garment's silhouette.
 t=max(0,min(1,(v.co.z-1.23)/.25));v.co.z+=.025*t*t*(3-2*t)
# Increase rear hood clearance around the skull without moving the front edge.
for v in dress.data.vertices:
 t=max(0,min(1,(v.co.z-1.30)/.15));t=t*t*(3-2*t)
 if v.co.y>0:v.co.y+=.045*t
# Experimental face opening: remove only central front fabric around the face.
import bmesh
bm=bmesh.new();bm.from_mesh(dress.data)
faces=[f for f in bm.faces if (lambda p: abs(p.x)<.075 and p.y<-.085 and 1.36<p.z<1.55)(f.calc_center_median())]
bmesh.ops.delete(bm,geom=faces,context='FACES')
bmesh.ops.delete(bm,geom=[v for v in bm.verts if not v.link_faces],context='VERTS')
bm.to_mesh(dress.data);bm.free();dress.data.update()
dress.parent=rig;dress.matrix_world=body.matrix_world.copy()
for g in body.vertex_groups: dress.vertex_groups.new(name=g.name)
def smooth(a,b,x):
 t=max(0,min(1,(x-a)/(b-a)));return t*t*(3-2*t)
for v in dress.data.vertices:
 # The wide connected drape must not inherit unrelated nearest-body bones:
 # use continuous transitions from pelvis to torso, head and outer sleeves.
 z=v.co.z; x=abs(v.co.x)
 head=smooth(1.28,1.49,z)*(1-smooth(.14,.25,x))
 arm=smooth(.22,.39,x)*smooth(.72,.98,z)*(1-head)*.7
 upper=smooth(.72,1.16,z)*(1-head-arm)
 lower=max(0,1-head-arm-upper)
 leg=lower*.08*(1-smooth(.12,.80,z))
 left=smooth(-.2,.2,v.co.x)
 weights={'DEF-spine.006':head,'DEF-spine.003':upper,'DEF-spine':lower-leg,
          'DEF-upper_arm.L' if v.co.x>0 else 'DEF-upper_arm.R':arm,
          'DEF-thigh.L':leg*left,'DEF-thigh.R':leg*(1-left)}
 # Blend cuff influence toward the character's forearm.
 cuff=smooth(.32,.43,x)*smooth(.86,.98,z)*(1-smooth(1.10,1.23,z))*.75
 for key in weights:weights[key]*=1-cuff
 weights['DEF-forearm.L' if v.co.x>0 else 'DEF-forearm.R']=cuff
 for name,w in weights.items():
  if w>1e-5:dress.vertex_groups[name].add([v.index],w,'REPLACE')
mod=dress.modifiers.new('Jilbab fitting','ARMATURE');mod.object=rig
hidden=bpy.data.materials.new('Outfit covered body');hidden.use_nodes=True;hidden.node_tree.nodes.get('Principled BSDF').inputs['Alpha'].default_value=0;hidden.surface_render_method='DITHERED';body.data.materials.append(hidden)
protected={g.index for g in body.vertex_groups if any(s in g.name for s in ('hand','finger','thumb','palm','f_','spine.006'))}
for p in body.data.polygons:
 vs=[body.data.vertices[i] for i in p.vertices]
 if body.data.materials[p.material_index].name=='Body' and all(v.co.z<1.45 and sum(g.weight for g in v.groups if g.group in protected)<.15 for v in vs):p.material_index=len(body.data.materials)-1
bpy.ops.object.select_all(action='DESELECT')
for o in bpy.context.scene.objects:
 if o.name not in ('StarterAfro','MeshyCornrows') and o.type in ('ARMATURE','MESH'):o.select_set(True)
path=os.path.join(out,'outfit-jilbab-rear-hood-test.glb');bpy.ops.export_scene.gltf(filepath=path,export_format='GLB',use_selection=True,export_animations=False,export_morph=False,export_def_bones=False);print('JILBAB_FIT',os.path.getsize(path))




