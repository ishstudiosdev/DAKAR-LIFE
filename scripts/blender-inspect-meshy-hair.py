import bpy,os,json
from mathutils import Vector
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath='C:/Users/ISH/Downloads/DK LIFE/Meshy_AI_cornrow_braids_hairst_1028001617_image-to-3d-texture.glb')
objs=[o for o in bpy.data.objects if o.type=='MESH'];points=[o.matrix_world@v.co for o in objs for v in o.data.vertices];lo=Vector([min(p[i] for p in points) for i in range(3)]);hi=Vector([max(p[i] for p in points) for i in range(3)]);center=(lo+hi)/2
print('RESULT',json.dumps({'bounds':[list(lo),list(hi)],'objects':[{'name':o.name,'vertices':len(o.data.vertices),'faces':len(o.data.polygons)} for o in objs]}))
s=bpy.context.scene;s.render.engine='BLENDER_EEVEE';s.eevee.taa_render_samples=16;s.render.resolution_x=600;s.render.resolution_y=600;s.render.resolution_percentage=100;s.world=bpy.data.worlds.new('World');s.world.color=(.2,.2,.2)
cam=bpy.data.objects.new('review',bpy.data.cameras.new('review'));s.collection.objects.link(cam);s.camera=cam;cam.data.type='ORTHO';cam.data.ortho_scale=max(hi-lo)*1.3
for pos in [(-3,-4,5),(3,2,3)]:
 l=bpy.data.lights.new('soft','AREA');l.energy=400;l.size=4;o=bpy.data.objects.new('soft',l);s.collection.objects.link(o);o.location=center+Vector(pos);o.rotation_euler=(center-o.location).to_track_quat('-Z','Y').to_euler()
out=os.path.join(os.path.dirname(os.path.dirname(__file__)),'.local-data/vertex-pack')
for name,offset in [('front',(0,-4,0)),('side',(4,0,0)),('back',(0,4,0))]:
 cam.location=center+Vector(offset);cam.rotation_euler=(center-cam.location).to_track_quat('-Z','Y').to_euler();s.render.filepath=os.path.join(out,'meshy-hair-'+name+'.png');bpy.ops.render.render(write_still=True)

