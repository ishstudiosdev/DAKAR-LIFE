"""Isolated, reproducible game derivative; source FBX and existing players stay intact."""
import bpy, json, os, math, shutil, bmesh
from mathutils import Vector
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
INTAKE=os.path.join(ROOT,'art/characters/casamance-intake')
OUT=os.path.join(ROOT,'public/avatars/casamance')
os.makedirs(OUT,exist_ok=True)
report={}
for sex,rig_name in [('male','Armature'),('female','Armature.F')]:
 bpy.ops.wm.open_mainfile(filepath=os.path.join(INTAKE,'casamance-textured-review.blend'))
 rig=bpy.data.objects[rig_name]
 own=[o for o in bpy.data.objects if o.type=='MESH' and any(m.type=='ARMATURE' and m.object==rig for m in o.modifiers)]
 for obj in list(bpy.data.objects):
  if obj not in own and obj!=rig:bpy.data.objects.remove(obj,do_unlink=True)
 rig.animation_data_clear();rig.data.pose_position='POSE'
 for p in rig.pose.bones:
  p.matrix_basis.identity()
  for c in list(p.constraints):p.constraints.remove(c)
 bpy.context.view_layer.update()
 # Preserve every weighted joint and its ancestry, remove unused control/end branches.
 used=set()
 for obj in own:
  for v in obj.data.vertices:
   influences=sorted([(obj.vertex_groups[g.group],g.weight) for g in v.groups if g.weight>1e-7 and obj.vertex_groups[g.group].name in rig.data.bones],key=lambda p:-p[1])[:4]
   for g in obj.vertex_groups:g.remove([v.index])
   total=sum(w for _,w in influences)
   assert total>0,(obj.name,v.index)
   for g,w in influences:g.add([v.index],w/total,'REPLACE');used.add(g.name)
 keep=set(used)
 for name in list(used):
  p=rig.data.bones[name].parent
  while p:keep.add(p.name);p=p.parent
 bpy.context.view_layer.objects.active=rig;rig.select_set(True);bpy.ops.object.mode_set(mode='EDIT')
 for bone in list(rig.data.edit_bones):
  if bone.name not in keep:rig.data.edit_bones.remove(bone)
 bpy.ops.object.mode_set(mode='OBJECT')
 head=next(o for o in own if o.name.startswith('face-'))
 pts=[head.matrix_world@v.co for v in head.data.vertices];cx=(min(p.x for p in pts)+max(p.x for p in pts))/2
 z0=min(p.z for p in pts);z1=max(p.z for p in pts);height=z1-z0
 head.shape_key_add(name='Basis');shape=head.shape_key_add(name='Broader jaw')
 inv=head.matrix_world.inverted()
 for v,key in zip(head.data.vertices,shape.data):
  p=head.matrix_world@v.co;t=(p.z-z0)/height
  # Lower cheek / jaw only; forehead, eyes, hairline and neck join are preserved.
  f=math.exp(-((t-.30)/.17)**2)*max(0,min(1,t/.12))
  p.x=cx+(p.x-cx)*(1+.12*f);key.co=inv@p
 # A second real hair silhouette from the authored female mesh, with its UVs intact.
 hair=next((o for o in own if 'hair' in o.name.lower()),None)
 if hair:
  hair.name='HairOriginal';hair.shape_key_add(name='Basis');bob=hair.shape_key_add(name='Short bob')
  for v,key in zip(hair.data.vertices,bob.data):
   p=hair.matrix_world@v.co;cut=z0+height*.12
   if p.z<cut:p.z=cut+(p.z-cut)*.28
   key.co=hair.matrix_world.inverted()@p
 if sex=='male':
  # Derive the crop from the real scalp surface, retaining its UVs and weights.
  # Boundary vertices stay close to the skin; volume grows towards the crown.
  crop=head.copy();crop.data=head.data.copy();crop.name='HairCrop';bpy.context.collection.objects.link(crop)
  crop.shape_key_clear()
  bm=bmesh.new();bm.from_mesh(crop.data)
  remove=[f for f in bm.faces if not crop.data.materials[f.material_index].name.startswith('scalp')]
  bmesh.ops.delete(bm,geom=remove,context='FACES');bm.to_mesh(crop.data);bm.free()
  bpy.context.view_layer.objects.active=crop
  sub=crop.modifiers.new('Crop surface refinement','SUBSURF');sub.levels=2
  bpy.ops.object.modifier_apply(modifier=sub.name)
  bm=bmesh.new();bm.from_mesh(crop.data)
  boundary=[v.co.copy() for v in bm.verts if v.is_boundary]
  for v in bm.verts:
   d=min(((v.co-p).length for p in boundary),default=.03)
   # Fourteen millimetres maximum; close-cropped silhouette rather than a cap.
   f=min(1,d/.025);v.co+=v.normal*(.0006+.014*f*f*(3-2*f))
  bm.to_mesh(crop.data);bm.free()
  mat=next(m for m in crop.data.materials if m.name.startswith('scalp')).copy();mat.name='scalpCrop textured'
  crop.data.materials.clear();bs=mat.node_tree.nodes.get('Principled BSDF');bs.inputs['Roughness'].default_value=.96
  crop.data.materials.append(mat)
  for p in crop.data.polygons:p.material_index=0
  own.append(crop)
 # Bake V correction into UV data, leaving a standard glTF material graph.
 materials=set(m for o in own for m in o.data.materials if m)
 for obj in own:
  for loop in obj.data.uv_layers.active.data:loop.uv.y=1-loop.uv.y
  for poly in obj.data.polygons:poly.use_smooth=True
 for mat in materials:
  bsdf=next(n for n in mat.node_tree.nodes if n.type=='BSDF_PRINCIPLED')
  for link in list(bsdf.inputs['Normal'].links):mat.node_tree.links.remove(link)
  if bsdf.inputs['Base Color'].links:
   tex=bsdf.inputs['Base Color'].links[0].from_node
   if tex.type=='TEX_IMAGE':
    for link in list(tex.inputs['Vector'].links):mat.node_tree.links.remove(link)
  bsdf.inputs['Roughness'].default_value=.88;bsdf.inputs['Metallic'].default_value=0
  if 'HAIR' not in mat.name:
   for link in list(bsdf.inputs['Alpha'].links):mat.node_tree.links.remove(link)
   bsdf.inputs['Alpha'].default_value=1
 # Parent all meshes consistently, preserving world transforms.
 for obj in own:
  world=obj.matrix_world.copy();obj.parent=rig;obj.matrix_world=world
 bpy.context.view_layer.update()
 for obj in bpy.data.objects:obj.select_set(True);obj.hide_render=False
 path=os.path.join(OUT,sex+'.glb')
 bpy.ops.export_scene.gltf(filepath=path,export_format='GLB',use_selection=True,export_animations=False,export_morph=True,export_skins=True,export_all_influences=False,export_yup=True)
 bpy.ops.wm.save_as_mainfile(filepath=os.path.join(INTAKE,sex+'-pilot.blend'))
 report[sex]={'bones':len(rig.data.bones),'weightedBones':len(used),'maxInfluences':4,'meshCount':len(own),'bytes':os.path.getsize(path),'headBounds':[z0,z1,cx]}
shutil.copy2(os.path.join(INTAKE,'license.txt'),os.path.join(OUT,'license.txt'))
with open(os.path.join(OUT,'audit.json'),'w') as f:json.dump(report,f,indent=2)
print('RESULT '+json.dumps(report))
