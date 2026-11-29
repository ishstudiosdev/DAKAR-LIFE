import bpy,os
from mathutils import Vector
out=os.path.abspath('.local-data/vertex-pack');bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.gltf(filepath=os.path.join(out,'meshy-straight-optimized.glb'))
o=next(o for o in bpy.context.scene.objects if o.type=='MESH'); ps=[o.matrix_world@Vector(c) for c in o.bound_box]; lo=Vector([min(p[i] for p in ps) for i in range(3)]);hi=Vector([max(p[i] for p in ps) for i in range(3)]);center=(lo+hi)/2;print('AFRO_BOUNDS',list(lo),list(hi),flush=True)
s=bpy.context.scene;s.world=bpy.data.worlds.new('world');s.world.color=(.2,.2,.2);s.render.engine='BLENDER_EEVEE';s.render.resolution_x=700;s.render.resolution_y=700
cam=bpy.data.objects.new('cam',bpy.data.cameras.new('cam'));s.collection.objects.link(cam);s.camera=cam;cam.data.type='ORTHO';cam.data.ortho_scale=max(hi-lo)*1.3
l=bpy.data.lights.new('light','AREA');l.energy=400;l.size=4;ob=bpy.data.objects.new('light',l);s.collection.objects.link(ob);ob.location=center+Vector((-3,-4,5));ob.rotation_euler=(center-ob.location).to_track_quat('-Z','Y').to_euler()
for name,d in [('front',(0,-4,0)),('side',(4,0,0)),('bottom',(0,0,-4))]:
 cam.location=center+Vector(d);cam.rotation_euler=(center-cam.location).to_track_quat('-Z','Y').to_euler();s.render.filepath=os.path.join(out,'meshy-straight-source-'+name+'.png');bpy.ops.render.render(write_still=True)
