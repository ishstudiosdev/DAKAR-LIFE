"""One continuous head surface: original male facial depth, rounded skull.

Sampling the face onto a regular closed surface avoids overlapping a skull
primitive with the existing eyes/face. Facial colours get a fresh, coherent UV
map; the Meshy hair islands cannot leave painted braid marks on a bald head.
"""
import bpy,bmesh,math,os
import numpy as np
from mathutils import Vector,Matrix
from mathutils.bvhtree import BVHTree

def build_head(source,rig,pixels,out,tones,smooth):
 mw=source.matrix_world.copy();world=[mw@v.co for v in source.data.vertices]
 triangles=[list(p.vertices) for p in source.data.polygons if max(world[i].z for i in p.vertices)>1.475 and min(world[i].z for i in p.vertices)<1.81 and max(abs(world[i].x) for i in p.vertices)<.17]
 bvh=BVHTree.FromPolygons(world,triangles,all_triangles=True)
 uv=source.data.uv_layers.active.data
 size=1024;colour=np.zeros((size,size,3),np.float32);depth=np.full((size,size),np.inf,np.float32)
 # Orthographic front bake into a new continuous face UV layout. Depth testing
 # prevents rear hair/ears being projected over the actual face.
 for poly in source.data.polygons:
  points=np.array([world[i][:] for i in poly.vertices]);mean=points.mean(0)
  if not(1.48<mean[2]<1.79 and abs(mean[0])<.111):continue
  xy=np.column_stack(((points[:,0]+.11)/.22,(points[:,2]-1.48)/.32))*(size-1)
  low=np.maximum(0,np.floor(xy.min(0)).astype(int));high=np.minimum(size-1,np.ceil(xy.max(0)).astype(int))
  if np.any(high<low):continue
  xx,yy=np.meshgrid(np.arange(low[0],high[0]+1),np.arange(low[1],high[1]+1))
  a,b,c=xy;den=(b[1]-c[1])*(a[0]-c[0])+(c[0]-b[0])*(a[1]-c[1])
  if abs(den)<1e-8:continue
  u=((b[1]-c[1])*(xx-c[0])+(c[0]-b[0])*(yy-c[1]))/den
  v=((c[1]-a[1])*(xx-c[0])+(a[0]-c[0])*(yy-c[1]))/den
  d=u*points[0,1]+v*points[1,1]+(1-u-v)*points[2,1]
  block=depth[low[1]:high[1]+1,low[0]:high[0]+1]
  hit=(u>=-.001)&(v>=-.001)&(u+v<=1.001)&(d<block)
  tex=np.array([uv[i].uv[:] for i in poly.loop_indices])
  tx=u*tex[0,0]+v*tex[1,0]+(1-u-v)*tex[2,0];ty=u*tex[0,1]+v*tex[1,1]+(1-u-v)*tex[2,1]
  h,w=pixels.shape[:2];sample=pixels[np.clip((ty*h).astype(int),0,h-1),np.clip((tx*w).astype(int),0,w-1),:3]
  block[hit]=d[hit];target=colour[low[1]:high[1]+1,low[0]:high[0]+1];target[hit]=sample[hit]
 xx,zz=np.meshgrid(np.linspace(-.11,.11,size),np.linspace(1.48,1.80,size))
 ax=np.abs(xx);mx=colour.max(2);chroma=np.ptp(colour,axis=2)
 eye=((ax-.0385)/.022)**2+((zz-1.651)/.011)**2<1
 brow=(ax>.012)&(ax<.071)&(zz>1.667)&(zz<1.690)
 nostril=(ax<.025)&(zz>1.593)&(zz<1.616)
 valid=np.isfinite(depth)
 features=valid&((eye&((mx<.43)|((mx>.53)&(chroma<.22))))|((brow|nostril)&(mx<.23)))
 lip=(ax/.035)**2+((zz-1.578)/.010)**2<1
 images=[]
 for tone in tones:
  skin=np.array([int(tone[i:i+2],16)/255 for i in [0,2,4]])
  data=np.ones((size,size,4),np.float32);data[:,:,:3]=skin
  data[:,:,:3][features]=colour[features]
  # A restrained lip tint follows the source mouth area, with no pale rectangle.
  weight=np.maximum(0,1-(xx/.035)**2-((zz-1.578)/.010)**2)*.55
  tint=np.clip(skin*np.array([1.02,.78,.76]),0,1)
  data[:,:,:3]=data[:,:,:3]*(1-weight[:,:,None])+tint*weight[:,:,None]
  im=bpy.data.images.new('male-head-'+tone,width=size,height=size)
  im.pixels.foreach_set(data.reshape(-1));im.filepath_raw=os.path.join(out,'head-skin-'+tone+'.png');im.file_format='PNG';im.save();im.pack();images.append(im)
 vertices=[];faces=[];segments=128;rows=116
 # Monotonic jaw-to-cranium widths avoid the double bulge of the earlier patch.
 levels=[(1.44,.042,.039),(1.48,.042,.041),(1.51,.048,.045),(1.54,.059,.052),(1.57,.069,.065),(1.60,.074,.081),(1.64,.077,.097),(1.68,.078,.103),(1.71,.075,.101),(1.74,.063,.080),(1.777,0,0)]
 def interpolate(z,column):
  i=max(0,min(len(levels)-2,np.searchsorted([p[0] for p in levels],z)-1));a,b=levels[i],levels[i+1];h=b[0]-a[0];t=(z-a[0])/h
  before=levels[max(0,i-1)];after=levels[min(len(levels)-1,i+2)]
  m0=(b[column]-before[column])/(b[0]-before[0]);m1=(after[column]-a[column])/(after[0]-a[0])
  return max(0,(2*t**3-3*t*t+1)*a[column]+(t**3-2*t*t+t)*h*m0+(-2*t**3+3*t*t)*b[column]+(t**3-t*t)*h*m1)
 def radii(z):
  rx=interpolate(z,1);ry=interpolate(z,2)
  if z>1.645:
   t=math.sqrt(max(0,1-((z-1.665)/.112)**2));weight=smooth(1.645,1.690,z)
   rx=rx*(1-weight)+.079*t*weight;ry=ry*(1-weight)+.105*t*weight
  return rx,ry
 def surface(theta,z,offset=0):
  rx,ry=radii(z);cosine=math.cos(theta);x=rx*math.sin(theta);y=.005-ry*cosine
  if cosine>0 and z<1.733:
   hit,normal,index,distance=bvh.ray_cast(Vector((x,-.35,z)),Vector((0,1,0)),.7)
   if hit is not None and hit.y<-.006:
    w=smooth(0,.32,cosine)*(1-smooth(1.698,1.730,z))*smooth(1.505,1.535,z)
    y+=(hit.y-y)*w
  p=Vector((x,y,z))
  if offset:p+=(p-Vector((0,.005,1.66))).normalized()*offset
  return p
 for row in range(rows):
  z=1.44+(1.7765-1.44)*row/(rows-1)
  for i in range(segments):
   vertices.append(surface(i/segments*math.tau,z))
 # The input scan has noisy, folded triangles under the jaw. Fair only that
 # lower region; preserve the sampled eyes, nose and mouth above it.
 for iteration in range(18):
  previous=[p.copy() for p in vertices]
  for row in range(1,rows-1):
   z=previous[row*segments].z
   strength=(1-smooth(1.55,1.595,z))*.65
   if strength<=0:continue
   for i in range(segments):
    index=row*segments+i
    neighbours=[previous[row*segments+(i-1)%segments],previous[row*segments+(i+1)%segments],previous[index-segments],previous[index+segments]]
    vertices[index].y=previous[index].y*(1-strength)+sum(p.y for p in neighbours)*strength/4
 for row in range(rows-1):
  for i in range(segments):
   a=row*segments+i;b=row*segments+(i+1)%segments;faces.append((a,b,b+segments,a+segments))
 vertices.extend([(0,.005,1.44),(0,.005,1.777)]);bottom=len(vertices)-2;top=bottom+1
 for i in range(segments):faces.extend([(bottom,(i+1)%segments,i),(top,(rows-1)*segments+i,(rows-1)*segments+(i+1)%segments)])
 # Closed ear shells replace the fragmented ear/temple scan islands. The
 # raised outer helix and recessed concha use geometry, with the same skin map.
 for side in [-1,1]:
  start=len(vertices);ear_segments=48;ear_rings=10
  for back in [False,True]:
   for ring in range(ear_rings+1):
    radius=.001+.999*ring/ear_rings
    for i in range(ear_segments):
     angle=i/ear_segments*math.tau
     x=.076+(.013*math.exp(-((radius-.78)/.21)**2)+.002*radius if not back else -.002)
     vertices.append(Vector((side*x,.003+.017*math.cos(angle)*radius,1.636+.031*math.sin(angle)*radius)))
  side_count=(ear_rings+1)*ear_segments
  for back in [0,1]:
   offset=start+back*side_count
   for ring in range(ear_rings):
    for i in range(ear_segments):
     a=offset+ring*ear_segments+i;b=offset+ring*ear_segments+(i+1)%ear_segments
     faces.append((a,b,b+ear_segments,a+ear_segments))
   faces.append(tuple(offset+i for i in range(ear_segments)))
  for i in range(ear_segments):
   a=start+ear_rings*ear_segments+i;b=start+ear_rings*ear_segments+(i+1)%ear_segments
   faces.append((a,b,b+side_count,a+side_count))
 mesh=bpy.data.meshes.new('Male continuous face and skull');mesh.from_pydata(vertices,[],faces);mesh.update()
 bm=bmesh.new();bm.from_mesh(mesh);bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces));bm.to_mesh(mesh);bm.free()
 layer=mesh.uv_layers.new(name='ContinuousFace')
 for poly in mesh.polygons:
  poly.use_smooth=True
  # Rear UVs address only the plain skin corner of the atlas.
  front=poly.center.y<-.006 and max(abs(mesh.vertices[i].co.x) for i in poly.vertices)<.076
  for li in poly.loop_indices:
   p=mesh.vertices[mesh.loops[li].vertex_index].co
   layer.data[li].uv=((p.x+.11)/.22,(p.z-1.48)/.32) if front else (.01,.01)
 obj=bpy.data.objects.new('male-scalp',mesh);bpy.context.collection.objects.link(obj);obj.parent=rig;obj.matrix_world=Matrix.Identity(4)
 groups={g.index:obj.vertex_groups.new(name=g.name) for g in source.vertex_groups}
 head=next(g for g in obj.vertex_groups if g.name=='mixamorig:Head')
 neck=next(g for g in obj.vertex_groups if g.name=='mixamorig:Neck')
 for vertex in mesh.vertices:
  # Continuous weights avoid a visible hinge where the former nearest-source
  # neck weights abruptly met the rigid head while the idle clip looks down.
  weight=smooth(1.48,1.60,vertex.co.z)
  if weight>0:head.add([vertex.index],weight,'REPLACE')
  if weight<1:neck.add([vertex.index],1-weight,'REPLACE')
 mod=obj.modifiers.new('Native male head rig','ARMATURE');mod.object=rig
 mat=bpy.data.materials.new('male-head-atlas');bsdf=mat.node_tree.nodes.get('Principled BSDF');bsdf.inputs['Roughness'].default_value=.8;bsdf.inputs['Specular IOR Level'].default_value=.25
 tex=mat.node_tree.nodes.new('ShaderNodeTexImage');tex.image=images[2];mat.node_tree.links.new(tex.outputs['Color'],bsdf.inputs['Base Color']);mesh.materials.append(mat)
 return obj,images,surface
