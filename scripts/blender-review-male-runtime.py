"""Render snapshots evaluated by the actual Three.js runtime, including morphs.
This catches retargeting errors that a successful clip parse cannot establish.
"""
import bpy,json,os,glob,math,bmesh
from mathutils import Vector
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT=os.path.join(ROOT,'art/characters/male-build-review')
for obj in list(bpy.data.objects):bpy.data.objects.remove(obj,do_unlink=True)
scene=bpy.context.scene;scene.render.engine='BLENDER_EEVEE';scene.eevee.taa_render_samples=24
scene.render.resolution_x=400;scene.render.resolution_y=500;scene.render.resolution_percentage=100
scene.world.color=(.16,.16,.16);scene.view_settings.view_transform='AgX'
data=bpy.data.cameras.new('RuntimeReview');data.type='ORTHO'
camera=bpy.data.objects.new('RuntimeReview',data);scene.collection.objects.link(camera);scene.camera=camera
for name,loc,power in [('Key',(-3,-4,4),350),('Fill',(3,-2,3),220),('Rim',(1,3,3),280)]:
 light=bpy.data.lights.new(name,'AREA');light.energy=power;light.size=3
 obj=bpy.data.objects.new(name,light);scene.collection.objects.link(obj);obj.location=loc;obj.rotation_euler=(Vector((0,0,1))-obj.location).to_track_quat('-Z','Y').to_euler()
def material(info,tone):
 mat=bpy.data.materials.new(info['name']);bsdf=mat.node_tree.nodes.get('Principled BSDF')
 bsdf.inputs['Metallic'].default_value=0;bsdf.inputs['Roughness'].default_value=.82;bsdf.inputs['Specular IOR Level'].default_value=.25
 bsdf.inputs['Base Color'].default_value=(*info['color'],1)
 if info['atlas']:
  node=mat.node_tree.nodes.new('ShaderNodeTexImage');node.image=bpy.data.images.load(os.path.join(ROOT,'public/avatars/male/skin-'+tone+'.png'),check_existing=True)
  mat.node_tree.links.new(node.outputs['Color'],bsdf.inputs['Base Color'])
 return mat
files=[]
for prefix in ['pose-','face-','eyes-','nose-','mouth-','crop','bald','wardrobe']:
 files+=glob.glob(os.path.join(OUT,prefix+'*.json'))
for path in files:
 snap=json.load(open(path));objects=[]
 for info in snap['meshes']:
  p=info['position'];coords=[(p[i],-p[i+2],p[i+1]) for i in range(0,len(p),3)]
  idx=info['index'];faces=[idx[i:i+3] for i in range(0,len(idx),3)]
  mesh=bpy.data.meshes.new(info['name']);mesh.from_pydata(coords,[],faces);mesh.update()
  if info['uv']:
   layer=mesh.uv_layers.new();uv=info['uv']
   for loop in mesh.loops:layer.data[loop.index].uv=(uv[loop.vertex_index*2],1-uv[loop.vertex_index*2+1])
  # Recover smooth surface normals across exported UV splits without changing
  # any position in the runtime snapshot.
  bm=bmesh.new();bm.from_mesh(mesh);bmesh.ops.remove_doubles(bm,verts=list(bm.verts),dist=.000001);bm.normal_update();bm.to_mesh(mesh);bm.free()
  for poly in mesh.polygons:poly.use_smooth=True
  obj=bpy.data.objects.new(info['name'],mesh);scene.collection.objects.link(obj);objects.append(obj);mesh.materials.append(material(info,snap['tone']))
 name=snap['name'];head=any(name.startswith(x) for x in ['face-','eyes-','nose-','mouth-','crop','bald'])
 target=Vector((0,-.01,1.64) if head else (0,0,.90));data.ortho_scale=.39 if head else 2.2
 # Sleep needs a lower framing to include the actual root-relative pose.
 if name=='pose-sleep':target=Vector((0,0,1.0));data.ortho_scale=2.65
 camera.location=target+Vector((0,-4,0));camera.rotation_euler=(target-camera.location).to_track_quat('-Z','Y').to_euler()
 scene.render.filepath=os.path.join(OUT,'runtime-'+name+'.png');bpy.ops.render.render(write_still=True)
 for obj in objects:
  mesh=obj.data;bpy.data.objects.remove(obj,do_unlink=True);bpy.data.meshes.remove(mesh)
print('RESULT '+str(len(files))+' actual-runtime review images rendered')
