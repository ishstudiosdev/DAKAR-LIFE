"""Closed clean shirt volumes, fitted to the supplied male's A-pose."""
import bpy,bmesh,math
from mathutils import Vector
from mathutils.kdtree import KDTree

def rebuild_shirt(obj):
 mw=obj.matrix_world.copy();inv=mw.inverted();scale=abs(mw.to_scale().x)
 old=[v.co.copy() for v in obj.data.vertices]
 names=[g.name for g in obj.vertex_groups]
 weights=[[(g.group,g.weight) for g in v.groups] for v in obj.data.vertices]
 tree=KDTree(len(old))
 for i,p in enumerate(old):tree.insert(p,i)
 tree.balance();vertices=[];faces=[];segments=96
 def rings_surface(rings):
  start=len(vertices)
  for ring in rings:vertices.extend(ring)
  for row in range(len(rings)-1):
   for i in range(segments):
    a=start+row*segments+i;b=start+row*segments+(i+1)%segments;faces.append((a,b,b+segments,a+segments))
  faces.append(tuple(start+i for i in reversed(range(segments))))
  faces.append(tuple(start+(len(rings)-1)*segments+i for i in range(segments)))
 profile=[(1.015,.147,.080),(1.09,.154,.082),(1.16,.163,.087),(1.25,.174,.093),(1.34,.180,.096),(1.395,.175,.089),(1.43,.149,.072),(1.455,.102,.058),(1.475,.046,.043)]
 rings_surface([[Vector((rx*math.sin(i/segments*math.tau),-ry*math.cos(i/segments*math.tau),z)) for i in range(segments)] for z,rx,ry in profile])
 for side in [-1,1]:
  start=Vector((side*.105,0,1.375));end=Vector((side*.250,0,1.278));axis=(end-start).normalized()
  tangent=Vector((0,1,0));cross=axis.cross(tangent).normalized();rings=[]
  for row in range(13):
   t=row/12;center=start.lerp(end,t);radius=.070*(1-t)+.057*t
   rings.append([center+radius*(tangent*math.cos(i/segments*math.tau)+cross*math.sin(i/segments*math.tau)) for i in range(segments)])
  rings_surface(rings)
 mesh=bpy.data.meshes.new('Clean fitted male shirt');mesh.from_pydata([inv@p for p in vertices],[],faces);mesh.update()
 bm=bmesh.new();bm.from_mesh(mesh);bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces));bm.to_mesh(mesh);bm.free();obj.data=mesh
 bpy.context.view_layer.objects.active=obj;obj.select_set(True)
 remesh=obj.modifiers.new('Joined torso and sleeves','REMESH');remesh.mode='VOXEL';remesh.voxel_size=.003/scale;remesh.use_smooth_shade=True
 bpy.ops.object.modifier_apply(modifier=remesh.name)
 smooth=obj.modifiers.new('Soft cloth joins','SMOOTH');smooth.factor=.65;smooth.iterations=8;bpy.ops.object.modifier_apply(modifier=smooth.name)
 decimate=obj.modifiers.new('Game garment mesh','DECIMATE');decimate.ratio=.16;bpy.ops.object.modifier_apply(modifier=decimate.name)
 obj.data.validate(clean_customdata=True);obj.data.update()
 obj.vertex_groups.clear()
 for name in names:obj.vertex_groups.new(name=name)
 for vertex in obj.data.vertices:
  _,index,_=tree.find(vertex.co)
  for group,weight in weights[index]:obj.vertex_groups[group].add([vertex.index],weight,'REPLACE')
 for poly in obj.data.polygons:poly.use_smooth=True
 obj.select_set(False)
