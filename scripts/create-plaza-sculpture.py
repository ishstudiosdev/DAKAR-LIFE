"""Original bronze baobab study. Run with Blender --background --python this_file."""
import bpy
import math
import json
from pathlib import Path
from mathutils import Vector

ROOT = Path(__file__).resolve().parents[1]
BLEND = ROOT / 'artifacts/blender/plaza-baobab.blend'
GLB = ROOT / 'public/models/neighborhood/plaza-baobab.glb'
PREVIEW = ROOT / 'output/plaza-baobab-preview.png'
META = ROOT / 'artifacts/blender/plaza-baobab.json'
for target in (BLEND, GLB, PREVIEW, META):
    target.parent.mkdir(parents=True, exist_ok=True)
bpy.ops.object.select_all(action='SELECT')
bpy.ops.object.delete(use_global=False)

parts = []
def limb(name, nodes):
    """Tapered organic sweep with an independently authored centerline."""
    vertices, faces = [], []
    sides = 12
    for index, (x,y,z,radius) in enumerate(nodes):
        p = Vector((x,y,z))
        tangent = Vector(nodes[min(index+1,len(nodes)-1)][:3])-Vector(nodes[max(0,index-1)][:3])
        tangent.normalize()
        u = tangent.cross(Vector((0,1,0)))
        if u.length < .01:
            u = tangent.cross(Vector((1,0,0)))
        u.normalize()
        v = tangent.cross(u).normalized()
        for j in range(sides):
            angle = j*math.tau/sides
            # Subtle longitudinal fluting avoids a perfect cylinder silhouette.
            r = radius*(1+.055*math.sin(j*3+index*.35))
            vertices.append(p+r*(math.cos(angle)*u+math.sin(angle)*v))
        if index:
            for j in range(sides):
                a=(index-1)*sides+j; b=(index-1)*sides+(j+1)%sides
                faces.append((a,b,b+sides,a+sides))
    faces.append(tuple(reversed(range(sides))))
    faces.append(tuple((len(nodes)-1)*sides+j for j in range(sides)))
    mesh=bpy.data.meshes.new(name); mesh.from_pydata(vertices,[],faces); mesh.update()
    obj=bpy.data.objects.new(name,mesh); bpy.context.collection.objects.link(obj); parts.append(obj)

# Bottle-shaped baobab trunk: broad shoulders, narrow waist, splayed roots.
limb('Bottle trunk',[(0,0,.04,.25),(-.015,0,.16,.30),(-.035,.015,.42,.32),(-.02,.02,.72,.285),(.015,.015,1.0,.205),(.015,.01,1.19,.19),(.01,0,1.32,.125)])
for i in range(7):
    a=i*math.tau/7+.17
    c,s=math.cos(a),math.sin(a)
    limb('Buttress root',[(.08*c,.08*s,.27,.15),(.29*c,.29*s,.12,.105),(.45*c,.45*s,.065,.057),(.51*c,.51*s,.04,.018)])

# Seven open-crowned branches, with upright fingers and a sweeping asymmetry.
for i in range(7):
    a=i*math.tau/7+.3
    c,s=math.cos(a),math.sin(a)
    h=1.48+.12*math.sin(i*1.7)
    limb('Crown arm',[(.05*c,.05*s,1.04,.135),(.22*c,.22*s,1.23,.115),(.43*c,.43*s,h,.08),(.57*c,.57*s,h+.17,.047),(.59*c,.59*s,h+.34,.012)])
    a2=a+.34
    limb('Fork tip',[(.36*c,.36*s,h-.05,.065),(.51*math.cos(a2),.51*math.sin(a2),h+.14,.043),(.62*math.cos(a2),.62*math.sin(a2),h+.27,.009)])
limb('Central spire',[(.015,.01,1.17,.13),(-.06,.04,1.47,.085),(-.045,.065,1.76,.045),(.015,.08,1.91,.009)])
limb('Central fork',[(-.05,.05,1.55,.065),(-.22,.13,1.74,.04),(-.28,.13,1.89,.009)])

bpy.ops.object.select_all(action='DESELECT')
for obj in parts: obj.select_set(True)
bpy.context.view_layer.objects.active=parts[0]
bpy.ops.object.join()
sculpture=bpy.context.object; sculpture.name='PlazaBaobab'
remesh=sculpture.modifiers.new('Fused sculptural bronze','REMESH'); remesh.mode='VOXEL'; remesh.voxel_size=.018; remesh.use_smooth_shade=True
bpy.ops.object.modifier_apply(modifier=remesh.name)
smooth=sculpture.modifiers.new('Hand softened surface','SMOOTH'); smooth.factor=1.1; smooth.iterations=5
bpy.ops.object.modifier_apply(modifier=smooth.name)
decimate=sculpture.modifiers.new('Browser mesh budget','DECIMATE'); decimate.ratio=min(1,6000/max(1,sum(len(p.vertices)-2 for p in sculpture.data.polygons)))
bpy.ops.object.modifier_apply(modifier=decimate.name)
# Center footprint, ground at zero and set final sculpture height to two metres.
coords=[v.co for v in sculpture.data.vertices]
minimum=Vector(tuple(min(v[i] for v in coords) for i in range(3)))
maximum=Vector(tuple(max(v[i] for v in coords) for i in range(3)))
center=(minimum+maximum)/2; factor=2/(maximum.z-minimum.z)
for vert in sculpture.data.vertices:
    vert.co=Vector(((vert.co.x-center.x)*factor,(vert.co.y-center.y)*factor,(vert.co.z-minimum.z)*factor))
bpy.context.scene.cursor.location=(0,0,0)
bpy.ops.object.origin_set(type='ORIGIN_CURSOR')

def material(name,color,metallic,roughness):
    mat=bpy.data.materials.new(name); mat.diffuse_color=(*color,1); mat.use_nodes=True
    shader=mat.node_tree.nodes.get('Principled BSDF'); shader.inputs['Base Color'].default_value=(*color,1); shader.inputs['Metallic'].default_value=metallic; shader.inputs['Roughness'].default_value=roughness
    sculpture.data.materials.append(mat)
material('Warm cast bronze',(.29,.145,.055),.78,.36)
material('Verdigris in recesses',(.08,.205,.15),.55,.58)
material('Burnished bronze edges',(.41,.235,.09),.82,.29)
sculpture.data.update()
for face in sculpture.data.polygons:
    face.use_smooth=True
    p=face.center; n=face.normal
    mottling=math.sin(p.x*19+p.z*11)*math.cos(p.y*17-p.z*7)
    face.material_index=1 if (n.z<-.12 and mottling>-.4) or (p.z<.3 and mottling>.15) else 2 if n.z>.6 and mottling>.2 else 0

bpy.ops.object.select_all(action='DESELECT'); sculpture.select_set(True); bpy.context.view_layer.objects.active=sculpture
bpy.ops.export_scene.gltf(filepath=str(GLB),export_format='GLB',use_selection=True,export_yup=True,export_animations=False,export_cameras=False,export_lights=False)

# Presentation rig is retained in the editable .blend, excluded from GLB.
bpy.ops.mesh.primitive_plane_add(size=200,location=(0,0,-.012))
floor=bpy.context.object; floor.name='Preview ground (not exported)'
floor_mat=bpy.data.materials.new('Preview warm limestone'); floor_mat.diffuse_color=(.18,.19,.17,1); floor.data.materials.append(floor_mat)
def aim(obj,point): obj.rotation_euler=(Vector(point)-obj.location).to_track_quat('-Z','Y').to_euler()
for name,loc,power,size,color in [('Softbox key',(3,-4,5),650,4,(1,.82,.63)),('Cool fill',(-3,-1,3),450,3,(.65,.84,1)),('Crown rim',(1,3,4),850,2,(1,.89,.7))]:
    data=bpy.data.lights.new(name,'AREA'); data.energy=power; data.shape='DISK'; data.size=size; data.color=color
    obj=bpy.data.objects.new(name,data); bpy.context.collection.objects.link(obj); obj.location=loc; aim(obj,(0,0,1))
bpy.ops.object.camera_add(location=(3,-5,2.65)); camera=bpy.context.object; camera.name='Sculpture preview camera'; aim(camera,(0,0,1)); camera.data.type='ORTHO'; camera.data.ortho_scale=2.75
scene=bpy.context.scene; scene.camera=camera; scene.render.engine='CYCLES'; scene.cycles.samples=32
scene.world.color=(.18,.18,.18); scene.render.resolution_x=900; scene.render.resolution_y=1000; scene.render.resolution_percentage=100
scene.render.image_settings.file_format='PNG'; scene.render.filepath=str(PREVIEW)
scene.view_settings.view_transform='AgX'
bpy.ops.object.select_all(action='DESELECT'); sculpture.select_set(True); bpy.context.view_layer.objects.active=sculpture
bpy.ops.wm.save_as_mainfile(filepath=str(BLEND))
bpy.ops.render.render(write_still=True)
coords=[sculpture.matrix_world@v.co for v in sculpture.data.vertices]
lo=[min(v[i] for v in coords) for i in range(3)]; hi=[max(v[i] for v in coords) for i in range(3)]
metrics={'name':'PlazaBaobab','source':'Original authored Blender Python geometry','blender_file':str(BLEND.relative_to(ROOT)),'glb_file':str(GLB.relative_to(ROOT)),'preview':str(PREVIEW.relative_to(ROOT)),'triangles':sum(len(p.vertices)-2 for p in sculpture.data.polygons),'meshes':1,'materials':len(sculpture.data.materials),'textures':0,'blender_bounds':{'min':lo,'max':hi},'gltf_bounds':{'min':[lo[0],lo[2],-hi[1]],'max':[hi[0],hi[2],-lo[1]]},'gltf_size':[hi[0]-lo[0],hi[2]-lo[2],hi[1]-lo[1]],'glb_bytes':GLB.stat().st_size}
META.write_text(json.dumps(metrics,indent=2)+'\n')
print('PLAZA_BAOBAB_METRICS '+json.dumps(metrics))
