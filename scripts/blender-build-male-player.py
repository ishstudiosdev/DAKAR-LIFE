"""Build an isolated, weighted male player derivative; never edit intake sources.

Design: keep the supplied adult male silhouette, 1.8m height and 23-bone rig.
Four independent neutral-basis feature families, five presets each. Hair and
garments use the source weights, not a second overlapping character.
"""
import bpy, os, json, math, random, numpy as np
from mathutils import Vector
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT=os.path.join(ROOT,'public/avatars/male')
REVIEW=os.path.join(ROOT,'art/characters/male-build-review')
FORMS=json.load(open(os.path.join(ROOT,'assets/character-reference/facial-forms.json')))
TONES=['3e2720','62402d','89583c','b78059','dba982']

def smooth(a,b,x):
 t=max(0,min(1,(x-a)/(b-a)));return t*t*(3-2*t)
def window(d,a,b):return 1-smooth(a,b,abs(d))
def bell(x,c,r):return math.exp(-((x-c)/r)**2)
def deform(p,group,key):
 x,y,z=p;px,py,pz=x,y,z
 if z<1.49:return p
 front=1-smooth(-.065,-.015,y)
 o=FORMS[group][key]
 if group=='nose':
  w=window(x,.017,.038)*window(z-1.615,.014,.038)*front
  tip=bell(z,1.610,.010)
  px+=x*(o['width']-1)*w;py-=(o['projection']*(1-tip*.55)+o['tip']*tip)*w
 if group=='mouth':
  w=window(x,.028,.050)*window(z-1.578,.009,.027)*front
  px+=x*(o['width']-1)*w;pz+=(z-1.578)*(o['height']-1)*w;py-=o['projection']*w
 if group=='eyes':
  c=-.0385 if x<0 else .0385;dx=x-c
  w=window(dx,.022,.040)*math.exp(-((z-1.649)/.023)**4)*front*smooth(.002,.017,abs(x))
  px+=dx*(o['width']-1)*w;pz+=((z-1.649)*(o['height']-1)+math.copysign(1,x)*dx*o['tilt'])*w
 if group=='face':
  neck=smooth(1.49,1.542,z)
  width=o['jaw']*bell(z,1.546,.037)+o['cheek']*bell(z,1.620,.037)+o['forehead']*bell(z,1.710,.055)+o['narrow']
  px+=x*width*(.25+.75*smooth(.018,.060,abs(x)))*neck
  pz+=((z-1.655)*o['length']+o['chin']*bell(z,1.530,.028))*neck
  py+=(y-.010)*o['narrow']*.45*neck
 return Vector((px,py,pz))

def add_keys(obj):
 base=obj.shape_key_add(name='Basis');base.value=0
 mw=obj.matrix_world.copy();inv=mw.inverted()
 points=[mw@v.co for v in obj.data.vertices]
 if max(p.z for p in points)<1.49:return
 for group in ['nose','mouth','eyes','face']:
  for key in FORMS[group]:
   if key==('oval' if group=='face' else 'original'):continue
   coords=[inv@deform(p,group,key) for p in points]
   if max((coords[i]-v.co).length for i,v in enumerate(obj.data.vertices))<.00001:continue
   shape=obj.shape_key_add(name=group+'_'+key);shape.value=0
   for d,p in zip(shape.data,coords):d.co=p

def main():
 os.makedirs(REVIEW,exist_ok=True)
 for o in list(bpy.data.objects):bpy.data.objects.remove(o,do_unlink=True)
 bpy.ops.import_scene.gltf(filepath=os.path.join(OUT,'meshy-male-rigged-v1.glb'))
 rig=next(o for o in bpy.data.objects if o.type=='ARMATURE');rig.data.pose_position='REST'
 ad=rig.animation_data_create();ad.action=None
 for track in ad.nla_tracks:track.mute=True
 shapes={b.custom_shape for b in rig.pose.bones if b.custom_shape}
 for o in shapes:
  for b in rig.pose.bones:
   if b.custom_shape==o:b.custom_shape=None
  bpy.data.objects.remove(o,do_unlink=True)
 source=next(o for o in bpy.data.objects if o.type=='MESH')
 # glTF UV seams duplicate vertices. Weld the working derivative in Blender,
 # where UVs are stored on loops, so smooth normals cross those seams safely.
 import bmesh
 bm=bmesh.new();bm.from_mesh(source.data)
 bmesh.ops.remove_doubles(bm,verts=list(bm.verts),dist=.001)
 bm.normal_update();bm.to_mesh(source.data);bm.free()
 bpy.context.view_layer.update();mw=source.matrix_world.copy()
 material=source.data.materials[0]
 image=next(n.image for n in material.node_tree.nodes if n.type=='TEX_IMAGE')
 image.scale(2048,2048);w,h=image.size
 pixels=np.array(image.pixels[:],dtype=np.float32).reshape(h,w,4)
 uv=source.data.uv_layers.active.data
 parts={k:[] for k in ['body','hair','top','pants','shoes']}
 skin_polygons=[];cloth_polygons=[]
 for poly in source.data.polygons:
  p=sum((mw@source.data.vertices[i].co for i in poly.vertices),Vector())/len(poly.vertices)
  tex=sum((uv[i].uv for i in poly.loop_indices),Vector((0,0)))/len(poly.loop_indices)
  col=pixels[min(h-1,max(0,int(tex.y*h))),min(w-1,max(0,int(tex.x*w))),:3]
  r,g,b=col;dark=max(col)<.12
  azimuth=math.atan2(p.x,-(p.y-.015))
  hairline=1.635+.080*math.cos(azimuth)
  if p.z<.125:part='shoes'
  elif p.z>1.50 and p.z>hairline:part='hair'
  elif .205<p.z<1.0 and abs(p.x)<.30:part='pants'
  elif 1.0<p.z<1.15 and abs(p.x)<.30 and r>.25 and g>.20 and b<g*.82:part='pants'
  elif 1.0<p.z<1.50 and abs(p.x)<.36 and abs(float(r-g))<.075 and abs(float(g-b))<.070:part='top'
  else:part='body'
  parts[part].append(poly.index)
  if part in ['body','hair','top']:skin_polygons.append(poly)
  if part=='top':cloth_polygons.append(poly)
 # Rasterize geometry-specific skin eligibility into the UV atlas. Pixel color
 # protects eyebrows, sclera/iris and lips; clothes cannot enter this mask.
 mask=np.zeros((h,w),np.float32);cloth_mask=np.zeros((h,w),np.float32)
 skin_ids={p.index for p in skin_polygons};cloth_ids={p.index for p in cloth_polygons}
 for poly in source.data.polygons:
  v=np.array([uv[i].uv[:] for i in poly.loop_indices])*[w-1,h-1]
  if len(v)!=3:continue
  low=np.maximum(0,np.floor(v.min(0)).astype(int));high=np.minimum([w-1,h-1],np.ceil(v.max(0)).astype(int))
  xx,yy=np.meshgrid(np.arange(low[0],high[0]+1),np.arange(low[1],high[1]+1))
  a,b,c=v;den=(b[1]-c[1])*(a[0]-c[0])+(c[0]-b[0])*(a[1]-c[1])
  if abs(den)<1e-7:continue
  u=((b[1]-c[1])*(xx-c[0])+(c[0]-b[0])*(yy-c[1]))/den
  q=((c[1]-a[1])*(xx-c[0])+(a[0]-c[0])*(yy-c[1]))/den
  inside=(u>=-.005)&(q>=-.005)&(u+q<=1.005)
  if poly.index in skin_ids:
   block=mask[low[1]:high[1]+1,low[0]:high[0]+1];block[inside]=1
  if poly.index in cloth_ids:
   block=cloth_mask[low[1]:high[1]+1,low[0]:high[0]+1];block[inside]=1
 rgb=pixels[:,:,:3];eligible=(rgb[:,:,0]>rgb[:,:,1]*1.18)&(rgb[:,:,0]>rgb[:,:,2]*1.30)&(rgb[:,:,0]>.07)
 mask*=eligible
 chroma=rgb.max(2)-rgb.min(2)
 cloth_eligible=chroma<np.maximum(.035,rgb.max(2)*.25)
 cloth_mask*=cloth_eligible
 for _ in range(6):
  cloth_mask=np.maximum.reduce([cloth_mask,np.roll(cloth_mask,1,0),np.roll(cloth_mask,-1,0),np.roll(cloth_mask,1,1),np.roll(cloth_mask,-1,1)])*cloth_eligible
 cm=bpy.data.images.new('male-cloth-mask',width=w,height=h)
 cm.colorspace_settings.name='Non-Color';rgba=np.ones((h,w,4),np.float32);rgba[:,:,:3]=cloth_mask[:,:,None]
 cm.pixels.foreach_set(rgba.reshape(-1));cm.filepath_raw=os.path.join(OUT,'cloth-mask.png');cm.file_format='PNG';cm.save()
 # Expand a small margin across UV seams, only into similarly colored skin.
 # UV gutters must be painted too. Restricting every dilation to the original
 # skin-colored texels leaves pale cracks when a dark tone is bilinearly read.
 # Keep genuinely dark eyebrows/hair/iris protected while padding bright seams.
 padding_allowed=(rgb.max(2)>.16)|eligible
 for _ in range(6):mask=np.maximum.reduce([mask,np.roll(mask,1,0),np.roll(mask,-1,0),np.roll(mask,1,1),np.roll(mask,-1,1)])*padding_allowed
 tone_images=[]
 for tone in TONES:
  srgb=np.array([int(tone[i:i+2],16)/255 for i in [0,2,4]])
  # Byte sRGB Image.pixels stores encoded channel samples in this Blender
  # path. Converting here as well would double-decode and darken the atlas.
  # Restrained albedo variation removes baked lighting mismatch between hands,
  # neck and face; the game lights supply the actual shading.
  lum=rgb@np.array([.2126,.7152,.0722]);detail=np.clip((lum/.34)**.18,.88,1.10)
  result=pixels.copy();result[:,:,:3]=rgb*(1-mask[:,:,None])+srgb*detail[:,:,None]*mask[:,:,None]
  im=bpy.data.images.new('male-skin-'+tone,width=w,height=h)
  im.pixels.foreach_set(result.reshape(-1));im.filepath_raw=os.path.join(OUT,'skin-'+tone+'.png');im.file_format='PNG';im.save();im.pack();tone_images.append(im)
 # Material correction: generated GLB duplicated albedo as emission and metallic.
 for n in list(material.node_tree.nodes):
  if n.type=='BSDF_PRINCIPLED':
   for socket in ['Emission Color','Metallic']:
    for link in list(n.inputs[socket].links):material.node_tree.links.remove(link)
   n.inputs['Metallic'].default_value=0;n.inputs['Roughness'].default_value=.78;n.inputs['Emission Strength'].default_value=0
   n.inputs['Specular IOR Level'].default_value=.25
   if 'Specular Tint' in n.inputs:
    for link in list(n.inputs['Specular Tint'].links):material.node_tree.links.remove(link)
    n.inputs['Specular Tint'].default_value=(1,1,1,1)
 for n in material.node_tree.nodes:
  if n.type=='TEX_IMAGE':n.image=tone_images[2]
 material.name='male-atlas'
 # Extract by face index, retaining UVs, original vertex groups and armature.
 built=[]
 for part,indices in parts.items():
  obj=source.copy();obj.data=source.data.copy();obj.name='male-'+part;bpy.context.collection.objects.link(obj)
  bm=bmesh.new();bm.from_mesh(obj.data);bm.faces.ensure_lookup_table();keep=set(indices)
  bmesh.ops.delete(bm,geom=[f for f in bm.faces if f.index not in keep],context='FACES')
  bmesh.ops.delete(bm,geom=[v for v in bm.verts if not v.link_faces],context='VERTS');bm.to_mesh(obj.data);bm.free()
  for p in obj.data.polygons:p.use_smooth=True
  built.append(obj)
 bpy.data.objects.remove(source,do_unlink=True)
 # Alternative garments retain the exact attachment seams and skin weights.
 # Different fit + material, independently replaceable top/pants/shoes.
 for part in ['top','pants','shoes']:
  original=next(o for o in built if o.name=='male-'+part)
  obj=original.copy();obj.data=original.data.copy();obj.name='male-'+part+'-alternate';bpy.context.collection.objects.link(obj)
  if part=='pants':
   for v in obj.data.vertices:
    p=mw@v.co;factor=.17*bell(p.z,.55,.32);center=math.copysign(.145,p.x)
    p.x=center+(p.x-center)*(1-factor);p.y*=1-factor*.5;v.co=mw.inverted()@p
  if part=='top':
   for v in obj.data.vertices:
    p=mw@v.co;f=bell(p.z,1.24,.10)*window(p.x,.13,.21)
    p.x*=1-.06*f;p.y-=.004*f;v.co=mw.inverted()@p
  mat=bpy.data.materials.new('male-'+part+'-indigo');mat.diffuse_color={'top':(.026,.080,.16,1),'pants':(.055,.066,.085,1),'shoes':(.63,.54,.40,1)}[part]
  bsdf=mat.node_tree.nodes.get('Principled BSDF');bsdf.inputs['Base Color'].default_value=mat.diffuse_color;bsdf.inputs['Roughness'].default_value=.85
  if part=='top':mat=material.copy();mat.name='male-atlas-top-alternate'
  obj.data.materials.clear();obj.data.materials.append(mat);obj.hide_render=True;built.append(obj)
 # Neutral scalp is fitted below the original braids, not on top as a hat.
 # A short crop uses the same fitted scalp, with tiny dense mesh clumps.
 def sphere(name,center,radius,mat):
  bpy.ops.mesh.primitive_uv_sphere_add(segments=48,ring_count=24,location=center)
  obj=bpy.context.object;obj.name=name
  for v in obj.data.vertices:v.co*=Vector(radius)
  obj.data.materials.append(mat)
  for p in obj.data.polygons:p.use_smooth=True
  # Bind rigid scalp to the existing head, in armature coordinates.
  world=obj.matrix_world.copy();obj.parent=rig;obj.matrix_world=world
  group=obj.vertex_groups.new(name='mixamorig:Head');group.add(list(range(len(obj.data.vertices))),1,'REPLACE')
  mod=obj.modifiers.new('Male head attachment','ARMATURE');mod.object=rig
  return obj
 skin=bpy.data.materials.new('male-scalp-skin');skin.diffuse_color=(.25,.097,.045,1)
 skin.node_tree.nodes.get('Principled BSDF').inputs['Base Color'].default_value=skin.diffuse_color
 skin.node_tree.nodes.get('Principled BSDF').inputs['Roughness'].default_value=.8
 # Reconstruct the exposed skull from the exact original scalp boundary.
 # A fitted cap beginning above that boundary would leave a visible seam.
 hair=next(o for o in built if o.name=='male-hair')
 bm=bmesh.new();bm.from_mesh(hair.data);bm.verts.ensure_lookup_table()
 border={v for e in bm.edges if e.is_boundary for v in e.verts}
 ring=[]
 for v in border:
  p=mw@v.co;hairline=1.635+.080*math.cos(math.atan2(p.x,-(p.y-.015)))
  if abs(p.z-hairline)<.024:ring.append(p)
 ring.sort(key=lambda p:math.atan2(p.x,-(p.y-.015)))
 bm.free()
 # Keep one boundary sample per angle; collapsed duplicates come from tiny
 # export holes inside braids and do not belong to the lower scalp rim.
 bins={}
 for p in ring:
  key=round(math.atan2(p.x,-(p.y-.015))*100)
  if key not in bins or p.z<bins[key].z:bins[key]=p
 ring=[bins[k] for k in sorted(bins)]
 vertices=[];faces=[];N=len(ring)
 for level in range(9):
  angle=level/9*math.pi/2
  for p in ring:
   vertices.append((p.x*math.cos(angle),.015+(p.y-.015)*math.cos(angle),p.z+(1.773-p.z)*math.sin(angle)))
 for level in range(8):
  for i in range(N):
   a=level*N+i;b=level*N+(i+1)%N;c=b+N;d=a+N
   faces.append((a,b,c,d))
 vertices.append((0,.015,1.773));pole=len(vertices)-1
 for i in range(N):faces.append((8*N+i,8*N+(i+1)%N,pole))
 data=bpy.data.meshes.new('Male fitted skull');data.from_pydata(vertices,[],faces);data.update()
 scalp=bpy.data.objects.new('male-scalp',data);bpy.context.collection.objects.link(scalp)
 scalp.parent=rig;scalp.matrix_world=__import__('mathutils').Matrix.Identity(4)
 vg=scalp.vertex_groups.new(name='mixamorig:Head');vg.add(list(range(len(vertices))),1,'REPLACE')
 mod=scalp.modifiers.new('Head skin','ARMATURE');mod.object=rig
 scalp.data.materials.append(skin)
 for p in scalp.data.polygons:p.use_smooth=True
 scalp.hide_render=True;built.append(scalp)
 hairmat=bpy.data.materials.new('male-short-hair');hairmat.diffuse_color=(.009,.006,.004,1)
 hairmat.node_tree.nodes.get('Principled BSDF').inputs['Base Color'].default_value=hairmat.diffuse_color
 hairmat.node_tree.nodes.get('Principled BSDF').inputs['Roughness'].default_value=.86
 # Regular angular samples give the crop a clean, curved hairline, independent
 # of the source triangulation. The skin skull beneath retains the exact seam.
 crop=scalp.copy();crop.data=scalp.data.copy();crop.name='male-crop';bpy.context.collection.objects.link(crop)
 cv=[];cf=[];samples=96;levels=22
 for level in range(levels):
  for i in range(samples):
   theta=-math.pi+i*2*math.pi/samples
   nearby=sorted(ring,key=lambda p:abs(math.atan2(math.sin(math.atan2(p.x,-(p.y-.015))-theta),math.cos(math.atan2(p.x,-(p.y-.015))-theta))))[:5]
   radius=sum(math.hypot(p.x,p.y-.015) for p in nearby)/len(nearby)
   base=1.645+.080*math.cos(theta)
   a=level/levels*math.pi/2
   cv.append((math.sin(theta)*radius*math.cos(a),.015-math.cos(theta)*radius*math.cos(a),base+(1.775-base)*math.sin(a)))
 for level in range(levels-1):
  for i in range(samples):
   a=level*samples+i;b=level*samples+(i+1)%samples
   cf.append((a,b,b+samples,a+samples))
 cv.append((0,.015,1.775));pole=len(cv)-1
 for i in range(samples):cf.append(((levels-1)*samples+i,(levels-1)*samples+(i+1)%samples,pole))
 # Dense, small curl clumps break the smooth cap into actual mesh hair. Each
 # clump sits on the fitted surface and tapers down toward the hairline.
 rng=random.Random(250125)
 for row in range(1,19):
  a=(row+rng.uniform(-.2,.2))/22*math.pi/2
  for column in range(max(12,round(72*math.cos(a)))):
   count=max(12,round(72*math.cos(a)));theta=-math.pi+(column+rng.random()*.7)*2*math.pi/count
   near=sorted(ring,key=lambda p:abs(math.atan2(math.sin(math.atan2(p.x,-(p.y-.015))-theta),math.cos(math.atan2(p.x,-(p.y-.015))-theta))))[:5]
   radius=sum(math.hypot(p.x,p.y-.015) for p in near)/len(near)
   base=1.645+.080*math.cos(theta)
   center=Vector((math.sin(theta)*radius*math.cos(a),.015-math.cos(theta)*radius*math.cos(a),base+(1.775-base)*math.sin(a)))
   normal=(center-Vector((0,.015,1.66))).normalized()
   tangent=normal.cross(Vector((0,0,1))).normalized()
   if tangent.length<.5:tangent=Vector((1,0,0))
   cross=normal.cross(tangent).normalized();r=rng.uniform(.0021,.0032)*min(1,row/3)
   first=len(cv)
   cv.extend([tuple(center+tangent*r),tuple(center+cross*r),tuple(center-tangent*r),tuple(center-cross*r),tuple(center+normal*r*.9),tuple(center-normal*r*.35)])
   for i in range(4):cf.append((first+i,first+(i+1)%4,first+4));cf.append((first+(i+1)%4,first+i,first+5))
 crop.data.clear_geometry();crop.data.from_pydata(cv,[],cf);crop.data.update()
 for p in crop.data.polygons:p.use_smooth=True
 crop.data.materials.clear();crop.data.materials.append(hairmat)
 for v in crop.data.vertices:
  # Sub-millimetre irregularity, avoiding a smooth shiny cap silhouette.
  if v.index>=samples:
   center=Vector((0,.015,1.66));direction=(v.co-center).normalized()
   v.co+=direction*(.0015+.0004*math.sin(v.co.x*950)*math.cos(v.co.y*850))
 vg=crop.vertex_groups.get('mixamorig:Head') or crop.vertex_groups.new(name='mixamorig:Head')
 vg.add(list(range(len(crop.data.vertices))),1,'REPLACE')
 crop.hide_render=True;built.append(crop)
 bpy.context.view_layer.update()
 for obj in built:add_keys(obj)
 # Export keeps alternates available; runtime selects exactly one of each slot.
 rig.data.pose_position='POSE'
 bpy.ops.object.select_all(action='DESELECT')
 for obj in built+[rig]:obj.select_set(True)
 bpy.context.view_layer.objects.active=rig
 bpy.ops.export_scene.gltf(filepath=os.path.join(OUT,'male-player-v2.glb'),use_selection=True,export_format='GLB',export_animations=False,export_morph=True,export_extras=True,export_yup=True)
 report={'parts':{o.name:{'vertices':len(o.data.vertices),'triangles':len(o.data.polygons),'shapes':[k.name for k in o.data.shape_keys.key_blocks] if o.data.shape_keys else []} for o in built},'tones':TONES,'sourceUnchanged':True,'notes':['23 original joints; fingers are not independently rigged','Garments replace complete covered surfaces; no unclothed body claimed']}
 json.dump(report,open(os.path.join(REVIEW,'build.json'),'w'),indent=2)
 bpy.ops.wm.save_as_mainfile(filepath=os.path.join(ROOT,'art/characters/male-player-working-v2.blend'))
 print('RESULT '+json.dumps(report))
if __name__=='__main__':main()
