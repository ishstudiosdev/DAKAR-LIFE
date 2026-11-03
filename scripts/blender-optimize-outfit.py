"""Generate a lightweight fitting copy without changing the supplied source."""
import bpy,os,sys
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from outfit_texture_dimensions import fit_dimensions
args=sys.argv[sys.argv.index('--')+1:]; source=os.path.abspath(args[0]); target=os.path.abspath(args[1]);budget=50000
if os.path.normcase(os.path.realpath(source))==os.path.normcase(os.path.realpath(target)):
 raise ValueError('Source and optimized output must be different files')
bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.gltf(filepath=source)
objects=[o for o in bpy.context.scene.objects if o.type=='MESH']
for obj in objects:
 bpy.context.view_layer.objects.active=obj;obj.select_set(True);original=len(obj.data.polygons)
 mod=obj.modifiers.new('Fitting reduction','DECIMATE');mod.ratio=min(1,budget/max(1,original));bpy.ops.object.modifier_apply(modifier=mod.name)
 print('REDUCED',original,len(obj.data.polygons),flush=True)
for img in bpy.data.images:
 width,height=img.size[:]
 if max(width,height)>2048:
  img.scale(*fit_dimensions(width,height))
bpy.ops.object.select_all(action='SELECT');bpy.ops.export_scene.gltf(filepath=target,export_format='GLB',use_selection=True,export_animations=False)
print('EXPORTED',target,os.path.getsize(target),flush=True)
