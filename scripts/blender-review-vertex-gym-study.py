"""Render the purchased gym texture on the Vertex NPC base for local review."""
import bpy,os
from mathutils import Vector
out=os.path.abspath('.local-data/vertex-pack')
bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.gltf(filepath=os.path.join(out,'npc-marieme.glb'))
for obj in bpy.data.objects:
 if obj.name in ('MariemeSalonTop','MariemeSalonTrousers','MariemeBun','StarterAfro') or obj.name.startswith(('Fatou_Headwrap','Fatou_Wrap')):obj.hide_render=True
mat=bpy.data.materials['Body']
for node in mat.node_tree.nodes:
 if node.type=='TEX_IMAGE' and node.image:node.image=bpy.data.images.load(os.path.join(out,'gym-study-Body-2.png'),check_existing=True)
mat=bpy.data.materials['Head']
for node in mat.node_tree.nodes:
 if node.type=='TEX_IMAGE' and node.image:node.image=bpy.data.images.load(os.path.join(out,'skin-Head-2.png'),check_existing=True)
s=bpy.context.scene;s.render.engine='BLENDER_EEVEE';s.render.resolution_x=450;s.render.resolution_y=700;s.world=bpy.data.worlds.new('World');s.world.color=(.18,.18,.18)
cam=bpy.data.objects.new('Camera',bpy.data.cameras.new('Camera'));s.collection.objects.link(cam);s.camera=cam;cam.data.type='ORTHO';cam.data.ortho_scale=1.95
for pos in [(-3,-4,4),(3,-1,4)]:
 light=bpy.data.lights.new('Soft','AREA');light.energy=350;light.size=4;o=bpy.data.objects.new('Soft',light);s.collection.objects.link(o);o.location=pos;o.rotation_euler=(Vector((0,0,.9))-o.location).to_track_quat('-Z','Y').to_euler()
for palette in ['teal','indigo','purple']:
 bodymat=bpy.data.materials['Body']
 for node in bodymat.node_tree.nodes:
  if node.type=='TEX_IMAGE' and node.image:node.image=bpy.data.images.load(os.path.join(out,'gym-'+palette+'-Body-2.png'),check_existing=True)
 cam.location=(1,-5,1.2);cam.rotation_euler=(Vector((0,0,.85))-cam.location).to_track_quat('-Z','Y').to_euler();s.render.filepath=os.path.join(out,'gym-study-'+palette+'.png');bpy.ops.render.render(write_still=True)
