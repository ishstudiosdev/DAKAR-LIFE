"""Combine the existing fitted headwrap and Marième outfit for local review.

This is a study only: it never overwrites the player or NPC game assets.
"""
import bpy, os
out=os.path.abspath('.local-data/vertex-pack')
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=os.path.join(out,'npc-marieme.glb'))
original=set(bpy.data.objects)
body=bpy.data.objects['MESH - Female Basemesh']; rig=body.parent
bpy.ops.import_scene.gltf(filepath=os.path.join(out,'npc-fatou.glb'))
added=[obj for obj in bpy.data.objects if obj not in original]
wraps=[obj for obj in added if obj.name.startswith(('Fatou_Headwrap','Fatou_Wrap'))]
assert len(wraps)>=3, 'Expected the headwrap, folds and knot'
for obj in wraps:
    world=obj.matrix_world.copy(); obj.parent=rig; obj.matrix_world=world
    for modifier in obj.modifiers:
        if modifier.type=='ARMATURE': modifier.object=rig
    for group in obj.vertex_groups:
        if group.name=='DEF-spine.006': assert group.name in rig.data.bones
    print('WRAP_STUDY',obj.name,len(obj.data.vertices))
for obj in added:
    if obj not in wraps: bpy.data.objects.remove(obj,do_unlink=True)
bpy.ops.object.select_all(action='DESELECT')
for obj in original|set(wraps):
    if obj.name in bpy.context.scene.objects: obj.select_set(True)
bpy.ops.export_scene.gltf(filepath=os.path.join(out,'npc-independent-wrap-study.glb'),export_format='GLB',use_selection=True,export_animations=False,export_morph=True,export_morph_normal=False,export_morph_tangent=False,export_def_bones=False)
print('WRAP_STUDY_EXPORT',os.path.getsize(os.path.join(out,'npc-independent-wrap-study.glb')))
