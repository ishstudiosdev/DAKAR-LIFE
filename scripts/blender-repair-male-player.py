"""Male v3: bounded skin/cloth masks and a closed, anatomical cranium.

Adult stylized male, native 1.8m rig. Preserve facial identity and all source
files. Cranium: crown 1.777m, temple width about .158m, rear depth about .108m.
The v2 scalp incorrectly used braid-boundary points as skull measurements.
"""
import bpy,bmesh,os,json,math,random,importlib.util,sys
import numpy as np
from mathutils import Vector,Matrix
sys.path.insert(0,os.path.dirname(os.path.abspath(__file__)))
from male_head_surface import build_head
from male_shirt_surface import rebuild_shirt
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT=os.path.join(ROOT,'public/avatars/male/v3')
REVIEW=os.path.join(ROOT,'art/characters/male-repair-review')
spec=importlib.util.spec_from_file_location('male_forms',os.path.join(ROOT,'scripts/blender-build-male-player.py'))
forms=importlib.util.module_from_spec(spec);spec.loader.exec_module(forms)
TONES=forms.TONES
def solid_material(name,color,roughness=.8):
 mat=bpy.data.materials.new(name);mat.diffuse_color=(*color,1)
 node=mat.node_tree.nodes.get('Principled BSDF');node.inputs['Base Color'].default_value=mat.diffuse_color
 node.inputs['Roughness'].default_value=roughness;node.inputs['Metallic'].default_value=0;node.inputs['Specular IOR Level'].default_value=.25
 return mat

def bind_surface(name,vertices,faces,rig,material):
 mesh=bpy.data.meshes.new(name);mesh.from_pydata(vertices,[],faces);mesh.update()
 # Build winding explicitly, then use Blender's consistent outward normals.
 bm=bmesh.new();bm.from_mesh(mesh);bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces));bm.to_mesh(mesh);bm.free()
 for poly in mesh.polygons:poly.use_smooth=True
 obj=bpy.data.objects.new(name,mesh);bpy.context.collection.objects.link(obj);obj.parent=rig;obj.matrix_world=Matrix.Identity(4)
 head=obj.vertex_groups.new(name='mixamorig:Head');neck=obj.vertex_groups.new(name='mixamorig:Neck')
 for v in mesh.vertices:
  weight=forms.smooth(1.49,1.56,v.co.z)
  if weight>0:head.add([v.index],weight,'REPLACE')
  if weight<1:neck.add([v.index],1-weight,'REPLACE')
 modifier=obj.modifiers.new('Native male rig','ARMATURE');modifier.object=rig
 mesh.materials.append(material);return obj

def main():
 os.makedirs(OUT,exist_ok=True);os.makedirs(REVIEW,exist_ok=True)
 for o in list(bpy.data.objects):bpy.data.objects.remove(o,do_unlink=True)
 bpy.ops.import_scene.gltf(filepath=os.path.join(ROOT,'public/avatars/male/meshy-male-rigged-v1.glb'))
 rig=next(o for o in bpy.data.objects if o.type=='ARMATURE');rig.data.pose_position='REST'
 ad=rig.animation_data_create();ad.action=None
 for track in ad.nla_tracks:track.mute=True
 shapes={b.custom_shape for b in rig.pose.bones if b.custom_shape}
 for b in rig.pose.bones:b.custom_shape=None
 for o in shapes:bpy.data.objects.remove(o,do_unlink=True)
 source=next(o for o in bpy.data.objects if o.type=='MESH')
 bm=bmesh.new();bm.from_mesh(source.data);bmesh.ops.remove_doubles(bm,verts=list(bm.verts),dist=.001)
 bm.normal_update();bm.to_mesh(source.data);bm.free()
 # Imported custom normals must not override the new smooth surface normals.
 source.data.normals_split_custom_set([(0,0,0)]*len(source.data.loops))
 bpy.context.view_layer.update();mw=source.matrix_world.copy();inv=mw.inverted()
 old_material=source.data.materials[0]
 image=next(n.image for n in old_material.node_tree.nodes if n.type=='TEX_IMAGE')
 native_w,native_h=image.size;native=np.empty(native_w*native_h*4,np.float32);image.pixels.foreach_get(native)
 scalp,head_images,head_point=build_head(source,rig,native.reshape(native_h,native_w,4),OUT,TONES,forms.smooth)
 del native
 image.scale(2048,2048);w,h=image.size
 pixels=np.empty(w*h*4,np.float32);image.pixels.foreach_get(pixels);pixels=pixels.reshape(h,w,4);rgb=pixels[:,:,:3]
 uv=source.data.uv_layers.active.data
 world=np.array([list(mw@v.co) for v in source.data.vertices])
 parts={k:[] for k in ['body','hair','top','pants','shoes']};discard=[]
 skin_roi=np.zeros((h,w),np.float32);cloth_roi=np.zeros_like(skin_roi);coverage=np.zeros_like(skin_roi)
 feature_roi=np.zeros_like(skin_roi);hair_roi=np.zeros_like(skin_roi);eye_roi=np.zeros_like(skin_roi)
 eye_points=[]
 for poly in source.data.polygons:
  ids=list(poly.vertices);points=world[ids];p=points.mean(0)
  tex=np.array([uv[i].uv[:] for i in poly.loop_indices]);mean=tex.mean(0)
  sample=rgb[min(h-1,max(0,int(mean[1]*h))),min(w-1,max(0,int(mean[0]*w)))];r,g,b=sample
  x,y,z=p;azimuth=math.atan2(x,-(y-.015));hairline=1.635+.080*math.cos(azimuth)
  dark=max(r,g,b)<.14
  actual_collar=1.10<z<1.50 and abs(y)<.075 and (abs(x)>.052 or abs(y)>.047)
  head_owned=abs(x)<.24 and z>1.44 and not actual_collar
  ear=False # Ears are rebuilt as closed, fitted surfaces with the head.
  native_hair=(z>1.485 and (z>hairline or y>.045) and sample.max()<.32 and abs(float(r-g))<.10) or (z>1.44 and y>.075 and abs(x)<.14)
  if native_hair:part='hair'
  elif actual_collar and abs(x)<.19:part='top'
  elif head_owned and not ear:discard.append(poly.index);continue
  elif z<.15:part='shoes'
  elif .205<z<1.0 and abs(x)<.34:part='pants'
  elif 1.0<z<1.15 and abs(x)<.30 and r>.25 and g>.20 and b<g*.82:part='pants'
  elif 1.0<z<1.50 and abs(x)<.36 and abs(float(r-g))<.075 and abs(float(g-b))<.070:part='top'
  else:part='body'
  parts[part].append(poly.index)
  # A position-based mask prevents warm pixels in the shirt being treated as
  # skin. Colour alone caused the v2 torn-shirt appearance.
  tri=tex*[w-1,h-1]
  low=np.maximum(0,np.floor(tri.min(0)).astype(int));high=np.minimum([w-1,h-1],np.ceil(tri.max(0)).astype(int))
  xx,yy=np.meshgrid(np.arange(low[0],high[0]+1),np.arange(low[1],high[1]+1))
  a,b,c=tri;den=(b[1]-c[1])*(a[0]-c[0])+(c[0]-b[0])*(a[1]-c[1])
  if abs(den)<1e-7:continue
  u=((b[1]-c[1])*(xx-c[0])+(c[0]-b[0])*(yy-c[1]))/den
  v=((c[1]-a[1])*(xx-c[0])+(a[0]-c[0])*(yy-c[1]))/den
  inside=(u>=-.005)&(v>=-.005)&(u+v<=1.005)
  occupied=coverage[low[1]:high[1]+1,low[0]:high[0]+1];occupied[inside]=1
  pos=u[:,:,None]*points[0]+v[:,:,None]*points[1]+(1-u-v)[:,:,None]*points[2]
  ax=np.abs(pos[:,:,0]);zz=pos[:,:,2];yyworld=pos[:,:,1]
  original=rgb[low[1]:high[1]+1,low[0]:high[0]+1]
  skin_hue=(original[:,:,0]>original[:,:,1]*1.12)&(original[:,:,0]>original[:,:,2]*1.20)
  along_arm=((ax-.186)*.117+(1.405-zz)*.214)/(.117**2+.214**2)
  skin=((zz>1.50)&(ax<.14))|((zz>1.445)&(ax<.062)&skin_hue)|((ax>.20)&(zz>.90)&(along_arm>.38)&skin_hue)|((ax>.20)&(zz>.90)&(along_arm>.77))|((zz>.15)&(zz<.205))
  cloth=((zz>1.02)&(zz<1.50)&(ax<.36))&~skin
  eye=(np.abs(ax-.0385)<.025)&(np.abs(zz-1.649)<.015)&(yyworld<-.045)
  features=((np.abs(ax-.0385)<.030)&(zz>1.633)&(zz<1.690)&(yyworld<-.045))|((ax<.026)&(zz>1.592)&(zz<1.615)&(yyworld<-.085))
  if part=='top':skin[:]=False;cloth[:]=True
  if part in ['shoes','pants']:skin[:]=False;cloth[:]=False
  ss=skin_roi[low[1]:high[1]+1,low[0]:high[0]+1];ss[inside&skin]=1
  cc=cloth_roi[low[1]:high[1]+1,low[0]:high[0]+1];cc[inside&cloth&~skin]=1
  ff=feature_roi[low[1]:high[1]+1,low[0]:high[0]+1];ff[inside&features]=1
  ee=eye_roi[low[1]:high[1]+1,low[0]:high[0]+1];ee[inside&eye]=1
  if part=='hair':
   hh=hair_roi[low[1]:high[1]+1,low[0]:high[0]+1];hh[inside]=1
  if z>1.60 and abs(x)<.07 and y<-.03 and sample.max()>.55 and np.ptp(sample)<.14:eye_points.append(p.tolist())
 # Preserve the original eye/eyebrow/hair colours; skin is flat albedo, lit by
 # the same scene as the female. Clothing receives no skin tint.
 protected=((feature_roi>0)&(rgb.max(2)<.22))|((eye_roi>0)&(rgb.max(2)>.55)&((rgb.max(2)-rgb.min(2))<.20))|((hair_roi>0)&(rgb.max(2)<.25))
 mask=skin_roi*(~protected)
 gray=((rgb.max(2)-rgb.min(2))<.11)|((rgb.max(2)-rgb.min(2))<rgb.max(2)*.3)
 cloth=cloth_roi*gray
 for _ in range(4):
  mask=np.maximum.reduce([mask,np.roll(mask,1,0),np.roll(mask,-1,0),np.roll(mask,1,1),np.roll(mask,-1,1)])*skin_roi*(~protected)
  cloth=np.maximum.reduce([cloth,np.roll(cloth,1,0),np.roll(cloth,-1,0),np.roll(cloth,1,1),np.roll(cloth,-1,1)])*cloth_roi
 # Opaque colour maps: alpha cannot expose a background through a shirt.
 cleaned=pixels.copy();cleaned[:,:,3]=1
 cleaned[:,:,:3]=rgb*(1-cloth[:,:,None])+np.array([.28,.285,.29])*cloth[:,:,None]
 tone_images=[]
 for tone in TONES:
  color=np.array([int(tone[i:i+2],16)/255 for i in [0,2,4]])
  result=cleaned.copy();result[:,:,:3]=result[:,:,:3]*(1-mask[:,:,None])+color*mask[:,:,None]
  # Bleed final colours into empty UV gutters, not skin masks into garments.
  # Only uncovered texels change; neighbouring valid chart pixels stay intact.
  valid=coverage>0
  for _ in range(10):
   filled=valid.copy();padded=result.copy()
   for axis,shift in [(0,1),(0,-1),(1,1),(1,-1)]:
    neighbour=np.roll(valid,shift,axis);take=(~filled)&neighbour
    padded[take]=np.roll(result,shift,axis)[take];filled|=take
   result=padded;valid=filled
  im=bpy.data.images.new('male-v3-skin-'+tone,width=w,height=h)
  im.pixels.foreach_set(result.reshape(-1));im.filepath_raw=os.path.join(OUT,'skin-'+tone+'.png');im.file_format='PNG';im.save();im.pack();tone_images.append(im)
 rgba=np.ones((h,w,4),np.float32);rgba[:,:,:3]=cloth[:,:,None]
 cm=bpy.data.images.new('male-v3-cloth-mask',width=w,height=h);cm.colorspace_settings.name='Non-Color'
 cm.pixels.foreach_set(rgba.reshape(-1));cm.filepath_raw=os.path.join(OUT,'cloth-mask.png');cm.file_format='PNG';cm.save()
 mat=solid_material('male-atlas',(1,1,1));tex=mat.node_tree.nodes.new('ShaderNodeTexImage');tex.image=tone_images[2]
 mat.node_tree.links.new(tex.outputs['Color'],mat.node_tree.nodes.get('Principled BSDF').inputs['Base Color'])
 built=[]
 for part,indices in parts.items():
  obj=source.copy();obj.data=source.data.copy();obj.name='male-'+part;bpy.context.collection.objects.link(obj)
  bm=bmesh.new();bm.from_mesh(obj.data);bm.faces.ensure_lookup_table();keep=set(indices)
  bmesh.ops.delete(bm,geom=[f for f in bm.faces if f.index not in keep],context='FACES')
  bmesh.ops.delete(bm,geom=[v for v in bm.verts if not v.link_faces],context='VERTS');bm.to_mesh(obj.data);bm.free()
  obj.data.normals_split_custom_set([(0,0,0)]*len(obj.data.loops))
  if part in ['body','hair']:
   # A centroid-only classifier can retain long triangles that span from the
   # torso into the old neck. Clip those remnants at their actual boundary.
   bm=bmesh.new();bm.from_mesh(obj.data);bmesh.ops.transform(bm,matrix=mw,verts=list(bm.verts))
   height=1.44 if part=='body' else 1.57
   bmesh.ops.bisect_plane(bm,geom=list(bm.verts)+list(bm.edges)+list(bm.faces),dist=.000001,plane_co=(0,0,height),plane_no=(0,0,1),clear_outer=part=='body',clear_inner=part=='hair')
   bmesh.ops.transform(bm,matrix=inv,verts=list(bm.verts));bm.to_mesh(obj.data);bm.free()
  if part=='top':rebuild_shirt(obj)
  for p in obj.data.polygons:p.use_smooth=True
  obj.data.materials.clear()
  if part=='top':
   srgb=np.array([.28,.285,.29]);linear=((srgb+.055)/1.055)**2.4
   obj.data.materials.append(solid_material('male-shirt-original',tuple(linear)))
  else:obj.data.materials.append(mat)
  built.append(obj)
 bpy.data.objects.remove(source,do_unlink=True)
 for part,color in [('top',None),('pants',(.055,.066,.085)),('shoes',(.63,.54,.40))]:
  original=next(o for o in built if o.name=='male-'+part);obj=original.copy();obj.data=original.data.copy();obj.name='male-'+part+'-alternate';bpy.context.collection.objects.link(obj)
  if part=='pants':
   for vertex in obj.data.vertices:
    p=mw@vertex.co;factor=.17*forms.bell(p.z,.55,.32);center=math.copysign(.145,p.x)
    p.x=center+(p.x-center)*(1-factor);p.y*=1-factor*.5;vertex.co=inv@p
  if part=='top':color=(.00715,.0253,.05885)
  if color:obj.data.materials.clear();obj.data.materials.append(solid_material('male-'+part+'-alternate',color))
  obj.hide_render=True;built.append(obj)
 # Face and skull are one continuous surface; no original face sheet overlaps
 # this head. The original male facial depth is sampled, not replaced by a ball.
 built.append(scalp);segments=96
 # Close crop follows the new head profile, not the original hanging braids.
 hv=[];hf=[];rows=28
 for row in range(rows):
  for i in range(segments):
   theta=i/segments*math.tau;base=1.637+.078*math.cos(theta)
   z=base+(1.777-base)*math.sin(row/rows*math.pi/2)
   hv.append(head_point(theta,z,.0015))
 for row in range(rows-1):
  for i in range(segments):
   a=row*segments+i;b=row*segments+(i+1)%segments;hf.append((a,b,b+segments,a+segments))
 hv.append(Vector((0,.003,1.779)));top=len(hv)-1
 for i in range(segments):hf.append((top,(rows-1)*segments+i,(rows-1)*segments+(i+1)%segments))
 rng=random.Random(250126)
 for row in range(1,23):
  t=row/25;count=max(12,round(80*math.cos(t*math.pi/2)))
  for i in range(count):
   theta=(i+rng.random()*.7)/count*math.tau;base=1.637+.078*math.cos(theta)
   z=base+(1.777-base)*math.sin(t*math.pi/2);center=head_point(theta,z,.0018)
   normal=Vector((center.x,center.y-.003,(center.z-1.67)*.8)).normalized()
   tangent=normal.cross(Vector((0,0,1))).normalized();cross=normal.cross(tangent).normalized()
   r=rng.uniform(.0018,.0028);start=len(hv)
   hv.extend([center+tangent*r,center+cross*r,center-tangent*r,center-cross*r,center+normal*r*.8,center-normal*r*.3])
   for j in range(4):hf.extend([(start+j,start+(j+1)%4,start+4),(start+(j+1)%4,start+j,start+5)])
 crop=bind_surface('male-crop',hv,hf,rig,solid_material('male-short-hair',(.009,.006,.004),.9));crop.hide_render=True;built.append(crop)
 bpy.context.view_layer.update()
 for obj in built:forms.add_keys(obj)
 # Check the rebuilt skull as a surface, independently of texture appearance.
 bm=bmesh.new();bm.from_mesh(scalp.data);boundary=sum(e.is_boundary for e in bm.edges);nonmanifold=sum(not e.is_manifold for e in bm.edges);bm.free()
 assert boundary==0 and nonmanifold==0,(boundary,nonmanifold)
 rig.data.pose_position='POSE';bpy.ops.object.select_all(action='DESELECT')
 for obj in built+[rig]:obj.select_set(True)
 bpy.context.view_layer.objects.active=rig
 bpy.ops.export_scene.gltf(filepath=os.path.join(OUT,'male-player-v3.glb'),use_selection=True,export_format='GLB',export_animations=False,export_morph=True,export_yup=True)
 bpy.ops.wm.save_as_mainfile(filepath=os.path.join(ROOT,'art/characters/male-player-working-v3.blend'))
 report={'skullBoundaryEdges':boundary,'skullNonManifoldEdges':nonmanifold,'discardedOldRearTriangles':len(discard),'parts':{o.name:len(o.data.polygons) for o in built},'headSurface':'continuous face/skull/neck with closed ear shells','sourceUntouched':True}
 json.dump(report,open(os.path.join(REVIEW,'build.json'),'w'),indent=2);print('RESULT '+json.dumps(report))
if __name__=='__main__':main()
