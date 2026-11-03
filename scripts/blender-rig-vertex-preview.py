"""Keep the authored weights/morphs; export only weighted bones and ancestors."""
import bpy,os,json
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));OUT=os.path.join(ROOT,'.local-data/vertex-pack')
bpy.ops.wm.open_mainfile(filepath='C:/Users/ISH/Downloads/DK LIFE/NEW PACK/customisable female basemesh v2.1.blend',use_scripts=False)
obj=bpy.data.objects['MESH - Female Basemesh'];rig=obj.parent
for o in list(bpy.data.objects):
 if o not in [obj,rig]:bpy.data.objects.remove(o,do_unlink=True)
for c in bpy.data.collections:c.hide_viewport=False;c.hide_render=False
for o in [obj,rig]:o.hide_set(False);o.hide_viewport=False;o.animation_data_clear()
rig.data.pose_position='POSE'
for p in rig.pose.bones:
 for c in list(p.constraints):p.constraints.remove(c)
 p.matrix_basis.identity()
used={obj.vertex_groups[g.group].name for v in obj.data.vertices for g in v.groups if g.weight>1e-6}
keep=set(used)
for name in used:
 b=rig.data.bones.get(name)
 while b:keep.add(b.name);b=b.parent
bpy.context.view_layer.objects.active=rig;rig.select_set(True);bpy.ops.object.mode_set(mode='EDIT')
# Rigify's ORG/control branches were constraint-driven. Once constraints are
# removed they must follow the corresponding deform chain, not a static torso.
# Edit-bone reparenting preserves armature-space rest matrices and skin binds.
attachments={'ORG-face':'DEF-spine.006','ORG-spine':'DEF-spine',
 'ORG-shoulder.L':'DEF-spine.003','ORG-shoulder.R':'DEF-spine.003',
 'ORG-breast.L':'DEF-spine.003','ORG-breast.R':'DEF-spine.003',
 'ORG-pelvis.L':'DEF-spine','ORG-pelvis.R':'DEF-spine'}
for name,parent in attachments.items():
 b=rig.data.edit_bones.get(name);p=rig.data.edit_bones.get(parent)
 if b and p:b.use_connect=False;b.parent=p;keep.add(parent)
for side in ['L','R']:
 # Palms must share the hand's motion, including weighted palm shells.
 for b in rig.data.edit_bones:
  if b.name.startswith(('DEF-palm.','ORG-palm.')) and b.name.endswith('.'+side):
   b.use_connect=False;b.parent=rig.data.edit_bones['DEF-hand.'+side]
for b in list(rig.data.edit_bones):
 if b.name not in keep:rig.data.edit_bones.remove(b)
bpy.ops.object.mode_set(mode='OBJECT')
for mod in list(obj.modifiers):obj.modifiers.remove(mod)
mod=obj.modifiers.new('Game skin','ARMATURE');mod.object=rig;mod.use_deform_preserve_volume=False
for v in obj.data.vertices:
 influences=sorted([(g.group,g.weight) for g in v.groups if obj.vertex_groups[g.group].name in keep],key=lambda x:-x[1])[:4]
 total=sum(w for _,w in influences)
 for g in list(v.groups):obj.vertex_groups[g.group].remove([v.index])
 if total:
  for group,weight in influences:obj.vertex_groups[group].add([v.index],weight/total,'REPLACE')
keys=obj.data.shape_keys
if keys.animation_data:keys.animation_data_clear()
for k in keys.key_blocks:k.value=0
for k in list(keys.key_blocks)[1:]:
 if k.name.startswith('-----'):obj.shape_key_remove(k)
for mat in set(obj.data.materials):
 if not mat:continue
 mat.node_tree.nodes.clear();n=mat.node_tree.nodes;bs=n.new('ShaderNodeBsdfPrincipled');out=n.new('ShaderNodeOutputMaterial');mat.node_tree.links.new(bs.outputs[0],out.inputs['Surface']);bs.inputs['Roughness'].default_value=.65
 if mat.name in ['Fake Eye Shine','Cycles Outline']:bs.inputs['Alpha'].default_value=0;mat.surface_render_method='DITHERED'
 else:
  tex=n.new('ShaderNodeTexImage');tex.image=bpy.data.images.load(os.path.join(OUT,'Eyes-brown.png' if mat.name=='Eyes' else mat.name.replace(' ','-')+'.png'));mat.node_tree.links.new(tex.outputs['Color'],bs.inputs['Base Color'])
for p in obj.data.polygons:p.use_smooth=True
import sys
sys.path.insert(0,os.path.join(ROOT,'scripts'))
from importlib.machinery import SourceFileLoader
hair=SourceFileLoader('vertex_afro',os.path.join(ROOT,'scripts/vertex-afro.py')).load_module().create_afro(obj,rig)
cornrows=SourceFileLoader('vertex_meshy_hair',os.path.join(ROOT,'scripts/vertex-meshy-hair.py')).load_module().create_hair(obj,rig)
bpy.ops.object.select_all(action='DESELECT');obj.select_set(True);rig.select_set(True);bpy.context.view_layer.objects.active=obj
hair.select_set(True);cornrows.select_set(True)
bpy.ops.export_scene.gltf(filepath=os.path.join(OUT,'female-rigged.glb'),export_format='GLB',use_selection=True,export_animations=False,export_morph=True,export_morph_normal=False,export_morph_tangent=False,export_def_bones=False)
print('RESULT',json.dumps({'bones':len(rig.data.bones),'morphs':len(keys.key_blocks)-1,'vertices':len(obj.data.vertices)}))


