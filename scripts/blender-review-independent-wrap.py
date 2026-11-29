"""Render the isolated headwrap/outfit combination from three angles."""
import bpy,os
from mathutils import Vector
out=os.path.abspath('.local-data/vertex-pack')
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=os.path.join(out,'npc-independent-wrap-study.glb'))
for obj in bpy.data.objects:
 if obj.name in ('StarterAfro','MeshyCornrows','MariemeBun'): obj.hide_render=True
s=bpy.context.scene;s.render.engine='BLENDER_EEVEE';s.render.resolution_x=450;s.render.resolution_y=700
s.world=bpy.data.worlds.new('World');s.world.color=(.18,.18,.18)
cam=bpy.data.objects.new('Camera',bpy.data.cameras.new('Camera'));s.collection.objects.link(cam);s.camera=cam;cam.data.type='ORTHO';cam.data.ortho_scale=1.95
for pos in [(-3,-4,4),(3,-1,4)]:
 light=bpy.data.lights.new('Soft','AREA');light.energy=350;light.size=4;o=bpy.data.objects.new('Soft',light);s.collection.objects.link(o);o.location=pos;o.rotation_euler=(Vector((0,0,.9))-o.location).to_track_quat('-Z','Y').to_euler()
for label,pos in [('front',(1,-5,1.2)),('side',(5,0,1.2)),('back',(0,5,1.2))]:
 cam.location=pos;cam.rotation_euler=(Vector((0,0,.85))-cam.location).to_track_quat('-Z','Y').to_euler()
 s.render.filepath=os.path.join(out,'npc-independent-wrap-'+label+'.png');bpy.ops.render.render(write_still=True)
for obj in bpy.data.objects:
 if obj.type=='MESH' and obj.data.shape_keys:
  key=obj.data.shape_keys.key_blocks.get('Wide Head')
  if key:key.value=.5
cam.data.ortho_scale=.55;cam.location=(1,-5,1.5);cam.rotation_euler=(Vector((0,0,1.46))-cam.location).to_track_quat('-Z','Y').to_euler()
s.render.filepath=os.path.join(out,'npc-independent-wrap-wide-head.png');bpy.ops.render.render(write_still=True)
body=bpy.data.objects['MESH - Female Basemesh'];bone=body.parent.pose.bones.get('DEF-spine.006')
assert bone,'Head bone missing'
bone.rotation_mode='XYZ';bone.rotation_euler[1]=.35
s.render.filepath=os.path.join(out,'npc-independent-wrap-head-turn.png');bpy.ops.render.render(write_still=True)
