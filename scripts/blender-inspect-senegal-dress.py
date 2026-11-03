"""Inspect the user's Meshy dress without editing its source file."""
import bpy, os, json
from mathutils import Vector
source='C:/Users/ISH/Downloads/Meshy_AI_senegalese_shopkeeper_1029062513_image-to-3d-texture.glb'
out=os.path.abspath('.local-data/vertex-pack');os.makedirs(out,exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=source)
objects=[o for o in bpy.data.objects if o.type=='MESH']
points=[o.matrix_world@v.co for o in objects for v in o.data.vertices]
lo=Vector([min(p[i] for p in points) for i in range(3)]);hi=Vector([max(p[i] for p in points) for i in range(3)]);center=(lo+hi)/2
print('DRESS_INSPECTION',json.dumps({'bounds':[list(lo),list(hi)],'meshes':[{'name':o.name,'vertices':len(o.data.vertices),'faces':len(o.data.polygons),'materials':[m.name for m in o.data.materials],'skinned':any(m.type=='ARMATURE' for m in o.modifiers)} for o in objects],'armatures':sum(o.type=='ARMATURE' for o in bpy.data.objects),'animations':len(bpy.data.actions),'images':[(i.name,list(i.size)) for i in bpy.data.images if i.size[0]]}))
s=bpy.context.scene;s.render.engine='BLENDER_EEVEE';s.render.resolution_x=700;s.render.resolution_y=850;s.render.resolution_percentage=100;s.world=bpy.data.worlds.new('World');s.world.color=(.2,.2,.2)
cam=bpy.data.objects.new('Review',bpy.data.cameras.new('Review'));s.collection.objects.link(cam);s.camera=cam;cam.data.type='ORTHO';cam.data.ortho_scale=max(hi-lo)*1.2
for pos in [(-3,-4,5),(3,2,3)]:
 l=bpy.data.lights.new('Soft','AREA');l.energy=400;l.size=4;o=bpy.data.objects.new('Soft',l);s.collection.objects.link(o);o.location=center+Vector(pos);o.rotation_euler=(center-o.location).to_track_quat('-Z','Y').to_euler()
for name,offset in [('front',(0,-4,0)),('side',(4,0,0)),('back',(0,4,0))]:
 cam.location=center+Vector(offset);cam.rotation_euler=(center-cam.location).to_track_quat('-Z','Y').to_euler();s.render.filepath=os.path.join(out,'meshy-senegal-dress-'+name+'.png');bpy.ops.render.render(write_still=True)
