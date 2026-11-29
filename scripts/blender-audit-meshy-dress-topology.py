"""Inspect the reduced source's disconnected and open surfaces."""
import bpy,bmesh,os
from collections import deque
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=os.path.abspath('.local-data/vertex-pack/meshy-senegal-dress-optimized.glb'))
obj=next(o for o in bpy.data.objects if o.type=='MESH')
bm=bmesh.new();bm.from_mesh(obj.data);bm.verts.ensure_lookup_table()
threshold=float(os.environ.get('DRESS_WELD_DISTANCE','0'))
if threshold:
 bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=threshold)
 bm.verts.ensure_lookup_table()
unseen=set(bm.verts);components=[]
while unseen:
 start=unseen.pop();queue=deque([start]);verts=[start]
 while queue:
  v=queue.popleft()
  for e in v.link_edges:
   n=e.other_vert(v)
   if n in unseen:unseen.remove(n);queue.append(n);verts.append(n)
 components.append((len(verts),min(v.co.z for v in verts),max(v.co.z for v in verts)))
print('DRESS_TOPOLOGY', 'weld',threshold,'components',len(components),'largest',sorted(components,reverse=True)[:8], 'boundary_edges',sum(e.is_boundary for e in bm.edges),'nonmanifold',sum(not e.is_manifold and not e.is_boundary for e in bm.edges))
bm.free()
