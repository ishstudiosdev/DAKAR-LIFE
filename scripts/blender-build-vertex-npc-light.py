import bpy,os,importlib.util
spec=importlib.util.spec_from_file_location('vertex_afro',os.path.abspath('scripts/vertex-afro.py'))
hair_module=importlib.util.module_from_spec(spec);spec.loader.exec_module(hair_module)
out=os.path.abspath('.local-data/vertex-pack')
keep={'Wide Head','Square Jaw','Narrow Chin','Tall Head','Full Cheeks','Small Nose','Big Nostrils','Button Nose','Bridge Out','Narrow Mouth','Full Bottom Lip','Wide Mouth','Small Eyes','Big Eyes','Angular Eyes','Large Hips','Large Torso'}
for source,target in [('marieme-review.glb','npc-marieme.glb'),('fatou-review.glb','npc-fatou.glb')]:
 bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.gltf(filepath=os.path.join(out,source))
 if target=='npc-marieme.glb':
  original=set(bpy.data.objects);rig=bpy.data.objects['MESH - Female Basemesh'].parent
  bpy.ops.import_scene.gltf(filepath=os.path.join(out,'fatou-review.glb'))
  added=[obj for obj in bpy.data.objects if obj not in original]
  wraps=[obj for obj in added if obj.name.startswith(('Fatou_Headwrap','Fatou_Wrap'))]
  assert len(wraps)>=3,'Fatou headwrap pieces missing'
  for obj in wraps:
   world=obj.matrix_world.copy();obj.parent=rig;obj.matrix_world=world
   for modifier in obj.modifiers:
    if modifier.type=='ARMATURE':modifier.object=rig
  for obj in added:
   if obj not in wraps:bpy.data.objects.remove(obj,do_unlink=True)
 for obj in list(bpy.data.objects):
  if obj.name=='FatouHijab':bpy.data.objects.remove(obj,do_unlink=True);continue
  if obj.type=='MESH' and obj.data.shape_keys:
   for key in list(obj.data.shape_keys.key_blocks)[1:]:
    if key.name not in keep:obj.shape_key_remove(key)
 body=bpy.data.objects['MESH - Female Basemesh']
 hair_module.create_afro(body,body.parent,full=True)
 # Add the separate fitting study to both local NPC assets; keep their rig.
 existing=set(bpy.data.objects);rig=body.parent
 bpy.ops.import_scene.gltf(filepath=os.path.join(out,'meshy-short-afro-fitting.glb'))
 added=[o for o in bpy.data.objects if o not in existing]
 hair_parts=[o for o in added if o.name.startswith(('MeshyShortAfroStudy','ShortAfroUnderlay'))]
 assert len(hair_parts)==2, 'Short afro fitting pieces missing'
 for obj in hair_parts:
  matrix=obj.matrix_world.copy();obj.parent=rig;obj.matrix_world=matrix
  for mod in obj.modifiers:
   if mod.type=='ARMATURE':mod.object=rig
 for obj in added:
  if obj not in hair_parts:bpy.data.objects.remove(obj,do_unlink=True)
 existing=set(bpy.data.objects)
 bpy.ops.import_scene.gltf(filepath=os.path.join(out,'meshy-straight-fitting.glb'))
 added=[o for o in bpy.data.objects if o not in existing]
 straight=next((o for o in added if o.name.startswith('MeshyStraightHairStudy')),None)
 assert straight is not None,'Straight hair fitting missing'
 matrix=straight.matrix_world.copy();straight.parent=rig;straight.matrix_world=matrix
 for mod in straight.modifiers:
  if mod.type=='ARMATURE':mod.object=rig
 for obj in added:
  if obj is not straight:bpy.data.objects.remove(obj,do_unlink=True)
 bpy.ops.object.select_all(action='SELECT');bpy.ops.export_scene.gltf(filepath=os.path.join(out,target),export_format='GLB',use_selection=True,export_animations=False,export_morph=True,export_morph_normal=False,export_morph_tangent=False,export_def_bones=False)
 print('NPC_EXPORT',target,os.path.getsize(os.path.join(out,target)))

