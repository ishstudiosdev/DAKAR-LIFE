"""Experimental body-shape transfer onto a separate garment copy."""
import bpy, os, sys
from mathutils.kdtree import KDTree
args=sys.argv[sys.argv.index('--')+1:]
source,target,garment_name=args
root=os.path.abspath('.local-data/vertex-pack')
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=os.path.join(root,'female-rigged.glb'))
body=bpy.data.objects['MESH - Female Basemesh'];base=body.data.shape_keys.key_blocks['Basis']
original=set(bpy.data.objects)
bpy.ops.import_scene.gltf(filepath=os.path.abspath(source))
garment=next(o for o in bpy.data.objects if o not in original and o.type=='MESH' and o.name==garment_name)
rig=next(m.object for m in garment.modifiers if m.type=='ARMATURE')
keys=['Large Arms','Skinny Arms','Large Torso','Skinny Torso','Large Hips','Skinny Hips','Large Legs','Skinny Legs','Large Breasts','Skinny Breasts','Large Butt','Skinny Butt','Muscles']
tree=KDTree(len(base.data))
for i,v in enumerate(base.data):tree.insert(v.co,i)
tree.balance()
# Cache nearby body points once; weight by distance for a smooth transfer.
neighbors=[]
for v in garment.data.vertices:
 found=tree.find_n(v.co,4);weights=[1/max(.005,d)**2 for _,_,d in found];total=sum(weights)
 neighbors.append([(found[j][1],weights[j]/total) for j in range(len(found))])
garment.shape_key_add(name='Basis')
for name in keys:
 bodykey=body.data.shape_keys.key_blocks.get(name)
 if bodykey is None:raise RuntimeError('Missing body morph '+name)
 targetkey=garment.shape_key_add(name=name)
 for i,near in enumerate(neighbors):
  delta=sum(((bodykey.data[j].co-base.data[j].co)*w for j,w in near),start=base.data[0].co*0)
  targetkey.data[i].co=garment.data.vertices[i].co+delta
 targetkey.value=0
 print('TRANSFERRED',name,flush=True)
bpy.ops.object.select_all(action='DESELECT');garment.select_set(True);rig.select_set(True)
bpy.ops.export_scene.gltf(filepath=os.path.abspath(target),export_format='GLB',use_selection=True,export_animations=False,export_morph=True,export_morph_normal=False,export_morph_tangent=False,export_def_bones=False)
print('MORPH_OUTFIT',os.path.getsize(target))
