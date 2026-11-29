"""Measured, portable bed asset. No edits to the live Blender session/map.
Coordinate: X width, +Y head, Z height; GLB converts to Y-up/head -Z.
"""
import bpy,math,os,json
from mathutils import Vector,Color
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
for ob in list(bpy.data.objects):bpy.data.objects.remove(ob,do_unlink=True)
with open(os.path.join(ROOT,'assets','furniture','bed-teranga-spec.json')) as f:SPEC=json.load(f)
OUT=os.path.join(ROOT,'art','furniture','bed-review');os.makedirs(OUT,exist_ok=True)
PUBLIC=os.path.join(ROOT,'public','furniture');os.makedirs(PUBLIC,exist_ok=True)
collection=bpy.data.collections.new('Dakar_BedTeranga');bpy.context.scene.collection.children.link(collection)
materials={}
for name,color,roughness in [('Wood',(.30,.17,.095),.55),('Cane',(.63,.44,.23),.85),('Linen',(.88,.83,.70),.92),('Indigo',(.075,.17,.25),.9),('Ochre',(.73,.46,.16),.8),('Seam',(.96,.91,.79),.87)]:
    mat=bpy.data.materials.new('Bed_'+name);shader=mat.node_tree.nodes.get('Principled BSDF');linear=Color(color).from_srgb_to_scene_linear();shader.inputs['Base Color'].default_value=(*linear,1);shader.inputs['Roughness'].default_value=roughness;shader.inputs['Specular IOR Level'].default_value=.23;materials[name]=mat
def box(name,dims,loc,material,bevel=.015):
    x,y,z=[v/2 for v in dims]
    verts=[(a*x,b*y,c*z) for a,b,c in [(-1,-1,-1),(-1,-1,1),(-1,1,-1),(-1,1,1),(1,-1,-1),(1,-1,1),(1,1,-1),(1,1,1)]]
    faces=[(0,4,6,2),(1,3,7,5),(0,1,5,4),(2,6,7,3),(0,2,3,1),(4,5,7,6)]
    me=bpy.data.meshes.new(name);me.from_pydata(verts,[],faces);me.update();assert not me.validate()
    ob=bpy.data.objects.new(name,me);collection.objects.link(ob);ob.location=loc;me.materials.append(materials[material]);ob['agent_task']='bed_teranga'
    if bevel:
        mod=ob.modifiers.new('SoftEdges','BEVEL');mod.width=min(bevel,min(dims)*.42);mod.segments=2
        with bpy.context.temp_override(object=ob,active_object=ob,selected_objects=[ob]):bpy.ops.object.modifier_apply(modifier=mod.name)
    # Keep flat wood panels, but smooth the bevel's rounded edge normals.
    for poly in ob.data.polygons:poly.use_smooth=len(poly.vertices)==4 and poly.area<.02
    return ob
def piping(name,x,y,z,radius,material):
    # Rounded rectangle contour, exported as mesh, no unsupported curve material.
    points=[];corner=.07
    for cx,cy,start in [(x-corner,y-corner,0),(-x+corner,y-corner,90),(-x+corner,-y+corner,180),(x-corner,-y+corner,270)]:
        for i in range(7):
            t=math.radians(start+i*90/6);points.append(Vector((cx+corner*math.cos(t),cy+corner*math.sin(t),z)))
    verts=[];faces=[]
    for i,p in enumerate(points):
        tangent=(points[(i+1)%len(points)]-points[(i-1)%len(points)]).normalized();side=tangent.cross(Vector((0,0,1))).normalized()
        for j in range(4):verts.append(p+radius*(math.cos(j*math.pi/2)*side+math.sin(j*math.pi/2)*Vector((0,0,1))))
    for i in range(len(points)):
        for j in range(4):faces.append((i*4+j,i*4+(j+1)%4,((i+1)%len(points))*4+(j+1)%4,((i+1)%len(points))*4+j))
    me=bpy.data.meshes.new(name);me.from_pydata(verts,[],faces);me.update();me.shade_smooth();ob=bpy.data.objects.new(name,me);collection.objects.link(ob);me.materials.append(materials[material]);ob['agent_task']='bed_teranga'

for x in [-1.17,1.17]:
    for y in [-1.45,1.45]:box('TaperedFoot',(.14,.14,.32),(x,y,.16),'Wood',.018)
for x in [-1.22,1.22]:box('SideRail',(.12,3.12,.25),(x,0,.46),'Wood',.018)
box('FootRail',(2.48,.12,.29),(0,-1.50,.46),'Wood',.018)
box('SlatSupport',(2.35,2.97,.10),(0,0,.575),'Wood',.01)
# Framed cane/slat inset, not a solid featureless headboard box.
for x in [-1.22,1.22]:box('HeadPost',(.16,.16,1.20),(x,1.50,.60),'Wood',.025)
for z in [.67,1.13]:box('HeadCrossRail',(2.44,.14,.12),(0,1.50,z),'Wood',.018)
box('InsetBacking',(2.22,.045,.35),(0,1.52,.90),'Cane',.008)
for i in range(25):box('CaneVertical',(.030,.024,.34),(-1.05+i*.0875,1.485,.90),'Cane',.005)
for z in [.77,.83,.89,.95,1.01]:box('CaneHorizontal',(2.15,.027,.018),(0,1.468,z),'Cane',.004)
box('Mattress',(SPEC['mattressWidth'],SPEC['mattressDepth'],.235),(0,0,SPEC['mattressTop']-.1175),'Linen',.060)
piping('MattressUpperSeam',1.145,1.485,.814,.006,'Seam')
piping('MattressLowerSeam',1.145,1.485,.642,.004,'Seam')
# Indigo top-cover stops below pillows. Small modeled folds read at game scale.
box('Duvet',(2.31,2.22,.050),(0,-.34,.872),'Indigo',.024)
box('FoldedTopEdge',(2.31,.20,.065),(0,.72,.874),'Indigo',.023)
for x in [-.54,.54]:
    pillow=box('Pillow',(1.02,.50,.15),(x,1.095,.891),'Linen',.07)
    pillow.rotation_euler.z=(-.025 if x<0 else .025)
    for dx in [-.45,.45]:box('PillowSeam',(.005,.36,.009),(x+dx,1.095,.946),'Seam',.002)
# Woven-style runner: original simple bands, not a sampled textile.
box('Runner',(2.32,.49,.012),(0,-1.02,.902),'Ochre',.005)
for y in [-1.225,-1.185,-.855,-.815]:box('RunnerStripe',(2.325,.016,.005),(0,y,.911),'Seam',.002)
for i in range(14):
    diamond=box('RunnerDiamond',(.058,.058,.005),(-1.04+i*.16,-1.02,.911),'Indigo',.004);diamond.rotation_euler.z=math.pi/4
# Group all geometry by material: six portable meshes/draws, no image downloads.
for material in materials.values():
    selected=[ob for ob in collection.objects if ob.type=='MESH' and ob.data.materials[0]==material]
    for ob in bpy.context.selected_objects:ob.select_set(False)
    for ob in selected:ob.select_set(True)
    bpy.context.view_layer.objects.active=selected[0]
    if len(selected)>1:bpy.ops.object.join()
    selected[0].name=material.name
objects=list(collection.objects);bpy.context.view_layer.update()
points=[ob.matrix_world@v.co for ob in objects for v in ob.data.vertices]
lo=[min(p[i] for p in points) for i in range(3)];hi=[max(p[i] for p in points) for i in range(3)]
triangles=0
for ob in objects:ob.data.calc_loop_triangles();triangles+=len(ob.data.loop_triangles)
assert triangles<=SPEC['triangleBudget'],triangles
assert len(objects)<=SPEC['drawCallBudget']
assert lo[2]>=-1e-5 and hi[2]<=SPEC['height']+.001
assert hi[0]-lo[0]<=SPEC['width']+.001 and hi[1]-lo[1]<=SPEC['depth']+.001
for ob in bpy.context.selected_objects:ob.select_set(False)
for ob in objects:ob.select_set(True)
bpy.ops.export_scene.gltf(filepath=os.path.join(PUBLIC,'bed-teranga.glb'),export_format='GLB',use_selection=True,export_yup=True,export_animations=False,export_cameras=False,export_lights=False)
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(ROOT,'art','furniture','bed-teranga.blend'),copy=True)
report={'version':bpy.app.version_string,'triangles':triangles,'meshes':len(objects),'boundsBlender':{'min':lo,'max':hi},'spec':SPEC}
with open(os.path.join(OUT,'asset-audit.json'),'w') as f:json.dump(report,f,indent=2)
scene=bpy.context.scene;scene.render.engine='BLENDER_EEVEE';scene.eevee.taa_render_samples=48;scene.render.resolution_x=900;scene.render.resolution_y=720;scene.render.resolution_percentage=100;scene.world.color=(.16,.16,.16)
for name,loc,energy,size in [('Key',(-3,-4,5),420,4),('Fill',(4,-1,3),260,4),('Rim',(0,4,4),320,3)]:
    light=bpy.data.lights.new(name,'AREA');light.energy=energy;light.size=size;ob=bpy.data.objects.new(name,light);scene.collection.objects.link(ob);ob.location=loc;ob.rotation_euler=(Vector((0,0,.5))-ob.location).to_track_quat('-Z','Y').to_euler()
camera=bpy.data.cameras.new('BedCamera');cam=bpy.data.objects.new('BedCamera',camera);scene.collection.objects.link(cam);scene.camera=cam;camera.type='ORTHO';camera.ortho_scale=4.6
for view,direction in [('threequarter',(3,-4,3)),('side',(4,0,1.5)),('top',(0,-.01,6))]:
    target=Vector((0,0,.5));cam.location=target+Vector(direction);cam.rotation_euler=(target-cam.location).to_track_quat('-Z','Y').to_euler();scene.render.filepath=os.path.join(OUT,view+'.png');bpy.ops.render.render(write_still=True)
print('RESULT',json.dumps(report))
