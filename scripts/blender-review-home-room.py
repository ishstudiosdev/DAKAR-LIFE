"""Review exported GLBs together at exactly the gameplay placements (not source meshes)."""
import bpy,os,math
from mathutils import Vector,Color
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT=os.path.join(ROOT,'art','furniture','home-set-review')
for ob in list(bpy.data.objects):bpy.data.objects.remove(ob,do_unlink=True)
scene=bpy.context.scene
def place(asset,x,z,yaw=0,sx=1,sz=1,height=0):
    before=set(bpy.data.objects)
    bpy.ops.import_scene.gltf(filepath=os.path.join(ROOT,'public','furniture',asset+'.glb'))
    imported=[o for o in bpy.data.objects if o not in before]
    parent=bpy.data.objects.new('Room_'+asset,None);scene.collection.objects.link(parent)
    for ob in imported:
        if ob.parent is None:ob.parent=parent
    parent.location=(x,-z,height);parent.rotation_euler.z=yaw;parent.scale=(sx,sz,1)
place('bed-teranga',-3.5,-3)
place('fridge-kitchen',3.5,-3.5)
place('dining-table',3,-1)
place('dining-chair',3,-.35,math.pi);place('dining-chair',3,-1.65)
place('dining-chair',4.5,-1.5,3*math.pi/2)
place('sofa-teranga',2.5,3,math.pi);place('tv-console',3,1.5)
place('toilet-porcelain',-3.78,4,math.pi)
place('plant-rubber',-1.5,-4.5)
for x in [-2.4,1.6]:place('window-casement',x,-4.87,height=.90)
mat=bpy.data.materials.new('Warm floor');mat.node_tree.nodes.get('Principled BSDF').inputs['Base Color'].default_value=(*Color((.65,.59,.48)).from_srgb_to_scene_linear(),1)
bpy.ops.mesh.primitive_cube_add(size=1,location=(0,0,-.10));floor=bpy.context.object;floor.scale=(10,10,.18);floor.data.materials.append(mat)
wall=bpy.data.materials.new('Plaster');wall.node_tree.nodes.get('Principled BSDF').inputs['Base Color'].default_value=(*Color((.76,.72,.63)).from_srgb_to_scene_linear(),1)
for loc,scale in [((0,5,1.2),(10,.12,2.4)),((-5,0,.4),(.12,10,.8))]:
    bpy.ops.mesh.primitive_cube_add(size=1,location=loc);ob=bpy.context.object;ob.scale=scale;ob.data.materials.append(wall)
scene.render.engine='BLENDER_EEVEE';scene.eevee.taa_render_samples=48;scene.render.resolution_x=1100;scene.render.resolution_y=900;scene.render.resolution_percentage=100;scene.world.color=(.20,.20,.20)
for name,loc,energy,size in [('RoomKey',(-4,-4,10),1500,7),('RoomFill',(5,1,8),1000,6),('RoomWindow',(0,5,6),800,5)]:
    light=bpy.data.lights.new(name,'AREA');light.energy=energy;light.size=size;ob=bpy.data.objects.new(name,light);scene.collection.objects.link(ob);ob.location=loc;ob.rotation_euler=(Vector((0,0,0))-ob.location).to_track_quat('-Z','Y').to_euler()
camera=bpy.data.cameras.new('RoomReview');cam=bpy.data.objects.new('RoomReview',camera);scene.collection.objects.link(cam);scene.camera=cam;camera.type='ORTHO';camera.ortho_scale=14
for name,loc in [('room-layout',(10,-13,14)),('kitchen-detail',(8,-6,7))]:
    target=Vector((0,0,.4)) if name=='room-layout' else Vector((3,2.6,.65))
    camera.ortho_scale=14 if name=='room-layout' else 6.4;cam.location=loc;cam.rotation_euler=(target-cam.location).to_track_quat('-Z','Y').to_euler();scene.render.filepath=os.path.join(OUT,name+'.png');bpy.ops.render.render(write_still=True)
print('RESULT exported GLB room layout reviewed at gameplay placements')
