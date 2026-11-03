import bpy,json,os
from mathutils import Vector
root=os.path.dirname(os.path.dirname(os.path.abspath(__file__)));out=os.path.join(root,'.local-data/vertex-pack')
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
bpy.ops.import_scene.gltf(filepath=os.path.join(root,'public/furniture/bed-teranga.glb'))
skin=bpy.data.materials.new('skin');skin.diffuse_color=(.38,.19,.1,1)
hair=bpy.data.materials.new('hair');hair.diffuse_color=(.025,.018,.015,1)
for part in json.load(open(os.path.join(out,'bed-pose.json'))):
 mesh=bpy.data.meshes.new(part['name']);mesh.from_pydata(part['vertices'],[],part['faces']);mesh.update();obj=bpy.data.objects.new(part['name'],mesh);bpy.context.scene.collection.objects.link(obj);mesh.materials.append(hair if part['name']=='MeshyCornrows' else skin)
 for p in mesh.polygons:p.use_smooth=True
s=bpy.context.scene;s.render.engine='BLENDER_EEVEE';s.render.resolution_x=900;s.render.resolution_y=700;s.render.resolution_percentage=100;s.world.color=(.15,.15,.15)
cam=bpy.data.objects.new('camera',bpy.data.cameras.new('camera'));s.collection.objects.link(cam);s.camera=cam;cam.data.type='ORTHO';cam.data.ortho_scale=4.8;cam.location=(4,-5,5);cam.rotation_euler=(Vector((0,0,.8))-cam.location).to_track_quat('-Z','Y').to_euler()
l=bpy.data.lights.new('light','AREA');l.energy=350;l.size=5;o=bpy.data.objects.new('light',l);s.collection.objects.link(o);o.location=(1,-2,5)
s.render.filepath=os.path.join(out,'bed-actual-review.png');bpy.ops.render.render(write_still=True)
