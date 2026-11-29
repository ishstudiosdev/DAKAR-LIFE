"""Footwear turn/pose checks in a separate headless authoring scene."""
import bpy,json,os
from mathutils import Matrix,Vector
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT=os.path.join(ROOT,'art','characters','shoes-review');os.makedirs(OUT,exist_ok=True)
scene=bpy.context.scene;scene.render.engine='BLENDER_EEVEE'
scene.render.resolution_x=640;scene.render.resolution_y=640;scene.render.resolution_percentage=100;scene.eevee.taa_render_samples=32
scene.world.color=(.18,.18,.18);scene.view_settings.view_transform='AgX'
for name,loc,energy,size in [('ShoeKey',(-1,-2,3),180,2),('ShoeFill',(2,-1,2),110,2),('ShoeRim',(0,2,2.5),120,2)]:
    light=bpy.data.lights.new(name,'AREA');light.energy=energy;light.shape='DISK';light.size=size
    ob=bpy.data.objects.new(name,light);scene.collection.objects.link(ob);ob.location=loc;ob.rotation_euler=(Vector((0,0,.12))-ob.location).to_track_quat('-Z','Y').to_euler()
camera=bpy.data.cameras.new('ShoeReviewCamera');cam=bpy.data.objects.new('ShoeReviewCamera',camera);scene.collection.objects.link(cam);scene.camera=cam;camera.type='ORTHO'
arm=bpy.data.objects['Armature'];arm.animation_data_clear();rest={b.name:b.matrix_local.copy() for b in arm.data.bones}
conversion=Matrix(((.01,0,0,0),(0,0,-.01,0),(0,.01,0,0),(0,0,0,1)))
with open(os.path.join(ROOT,'art','characters','top-review','animation-poses.json')) as file:poses=[{'id':'rest','bones':[]}]+[p for p in json.load(file) if p['id']=='run']
for pose in poses:
    for bone in arm.pose.bones:bone.matrix_basis=Matrix.Identity(4)
    bpy.context.view_layer.update()
    deltas={item['name']:conversion@Matrix([item['matrix'][i:i+4] for i in range(0,16,4)]).transposed()@conversion.inverted() for item in pose['bones']}
    for bone in arm.pose.bones:
        delta=deltas.get(bone.name.replace(':',''))
        if delta is not None:bone.matrix=arm.matrix_world.inverted()@delta@arm.matrix_world@rest[bone.name];bpy.context.view_layer.update()
    for variant in ['everyday-sneakers','leather-sandals']:
        points=[]
        for ob in bpy.data.objects:
            if ob.get('agent_task')!='modular_shoes':continue
            active=('Shoe_Sneaker' in ob.name or 'Shoe_Lace' in ob.name)==(variant=='everyday-sneakers')
            ob.hide_render=not active
            if active:
                ev=ob.evaluated_get(bpy.context.evaluated_depsgraph_get());me=ev.to_mesh();points.extend(ob.matrix_world@v.co for v in me.vertices);ev.to_mesh_clear()
        lo=Vector(tuple(min(p[k] for p in points) for k in range(3)));hi=Vector(tuple(max(p[k] for p in points) for k in range(3)))
        target=(lo+hi)/2+Vector((0,0,.025));camera.ortho_scale=max(.45,(hi-lo).length*1.35)
        for view,direction in [('front',(.8,-2,1.6)),('side',(2,-.3,.8))]:
            cam.location=target+Vector(direction);cam.rotation_euler=(target-cam.location).to_track_quat('-Z','Y').to_euler()
            scene.render.filepath=os.path.join(OUT,f'{variant}-{pose["id"]}-{view}.png');bpy.ops.render.render(write_still=True)
print('RESULT footwear rest and actual run poses rendered')
