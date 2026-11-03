import bpy,json,os
from mathutils import Vector
root=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
out=os.path.join(root,'.local-data/vertex-pack')
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
scene=bpy.context.scene;scene.render.engine='BLENDER_EEVEE';scene.eevee.taa_render_samples=16
scene.render.resolution_x=1600;scene.render.resolution_y=900;scene.render.resolution_percentage=100
scene.world.color=(.2,.2,.2)
mat=bpy.data.materials.new('Review clay');mat.diffuse_color=(.48,.32,.21,1)
for stage,depth in [('front',0),('side',0),('back',0)]:
 objects=[]
 data=json.load(open(os.path.join(out,'poses.json')))
 for i,item in enumerate(data):
  for part in item['meshes']:
   mesh=bpy.data.meshes.new('posed');mesh.from_pydata(part['vertices'],[],part['faces']);mesh.update()
   obj=bpy.data.objects.new(item['sex']+' '+item['pose'],mesh);scene.collection.objects.link(obj);obj.location.x=(i%4-1.5)*.75;obj.location.z=-(i//4)*1.85;obj.rotation_euler.z={'front':0,'side':1.570796,'back':3.141593}[stage];mesh.materials.append(mat);objects.append(obj)
   for p in mesh.polygons:p.use_smooth=True
 if not scene.camera:
  cam=bpy.data.cameras.new('camera');cam.type='ORTHO';cam.ortho_scale=7.0;obj=bpy.data.objects.new('camera',cam);scene.collection.objects.link(obj);obj.location=(0,-6,2.2);obj.rotation_euler=(Vector((0,0,.95))-obj.location).to_track_quat('-Z','Y').to_euler();scene.camera=obj
  for pos,power in [((-3,-4,5),800),((4,-1,3),500)]:
   light=bpy.data.lights.new('softbox','AREA');light.energy=power;light.size=4;obj=bpy.data.objects.new('light',light);scene.collection.objects.link(obj);obj.location=pos;obj.rotation_euler=(Vector((0,0,1))-obj.location).to_track_quat('-Z','Y').to_euler()
 scene.camera.location=({'front':Vector((0,-7,.2)),'side':Vector((0,-7,.2)),'back':Vector((0,-7,.2))}[stage]);scene.camera.rotation_euler=(Vector((0,0,0))-scene.camera.location).to_track_quat('-Z','Y').to_euler()
 scene.render.filepath=os.path.join(out,'posture-'+stage+'.png');bpy.ops.render.render(write_still=True)
 for obj in objects:bpy.data.objects.remove(obj,do_unlink=True)
print('RESULT posture comparison rendered')
