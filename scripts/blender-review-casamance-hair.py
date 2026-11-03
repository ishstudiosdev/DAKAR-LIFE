import bpy,os
from mathutils import Vector
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT=os.path.join(ROOT,'art/characters/casamance-intake')
bpy.ops.wm.open_mainfile(filepath=os.path.join(OUT,'male-pilot.blend'))
head=bpy.data.objects['face-M'];pts=[head.matrix_world@v.co for v in head.data.vertices];center=sum(pts,Vector())/len(pts)
scene=bpy.context.scene;scene.render.engine='BLENDER_EEVEE';scene.eevee.taa_render_samples=32;scene.render.resolution_x=640;scene.render.resolution_y=640;scene.render.resolution_percentage=100
scene.world.color=(.18,.18,.18)
cam=bpy.data.objects.new('Review camera',bpy.data.cameras.new('Review camera'));scene.collection.objects.link(cam);scene.camera=cam;cam.data.type='ORTHO';cam.data.ortho_scale=.39
for pos,power in [((-3,-4,4),450),((3,-2,3),300)]:
 data=bpy.data.lights.new('Review light','AREA');data.energy=power;data.size=4;o=bpy.data.objects.new(data.name,data);scene.collection.objects.link(o);o.location=pos;o.rotation_euler=(center-o.location).to_track_quat('-Z','Y').to_euler()
for label,offset in [('front',(0,-3,0)),('side',(3,0,0)),('back',(0,3,0))]:
 cam.location=center+Vector(offset);cam.rotation_euler=(center-cam.location).to_track_quat('-Z','Y').to_euler();scene.render.filepath=os.path.join(OUT,'crop-'+label+'.png');bpy.ops.render.render(write_still=True)
print('RESULT hair review rendered')
