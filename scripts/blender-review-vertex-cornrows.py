import bpy,os
from mathutils import Vector
root=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));out=os.path.join(root,'.local-data/vertex-pack')
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
bpy.ops.import_scene.gltf(filepath=os.path.join(out,'female-rigged.glb'))

for o in bpy.data.objects:
 if o.name.startswith('StarterAfro'):o.hide_render=True
s=bpy.context.scene;s.render.engine='BLENDER_EEVEE';s.eevee.taa_render_samples=24;s.render.resolution_x=700;s.render.resolution_y=700;s.render.resolution_percentage=100;s.world.color=(.15,.15,.15)
cam=bpy.data.objects.new('review',bpy.data.cameras.new('review'));s.collection.objects.link(cam);s.camera=cam;cam.data.type='ORTHO';cam.data.ortho_scale=.58
for pos in [(-2,-3,4),(2,-1,3)]:
 l=bpy.data.lights.new('soft','AREA');l.energy=150;l.size=3;o=bpy.data.objects.new('soft',l);s.collection.objects.link(o);o.location=pos;o.rotation_euler=(Vector((0,0,1.5))-o.location).to_track_quat('-Z','Y').to_euler()
for name,offset in [('front',(0,-3,0)),('side',(3,0,0)),('back',(0,3,0)),('below',(0,-2,-1))]:
 target=Vector((0,0,1.44));cam.location=target+Vector(offset);cam.rotation_euler=(target-cam.location).to_track_quat('-Z','Y').to_euler();s.render.filepath=os.path.join(out,'cornrows-'+name+'.png');bpy.ops.render.render(write_still=True)


