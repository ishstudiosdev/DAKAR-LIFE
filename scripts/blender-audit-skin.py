import bpy,json
from mathutils import Vector
ob=bpy.data.objects['Player_Part_01'];mesh=ob.data
adj=[set() for v in mesh.vertices]
for e in mesh.edges:
    a,b=e.vertices;adj[a].add(b);adj[b].add(a)
seen=set();parts=[]
for v in mesh.vertices:
    if v.index in seen:continue
    stack=[v.index];seen.add(v.index);ids=[]
    while stack:
        i=stack.pop();ids.append(i)
        for j in adj[i]:
            if j not in seen:seen.add(j);stack.append(j)
    pts=[ob.matrix_world@mesh.vertices[i].co for i in ids]
    parts.append({'count':len(ids),'min':[round(min(p[k] for p in pts),4) for k in range(3)],'max':[round(max(p[k] for p in pts),4) for k in range(3)]})
print('PARTS',json.dumps(parts))
print('IMAGES',[(im.name,list(im.size),im.filepath) for im in bpy.data.images])
import numpy as np
image=bpy.data.images['file8'];w,h=image.size
pixels=np.empty(w*h*4,dtype=np.float32);image.pixels.foreach_get(pixels);pixels=pixels.reshape(h,w,4)
uv=mesh.uv_layers.active.data
bands={}
for poly in mesh.polygons:
    world=ob.matrix_world@poly.center
    band=round(world.z,1)
    samples=[]
    for li in poly.loop_indices:
        u,v=uv[li].uv;samples.append(pixels[min(h-1,int(v*h)),min(w-1,int(u*w)),:3])
    c=np.mean(samples,axis=0)
    bands.setdefault(band,[]).append([round(float(v),3) for v in c])
print('COLORS',json.dumps({k: v[::max(1,len(v)//15)] for k,v in bands.items()}))
