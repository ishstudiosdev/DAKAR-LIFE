import bpy, sys, math
from mathutils import Vector
source,output=sys.argv[sys.argv.index('--')+1:][:2]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=source)
scene=bpy.context.scene
scene.render.engine='CYCLES'
scene.cycles.samples=12
scene.render.resolution_x=800;scene.render.resolution_y=800;scene.render.resolution_percentage=100
scene.world=bpy.data.worlds.new('Review world');scene.world.color=(.25,.25,.25)
for pos,power,size in [((4,-6,6),1200,5),((-5,-3,3),800,5)]:
 data=bpy.data.lights.new('Review','AREA');data.energy=power;data.shape='DISK';data.size=size
 obj=bpy.data.objects.new('Review',data);scene.collection.objects.link(obj);obj.location=pos;obj.rotation_euler=(Vector((0,0,0))-obj.location).to_track_quat('-Z','Y').to_euler()
data=bpy.data.cameras.new('Review camera');cam=bpy.data.objects.new('Review camera',data);scene.collection.objects.link(cam)
cam.location=(3,-5,2.5);cam.rotation_euler=(-cam.location).to_track_quat('-Z','Y').to_euler();data.type='ORTHO';data.ortho_scale=3.3;scene.camera=cam
scene.render.image_settings.file_format='PNG';scene.render.filepath=output
bpy.ops.render.render(write_still=True)
