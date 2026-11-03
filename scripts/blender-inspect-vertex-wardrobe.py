"""Inspect the body and fitted clothing coordinates for wardrobe construction."""
import bpy, os
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=os.path.abspath('.local-data/vertex-pack/npc-marieme.glb'))
for name in ('MESH - Female Basemesh','MariemeSalonTop','MariemeSalonTrousers'):
 o=bpy.data.objects.get(name)
 if o:
  print('PART', name, 'MATRIX', tuple(tuple(round(x,3) for x in row) for row in o.matrix_world))
  if name=='MESH - Female Basemesh': print('GROUPS',[(g.index,g.name) for g in o.vertex_groups])
  if o.data.shape_keys:
   basis=o.data.shape_keys.key_blocks[0]
   for n in ('Large Torso','Large Hips'):
    key=o.data.shape_keys.key_blocks.get(n)
    if key:
     lengths=sorted((key.data[i].co-basis.data[i].co).length for i in range(len(o.data.vertices)))
     print('MORPH_DELTA',n,'median',round(lengths[len(lengths)//2],4),'max',round(lengths[-1],4),'relative',key.relative_key.name)
  for z in (1.0,1.1,1.2,1.3):
   vs=[v.co for v in o.data.vertices if abs(v.co.z-z)<.005 and abs(v.co.x)<.1]
   if vs:print('SLICE',z,len(vs), 'Y',round(min(v.y for v in vs),3),round(max(v.y for v in vs),3))
