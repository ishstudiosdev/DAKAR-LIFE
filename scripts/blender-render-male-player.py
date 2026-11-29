import bpy, os, math
from mathutils import Vector
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT=os.path.join(ROOT,'art/characters/male-build-review')
bpy.ops.wm.open_mainfile(filepath=os.path.join(ROOT,'art/characters/male-player-working-v2.blend'))
rig=next(o for o in bpy.data.objects if o.type=='ARMATURE');rig.data.pose_position='REST'
scene=bpy.context.scene;scene.render.engine='BLENDER_EEVEE';scene.eevee.taa_render_samples=24
scene.render.resolution_x=540;scene.render.resolution_y=720;scene.render.resolution_percentage=100
scene.world.color=(.15,.15,.15);scene.view_settings.view_transform='AgX'
camera_data=bpy.data.cameras.new('MaleBuildReview');camera_data.type='ORTHO'
camera=bpy.data.objects.new('MaleBuildReview',camera_data);scene.collection.objects.link(camera);scene.camera=camera
for name,loc,power in [('Key',(-3,-4,4),350),('Fill',(3,-2,3),220),('Rim',(1,3,3),280)]:
 data=bpy.data.lights.new(name,'AREA');data.energy=power;data.shape='DISK';data.size=3
 ob=bpy.data.objects.new(name,data);scene.collection.objects.link(ob);ob.location=loc
 ob.rotation_euler=(Vector((0,0,1))-ob.location).to_track_quat('-Z','Y').to_euler()
def render(name,head=False,side=False):
 target=Vector((0,-.005,1.64) if head else (0,0,.92));camera_data.ortho_scale=.40 if head else 2.15
 camera.location=target+Vector((3,-3,0) if side else (0,-4,0));camera.rotation_euler=(target-camera.location).to_track_quat('-Z','Y').to_euler()
 scene.render.filepath=os.path.join(OUT,name+'.png');bpy.ops.render.render(write_still=True)
render('body');render('head',True);render('head-three-quarter',True,True)
for part in ['top','pants','shoes']:
 bpy.data.objects['male-'+part].hide_render=True;bpy.data.objects['male-'+part+'-alternate'].hide_render=False
render('alternate-outfit')
bpy.data.objects['male-hair'].hide_render=True
bpy.data.objects['male-scalp'].hide_render=False;bpy.data.objects['male-crop'].hide_render=False
render('short-hair',True);render('short-hair-side',True,True)
print('RESULT Male build review renders saved')
