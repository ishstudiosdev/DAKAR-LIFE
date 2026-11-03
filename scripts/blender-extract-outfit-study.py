"""Extract a rigged garment-only study, keeping the fitting source unchanged."""
import bpy,os,sys
args=sys.argv[sys.argv.index('--')+1:];source,target,meshname=args
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=os.path.abspath(source))
garment=bpy.data.objects.get(meshname)
if not garment or garment.type!='MESH':raise RuntimeError('Missing garment '+meshname)
rig=next((m.object for m in garment.modifiers if m.type=='ARMATURE' and m.object),None)
if not rig:raise RuntimeError('Garment is not skinned')
bpy.ops.object.select_all(action='DESELECT');rig.select_set(True);garment.select_set(True)
bpy.ops.export_scene.gltf(filepath=os.path.abspath(target),export_format='GLB',use_selection=True,export_animations=False,export_morph=False,export_def_bones=False)
print('GARMENT_ONLY',meshname,os.path.getsize(target))
