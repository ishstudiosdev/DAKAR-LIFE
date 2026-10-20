"""Render the actual game clip deformations on the Blender authoring garment."""
import bpy,json,os
from mathutils import Matrix,Vector
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PANTS=os.environ.get('DAKAR_GARMENT')=='pants'
OUT=os.path.join(ROOT,'art','characters','pants-review' if PANTS else 'top-review')
with open(os.path.join(OUT,'animation-poses.json')) as file:poses=json.load(file)
scene=bpy.context.scene;scene.render.engine='BLENDER_EEVEE'
scene.render.resolution_x=720;scene.render.resolution_y=720;scene.render.resolution_percentage=100
scene.eevee.taa_render_samples=48;scene.world.color=(.18,.18,.18);scene.view_settings.view_transform='AgX'
for name,loc,energy,size in [('TopKey',(-1,-2,3),180,2),('TopFill',(2,-1,2),110,2),('TopRim',(0,2,2.5),120,2)]:
    light=bpy.data.lights.new(name,'AREA');light.energy=energy;light.shape='DISK';light.size=size
    ob=bpy.data.objects.new(name,light);scene.collection.objects.link(ob);ob.location=loc
    ob.rotation_euler=(Vector((0,0,1.15))-ob.location).to_track_quat('-Z','Y').to_euler()
camera=bpy.data.cameras.new('TopPoseCamera');cam=bpy.data.objects.new('TopPoseCamera',camera)
scene.collection.objects.link(cam);scene.camera=cam;camera.type='ORTHO'
arm=bpy.data.objects['Armature'];arm.animation_data_clear()
rest={bone.name:bone.matrix_local.copy() for bone in arm.data.bones}
conversion=Matrix(((.01,0,0,0),(0,0,-.01,0),(0,.01,0,0),(0,0,0,1)))
for pose in poses:
    deltas={item['name']:conversion@Matrix([item['matrix'][i:i+4] for i in range(0,16,4)]).transposed()@conversion.inverted() for item in pose['bones']}
    for bone in arm.pose.bones:
        name=bone.name.replace(':','');delta=deltas.get(name)
        if delta is not None:
            bone.matrix=arm.matrix_world.inverted()@delta@arm.matrix_world@rest[bone.name]
            bpy.context.view_layer.update()
    top=bpy.data.objects['Dakar_PrintPants' if PANTS else 'Dakar_IndigoTop'];ev=top.evaluated_get(bpy.context.evaluated_depsgraph_get());mesh=ev.to_mesh()
    points=[top.matrix_world@v.co for v in mesh.vertices];ev.to_mesh_clear()
    lo=Vector(tuple(min(p[k] for p in points) for k in range(3)));hi=Vector(tuple(max(p[k] for p in points) for k in range(3)))
    target=(lo+hi)/2;camera.ortho_scale=max(.65,(hi-lo).length*1.55)
    for view,direction in [('front',(1,-3,1.3)),('back',(-1,3,1.3))]:
        cam.location=target+Vector(direction)
        cam.rotation_euler=(target-cam.location).to_track_quat('-Z','Y').to_euler()
        scene.render.filepath=os.path.join(OUT,f'{pose["id"]}-{view}.png');bpy.ops.render.render(write_still=True)
print('RESULT actual game walk/run/sit/sleep poses rendered from two sides')
