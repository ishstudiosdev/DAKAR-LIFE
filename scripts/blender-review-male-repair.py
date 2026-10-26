import bpy,os,math
from mathutils import Vector
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT=os.path.join(ROOT,'art/characters/male-repair-review')
bpy.ops.wm.open_mainfile(filepath=os.path.join(ROOT,'art/characters/male-player-working-v3.blend'))
rig=next(o for o in bpy.data.objects if o.type=='ARMATURE');rig.data.pose_position='REST'
scene=bpy.context.scene;scene.render.engine='BLENDER_EEVEE';scene.eevee.taa_render_samples=32
scene.render.resolution_x=640;scene.render.resolution_y=720;scene.render.resolution_percentage=100
scene.world.color=(.15,.15,.15);scene.view_settings.view_transform='AgX'
data=bpy.data.cameras.new('RepairReview');data.type='ORTHO'
camera=bpy.data.objects.new('RepairReview',data);scene.collection.objects.link(camera);scene.camera=camera
for name,loc,power in [('Key',(-3,-4,4),350),('Fill',(3,-2,3),220),('Rim',(1,3,3),280)]:
 light=bpy.data.lights.new(name,'AREA');light.energy=power;light.size=3
 obj=bpy.data.objects.new(name,light);scene.collection.objects.link(obj);obj.location=loc
 obj.rotation_euler=(Vector((0,0,1))-obj.location).to_track_quat('-Z','Y').to_euler()
offsets={'front':(0,-4,0),'left':(4,0,0),'right':(-4,0,0),'back':(0,4,0),'three-quarter':(3,-3,0)}
def render(name,view='front',frame='head'):
 target=Vector((0,0,1.64) if frame=='head' else (0,0,.92) if frame=='body' else (0,0,1.31))
 data.ortho_scale=.42 if frame=='head' else 2.15 if frame=='body' else .70
 camera.location=target+Vector(offsets[view]);camera.rotation_euler=(target-camera.location).to_track_quat('-Z','Y').to_euler()
 scene.render.filepath=os.path.join(OUT,name+'.png');bpy.ops.render.render(write_still=True)
for part in ['top','pants','shoes']:bpy.data.objects['male-'+part+'-alternate'].hide_render=True
bpy.data.objects['male-scalp'].hide_render=False
render('body-front',frame='body');render('body-back','back','body')
render('shirt-front',frame='shirt');render('shirt-back','back','shirt')
render('braids-front');render('braids-left','left')
bpy.data.objects['male-hair'].hide_render=True
for view in offsets:render('bald-'+view,view)
bpy.data.objects['male-crop'].hide_render=False
for view in ['front','left','back']:render('crop-'+view,view)
# Grey clay distinguishes an actual opening from a painted false hole.
clay=bpy.data.materials.new('RepairClay');clay.diffuse_color=(.32,.32,.32,1)
scene.view_layers[0].material_override=clay
render('clay-shirt-front',frame='shirt');render('clay-skull-left','left');render('clay-skull-back','back')
scene.view_layers[0].material_override=None
for obj in bpy.data.objects:
 if obj.type=='MESH':obj.hide_render=obj.name not in ['male-top','male-scalp']
render('isolated-top',frame='shirt')
for obj in bpy.data.objects:
 if obj.type=='MESH':
  points=[obj.matrix_world@v.co for v in obj.data.vertices]
  print('BOUNDS',obj.name,min(p.z for p in points),max(p.z for p in points))
print('RESULT Multi-angle male repair review saved')
