import bpy,os
from mathutils import Vector
out=os.path.abspath('.local-data/vertex-pack');bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.gltf(filepath=os.path.join(out,os.environ.get('FATOU_REVIEW_OUTPUT','fatou-review.glb')))
for o in bpy.data.objects:
 if o.name in ['StarterAfro','FatouHijab'] or (o.name=='MeshyCornrows' and not os.environ.get('FATOU_SHOW_HAIR')):o.hide_render=True
s=bpy.context.scene;s.world=bpy.data.worlds.new('World');s.world.color=(.15,.15,.15);s.render.engine='BLENDER_EEVEE';s.render.resolution_x=700;s.render.resolution_y=850;s.render.resolution_percentage=100
cam=bpy.data.objects.new('Review',bpy.data.cameras.new('Review'));s.collection.objects.link(cam);s.camera=cam;cam.data.type='ORTHO';cam.data.ortho_scale=2.0
for pos in [(-3,-4,5),(3,-1,3)]:
 l=bpy.data.lights.new('Light','AREA');l.energy=400;l.size=4;o=bpy.data.objects.new('Light',l);s.collection.objects.link(o);o.location=pos;o.rotation_euler=(Vector((0,0,.9))-o.location).to_track_quat('-Z','Y').to_euler()
for name,pos in [('front',(0,-5,1)),('side',(5,0,1)),('back',(0,5,1)),('below',(0,4,-1.2))]:
 cam.location=pos;cam.rotation_euler=(Vector((0,0,.85))-cam.location).to_track_quat('-Z','Y').to_euler();s.render.filepath=os.path.join(out,os.environ.get('FATOU_RENDER_PREFIX','fatou-vertex-')+name+'.png');bpy.ops.render.render(write_still=True)



