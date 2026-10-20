"""Reference-led cornrows; preserves the source body, face, rig and textures.

Run in the separated source scene. Produces a reversible .blend working copy
and head-local mesh data for the original FBX (no skeleton conversion).
"""
import bpy
import json
import math
import os
from mathutils import Vector
from mathutils.bvhtree import BVHTree

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, "public", "avatars", "customization")
os.makedirs(OUT, exist_ok=True)
body = bpy.data.objects["Player_Part_01"]
world = [body.matrix_world @ v.co for v in body.data.vertices]
body_bvh=BVHTree.FromPolygons(world,[list(p.vertices) for p in body.data.polygons])
from collections import Counter, defaultdict
edge_counts=Counter(tuple(sorted((p.vertices[i],p.vertices[(i+1)%len(p.vertices)]))) for p in body.data.polygons for i in range(len(p.vertices)))
adj=defaultdict(list)
for (a,b),count in edge_counts.items():
    if count==1 and min(world[a].z,world[b].z)>1.35:
        adj[a].append(b); adj[b].append(a)
border=[next(iter(adj))]
while len(border)<len(adj):
    candidates=[v for v in adj[border[-1]] if v not in border]
    if not candidates: break
    border.append(candidates[0])
assert len(border)==len(adj), 'Head boundary must be one continuous ring'
patchverts=[]; patchfaces=[]
N=len(border); R=16
for ring in range(R):
    t=ring/R
    for idx in border:
        p=world[idx].lerp(Vector((0,.065,1.485)),t)
        dome=-.022+.097*math.sqrt(max(0,1-(p.x/.089)**2-((p.z-1.455)/.113)**2))
        blend=min(1,t*5)
        p.y=p.y*(1-blend)+dome*blend
        patchverts.append(tuple(p))
for ring in range(R-1):
    for j in range(N):
        a=ring*N+j; b=ring*N+(j+1)%N
        patchfaces.append((a,b,b+N,a+N))
patchverts.append((0,.065,1.485))
for j in range(N):patchfaces.append(((R-1)*N+j,(R-1)*N+(j+1)%N,len(patchverts)-1))
bvh = BVHTree.FromPolygons(world+[Vector(p) for p in patchverts], [list(p.vertices) for p in body.data.polygons]+[tuple(i+len(world) for i in f) for f in patchfaces])
center = Vector((0, 0.018, 1.46))
head = bpy.data.objects["Armature"].matrix_world @ bpy.data.objects["Armature"].data.bones["mixamorig:Head"].head_local
verts, faces = [], []

def tube(points, radii, sides=4):
    start = len(verts)
    for i, p in enumerate(points):
        tangent = (points[min(i+1,len(points)-1)]-points[max(0,i-1)]).normalized()
        axis = tangent.cross(Vector((1,0,0))).normalized()
        if axis.length < 0.1:
            axis = tangent.cross(Vector((0,1,0))).normalized()
        other = tangent.cross(axis).normalized()
        for j in range(sides):
            a = j*2*math.pi/sides
            verts.append(tuple(p+radii[i]*(math.cos(a)*axis+math.sin(a)*other)))
    for i in range(len(points)-1):
        for j in range(sides):
            a=start+i*sides+j
            b=start+i*sides+(j+1)%sides
            faces.append((a,b,b+sides,a+sides))
    faces.append(tuple(start+j for j in reversed(range(sides))))
    faces.append(tuple(start+(len(points)-1)*sides+j for j in range(sides)))

def scalp(alpha, angle):
    p=Vector((0.089*math.sin(alpha),-0.022-0.097*math.cos(alpha)*math.cos(angle),1.455+0.113*math.cos(alpha)*math.sin(angle)))
    nearest,normal,_,dist=body_bvh.find_nearest(p)
    if p.y < -.015 and dist < .035:
        if normal.dot(p-center)<0: normal=-normal
        clearance=(p-nearest).dot(normal)
        if clearance < .001:
            p+=normal*(.001-clearance)
    return p

root_distances=[]
for row in range(19):
    alpha = (row-9)/9 * 1.27
    path=[]
    # Each row sweeps around the measured head surface, not a floating sphere.
    for i in range(57):
        t=i/56
        start=0.88-0.36*abs(math.sin(alpha))
        angle=start + t*(4.0-start)
        # Source scalp is open beneath its original hair. Reconstruct a smooth cap
        # fitted to the forehead/temple bounds instead of projecting into that hole.
        hit=scalp(alpha,angle)
        normal=Vector((hit.x/0.093**2,(hit.y+0.022)/0.097**2,(hit.z-1.455)/0.130**2)).normalized()
        p=hit+normal*0.0055
        root_distances.append((p-hit).length)
        path.append(p)
    # Relax projection discontinuities across the source skull border while
    # retaining the intended cornrow sweep and anchored hairline.
    for _ in range(32):
        path=[path[0]]+[(path[i-1]+path[i]*2+path[i+1])/4 for i in range(1,len(path)-1)]+[path[-1]]
    # Tails sit behind the neck and upper back. Slight stagger avoids a cut-off edge.
    end=path[-1].copy()
    length=0.16+0.025*math.cos(row*1.7)
    for i in range(1,29):
        t=i/28
        path.append(end+Vector((0.008*math.sin(t*3+row)*t,0.026*math.sin(t*math.pi/2)+0.012*t,-length*t)))
    for strand in range(3):
        points=[]; radii=[]
        for i,p in enumerate(path):
            tangent=(path[min(i+1,len(path)-1)]-path[max(i-1,0)]).normalized()
            radial=(p-center).normalized() if i<57 else Vector((0,1,0))
            side=tangent.cross(radial).normalized()
            normal=side.cross(tangent).normalized()
            phase=i*1.65+strand*2*math.pi/3
            taper=min(1,0.25+i/5)*min(1,0.16+(len(path)-1-i)/9)
            points.append(p+side*(0.0031*math.cos(phase)*taper)+normal*(0.0018*math.sin(phase)*taper))
            radii.append(0.0025*taper)
        tube(points,radii,3)

mesh=bpy.data.meshes.new("CornrowsReferenceMesh")
mesh.from_pydata(verts,[],faces)
mesh.validate()
mesh.update()
mesh.shade_smooth()
old=bpy.data.objects.get("Dakar_Cornrows")
if old:
    bpy.data.objects.remove(old,do_unlink=True)
hair=bpy.data.objects.new("Dakar_Cornrows",mesh)
bpy.context.scene.collection.objects.link(hair)
hair["agent_task"]="reference_cornrows"
mat=bpy.data.materials.get("CornrowsBlack") or bpy.data.materials.new("CornrowsBlack")
bsdf=mat.node_tree.nodes.get("Principled BSDF")
bsdf.inputs["Base Color"].default_value=(0.012,0.009,0.007,1)
bsdf.inputs["Roughness"].default_value=0.82
bsdf.inputs["Specular IOR Level"].default_value=0.04
mesh.materials.append(mat)
capverts=patchverts; capfaces=patchfaces
capmesh=bpy.data.meshes.new("CornrowsScalpMesh")
capmesh.from_pydata(capverts,[],capfaces)
capmesh.update(); capmesh.shade_smooth()
import bmesh
bm=bmesh.new(); bm.from_mesh(capmesh)
bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
if sum(f.normal.y*f.calc_area() for f in bm.faces)<0:
    bmesh.ops.reverse_faces(bm,faces=list(bm.faces))
bm.to_mesh(capmesh); bm.free(); capmesh.update()
old=bpy.data.objects.get("Dakar_CornrowsScalp")
if old: bpy.data.objects.remove(old,do_unlink=True)
cap=bpy.data.objects.new("Dakar_CornrowsScalp",capmesh)
bpy.context.scene.collection.objects.link(cap)
scalpmat=bpy.data.materials.get("CornrowsScalp") or bpy.data.materials.new("CornrowsScalp")
scalpmat.node_tree.nodes.get("Principled BSDF").inputs["Base Color"].default_value=(0.105,0.046,0.023,1)
scalpmat.node_tree.nodes.get("Principled BSDF").inputs["Roughness"].default_value=0.85
scalpmat.node_tree.nodes.get("Principled BSDF").inputs["Specular IOR Level"].default_value=0.04
capmesh.materials.append(scalpmat)
# Transfer skin colour from the actual head texture, including its painted shading.
# The front edge follows the existing forehead, eliminating the raised cap lip.
from mathutils.kdtree import KDTree
kd=KDTree(len(world))
for i,p in enumerate(world): kd.insert(p,i)
kd.balance()
uvsource=body.data.uv_layers.active.data
vertex_uv={}
for loop in body.data.loops: vertex_uv.setdefault(loop.vertex_index,uvsource[loop.index].uv.copy())
uv=capmesh.uv_layers.new(name='UVMap')
for loop in capmesh.loops:
    _,idx,_=kd.find(capmesh.vertices[loop.vertex_index].co)
    uv.data[loop.index].uv=vertex_uv[idx]
capmesh.materials.clear()
image=bpy.data.images['file8']
import numpy as np
pixels=np.empty(image.size[0]*image.size[1]*4,dtype=np.float32)
image.pixels.foreach_get(pixels)
def skin_colour(idx):
    u,v=vertex_uv[idx]
    x=max(0,min(image.size[0]-1,int(u*image.size[0])))
    y=max(0,min(image.size[1]-1,int(v*image.size[1])))
    offset=(y*image.size[0]+x)*4
    return tuple(float(c/12.92 if c <= .04045 else ((c+.055)/1.055)**2.4) for c in pixels[offset:offset+3])
forehead=min(range(len(world)),key=lambda i:(world[i]-Vector((.04,-.08,1.48))).length)
base=skin_colour(forehead)
colours=[]
for i,v in enumerate(capmesh.vertices):
    _,idx,dist=kd.find(v.co)
    candidate=skin_colour(idx)
    if i < N*R:
        edge=skin_colour(border[i%N])
        mix=min(1,(i//N)/5)
        c=tuple(edge[k]*(1-mix)+base[k]*mix for k in range(3))
    else: c=base
    colours.append(c)
attr=capmesh.color_attributes.new(name='ScalpSkin',type='FLOAT_COLOR',domain='POINT')
for i,c in enumerate(colours): attr.data[i].color=(*c,1)
nt=scalpmat.node_tree
node=nt.nodes.get('Skin colour') or nt.nodes.new('ShaderNodeVertexColor')
node.name='Skin colour'; node.layer_name='ScalpSkin'
nt.links.new(node.outputs['Color'],nt.nodes.get('Principled BSDF').inputs['Base Color'])
capmesh.materials.append(scalpmat)
capmesh.update()
cap_normals=[]
normal_matrix=body.matrix_world.to_3x3().inverted().transposed()
for i,v in enumerate(capmesh.vertices):
    ring=i//N
    n=v.normal.copy()
    if ring<3:
        source=normal_matrix@body.data.vertices[border[i%N]].normal
        n=n.lerp(source.normalized(),1-ring/3).normalized()
    cap_normals.append(n)
capmesh.normals_split_custom_set_from_vertices(cap_normals)
for n in [2,3,10,11,16,17,18]:
    bpy.data.objects["Player_Part_%02d"%n].hide_render=True
    bpy.data.objects["Player_Part_%02d"%n].hide_set(True)

# Export disjoint source component coordinates for exact triangle classification.
# Original Three.js FBX uses centimetres, +Y up and +Z facing front.
regions={}
for label, nums in {"hair":[3],"headset":[2],"glasses":[10,11,16,17,18]}.items():
    regions[label]=[]
    for n in nums:
        ob=bpy.data.objects["Player_Part_%02d"%n]
        for v in ob.data.vertices:
            p=ob.matrix_world@v.co
            regions[label].append([round(p.x*100,5),round(p.z*100,5),round(-p.y*100,5)])
mesh.calc_loop_triangles()
positions=[]
normals=[]
for tri in mesh.loop_triangles:
    for idx in tri.vertices:
        p=mesh.vertices[idx].co-head
        n=mesh.vertices[idx].normal
        positions.extend([round(p.x*100,5),round(p.z*100,5),round(-p.y*100,5)])
        normals.extend([round(n.x,5),round(n.z,5),round(-n.y,5)])
capmesh.calc_loop_triangles()
cp=[]; cn=[]; cuv=[]; cc=[]
for tri in capmesh.loop_triangles:
    for corner,idx in enumerate(tri.vertices):
        p=capmesh.vertices[idx].co-head
        n=cap_normals[idx]
        cp.extend([round(p.x*100,5),round(p.z*100,5),round(-p.y*100,5)])
        cn.extend([round(n.x,5),round(n.z,5),round(-n.y,5)])
        cuv.extend(list(uv.data[tri.loops[corner]].uv))
        cc.extend(colours[idx])
with open(os.path.join(OUT,"cornrows-source.json"),"w") as f:
    json.dump({"regions":regions,"position":positions,"normal":normals,"scalpPosition":cp,"scalpNormal":cn,"scalpUv":cuv,"scalpColor":cc},f,separators=(",",":"))
assert len(mesh.loop_triangles)<35000
assert max(root_distances)<0.0056
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(ROOT,"art","characters","cornrows-working.blend"),copy=True)
print("RESULT "+json.dumps({"triangles":len(mesh.loop_triangles),"rows":19,"scalpOffset":max(root_distances)}))
