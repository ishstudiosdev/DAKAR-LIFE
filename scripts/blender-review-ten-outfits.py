import bpy,os
from mathutils import Vector
out=os.path.abspath('.local-data/vertex-pack')
for name in ['wax','sunflower','beige','jumpsuit','burgundy','leopard','navy','jilbab','shopkeeper-a','shopkeeper-b']:
 bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.gltf(filepath=os.path.join(out,'outfit-'+name+'-optimized.glb'))
 objs=[o for o in bpy.context.scene.objects if o.type=='MESH'];pts=[o.matrix_world@Vector(c) for o in objs for c in o.bound_box];lo=Vector([min(p[i] for p in pts) for i in range(3)]);hi=Vector([max(p[i] for p in pts) for i in range(3)]);center=(lo+hi)*.5
 s=bpy.context.scene;s.world=bpy.data.worlds.new('World');s.world.color=(.18,.18,.18);s.render.engine='BLENDER_EEVEE';s.render.resolution_x=350;s.render.resolution_y=500
 cam=bpy.data.objects.new('Review',bpy.data.cameras.new('Review'));s.collection.objects.link(cam);s.camera=cam;cam.data.type='ORTHO';cam.data.ortho_scale=max(hi-lo)*1.15;cam.location=center+Vector((0,-4,0));cam.rotation_euler=(center-cam.location).to_track_quat('-Z','Y').to_euler()
 light=bpy.data.lights.new('Light','AREA');light.energy=400;light.size=4;o=bpy.data.objects.new('Light',light);s.collection.objects.link(o);o.location=center+Vector((-3,-4,5));o.rotation_euler=(center-o.location).to_track_quat('-Z','Y').to_euler()
 s.render.filepath=os.path.join(out,'outfit-catalog-'+name+'.png');bpy.ops.render.render(write_still=True);print('REVIEWED',name,flush=True)
