"""Render sampled Three.js walk poses as a four-frame clay contact sheet."""
import bpy,json,os
from mathutils import Vector
out=os.path.abspath('.local-data/vertex-pack');bpy.ops.wm.read_factory_settings(use_empty=True)
scene=bpy.context.scene;scene.render.engine='BLENDER_EEVEE';scene.render.resolution_x=1200;scene.render.resolution_y=600
scene.world=bpy.data.worlds.new('World');scene.world.color=(.2,.2,.2)
materials={}
for name,color in [('wrap',(.1,.22,.15,1)),('body',(.38,.21,.13,1)),('clothes',(.25,.14,.18,1))]:
 mat=bpy.data.materials.new(name);mat.diffuse_color=color;materials[name]=mat
for n,frame in enumerate(json.load(open(os.path.join(out,os.environ.get('REVIEW_POSES','independent-wrap-walk-poses.json'))))):
 for part in frame['meshes']:
  mesh=bpy.data.meshes.new(part['name']);mesh.from_pydata(part['vertices'],[],part['faces']);mesh.update()
  obj=bpy.data.objects.new(part['name'],mesh);scene.collection.objects.link(obj);obj.location.x=(n-1.5)*.7
  mesh.materials.append(materials['wrap' if part['name'].startswith(('Fatou_','FatouHijab')) else 'clothes' if part['name'].startswith(('MariemeSalon','FatouMarketTop')) or 'OutfitStudy' in part['name'] else 'body'])
  for p in mesh.polygons:p.use_smooth=True
  if os.environ.get('REVIEW_DIAGNOSTIC_COLOR'):obj.color=materials['clothes' if 'OutfitStudy' in part['name'] else 'body'].diffuse_color
cam=bpy.data.objects.new('Camera',bpy.data.cameras.new('Camera'));scene.collection.objects.link(cam);scene.camera=cam;cam.data.type='ORTHO';cam.data.ortho_scale=3.8;cam.location=(0,-6,1.4);cam.rotation_euler=(Vector((0,0,.85))-cam.location).to_track_quat('-Z','Y').to_euler()
if os.environ.get('REVIEW_DIAGNOSTIC_COLOR'):
 scene.render.engine='BLENDER_WORKBENCH';scene.display.shading.light='STUDIO';scene.display.shading.color_type='OBJECT';scene.display.shading.show_shadows=True
light=bpy.data.lights.new('Soft','AREA');light.energy=500;light.size=5;obj=bpy.data.objects.new('Soft',light);scene.collection.objects.link(obj);obj.location=(-3,-4,4);obj.rotation_euler=(Vector((0,0,.9))-obj.location).to_track_quat('-Z','Y').to_euler()
for label,angle in [('front',0),('side',1.57079632679),('back',3.14159265359)]:
 for obj in scene.objects:
  if obj.type=='MESH': obj.rotation_euler.z=angle
 scene.render.filepath=os.path.join(out,os.environ.get('REVIEW_RENDER_PREFIX','npc-independent-wrap-walk-')+label+'.png');bpy.ops.render.render(write_still=True)
