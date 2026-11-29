import bpy, os
from mathutils import Vector
out=os.path.abspath('.local-data/vertex-pack')
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=os.path.join(out,'female-rigged.glb'))
body=bpy.data.objects['MESH - Female Basemesh']; rig=body.parent
for o in bpy.data.objects:
 if o.name=='StarterAfro':o.hide_set(True);o.hide_render=True
 if o.name=='MeshyCornrows':o.hide_set(False);o.hide_render=False
old=set(bpy.data.objects)
bpy.ops.import_scene.gltf(filepath=os.path.join(out,'outfit-shopkeeper-a-optimized.glb'))
dress=next(o for o in bpy.data.objects if o not in old and o.type=='MESH');dress.name='ShopkeeperAOutfitStudy'
world=dress.matrix_world.copy()
for v in dress.data.vertices:
 p=world@v.co;v.co=Vector((p.x*.62,p.y*.64,p.z*.66+.72))
dress.parent=rig;dress.matrix_world=body.matrix_world.copy()
for g in body.vertex_groups: dress.vertex_groups.new(name=g.name)
def smooth(a,b,x):
 t=max(0,min(1,(x-a)/(b-a)));return t*t*(3-2*t)
for v in dress.data.vertices:
 # Smooth the weights between the bodice and its oversized sleeves.
 z=v.co.z; x=abs(v.co.x)
 head=0
 arm=smooth(.15,.25,x)*smooth(.92,1.08,z)
 upper=smooth(.72,1.16,z)*(1-head-arm)
 lower=max(0,1-head-arm-upper)
 leg=lower*.28*(1-smooth(.25,.87,z))
 left=smooth(-.12,.12,v.co.x)
 weights={'DEF-spine.006':head,'DEF-spine.003':upper,'DEF-spine':lower-leg,
          'DEF-upper_arm.L' if v.co.x>0 else 'DEF-upper_arm.R':arm,
          'DEF-thigh.L':leg*left,'DEF-thigh.R':leg*(1-left)}
 # Let the outer sleeve follow the forearm rather than only the upper arm.
 cuff=smooth(.23,.35,x)*smooth(.78,.94,z)*(1-smooth(1.03,1.18,z))*.65
 for key in weights: weights[key]*=1-cuff
 weights['DEF-forearm.L' if v.co.x>0 else 'DEF-forearm.R']=cuff
 for name,w in weights.items():
  if w>1e-5:dress.vertex_groups[name].add([v.index],w,'REPLACE')
mod=dress.modifiers.new('Shopkeeper A fitting','ARMATURE');mod.object=rig
hidden=bpy.data.materials.new('Outfit covered body');hidden.use_nodes=True;hidden.node_tree.nodes.get('Principled BSDF').inputs['Alpha'].default_value=0;hidden.surface_render_method='DITHERED';body.data.materials.append(hidden)
protected={g.index for g in body.vertex_groups if any(s in g.name for s in ('upper_arm','forearm','hand','finger','thumb','palm','f_','foot','toe','spine.006'))}
for p in body.data.polygons:
 vs=[body.data.vertices[i] for i in p.vertices]
 if body.data.materials[p.material_index].name=='Body' and all(.80<v.co.z<1.31 and sum(g.weight for g in v.groups if g.group in protected)<.15 for v in vs):p.material_index=len(body.data.materials)-1
bpy.ops.object.select_all(action='DESELECT')
for o in bpy.context.scene.objects:
 if o.name!='StarterAfro' and o.type in ('ARMATURE','MESH'):o.select_set(True)
path=os.path.join(out,'outfit-shopkeeper-a-sleeve-test.glb');bpy.ops.export_scene.gltf(filepath=path,export_format='GLB',use_selection=True,export_animations=False,export_morph=False,export_def_bones=False);print('SHOPKEEPER_A_FIT',os.path.getsize(path))



