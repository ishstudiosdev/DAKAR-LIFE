"""Measured house-finishing assets. Uses only a separate factory Blender scene."""
import bpy,math,os,json,random
from mathutils import Vector,Color
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT=os.path.join(ROOT,'art','furniture','home-polish-review');os.makedirs(OUT,exist_ok=True)
PUBLIC=os.path.join(ROOT,'public','furniture');os.makedirs(PUBLIC,exist_ok=True)
for ob in list(bpy.data.objects):bpy.data.objects.remove(ob,do_unlink=True)
scene=bpy.context.scene;materials={};assets={};current=None
for name,col,rough,metal in [('Porcelain',(.92,.92,.86),.20,0),('Seat',(.97,.96,.90),.27,0),('Chrome',(.66,.71,.72),.22,.85),('Water',(.18,.32,.33),.10,.35),('Frame',(.76,.73,.64),.45,.1),('Gasket',(.11,.14,.14),.7,0),('WindowGlass',(.31,.49,.55),.13,.3),('Reflection',(.72,.83,.85),.19,.1),('Terracotta',(.47,.27,.17),.85,0),('Soil',(.12,.085,.045),1,0),('Stem',(.22,.27,.12),.85,0),('LeafDark',(.09,.23,.10),.52,0),('LeafGreen',(.16,.32,.12),.55,0),('LeafLight',(.25,.40,.17),.6,0),('Vein',(.31,.42,.19),.65,0)]:
    mat=bpy.data.materials.new('Polish_'+name);node=mat.node_tree.nodes.get('Principled BSDF');node.inputs['Base Color'].default_value=(*Color(col).from_srgb_to_scene_linear(),1);node.inputs['Roughness'].default_value=rough;node.inputs['Metallic'].default_value=metal
    if name.startswith('Leaf'):mat.use_backface_culling=False
    if name == 'Reflection':node.inputs['Base Color'].default_value=(*Color((.48,.64,.67)).from_srgb_to_scene_linear(),1)
    materials[name]=mat
def mesh(name,verts,faces,mat,smooth=True):
    # Input points use game coordinates (X,height,Z).
    me=bpy.data.meshes.new(name);me.from_pydata([(p[0],-p[2],p[1]) for p in verts],[],faces);me.update();assert not me.validate()
    ob=bpy.data.objects.new(name,me);current.objects.link(ob);me.materials.append(materials[mat]);ob['agent_task']='home_polish'
    for p in me.polygons:p.use_smooth=smooth
    return ob
def box(name,dims,loc,mat,bevel=.015):
    x,y,z=[d/2 for d in dims];verts=[(loc[0]+a*x,loc[1]+b*y,loc[2]+c*z) for a,b,c in [(-1,-1,-1),(-1,-1,1),(-1,1,-1),(-1,1,1),(1,-1,-1),(1,-1,1),(1,1,-1),(1,1,1)]]
    ob=mesh(name,verts,[(0,2,6,4),(1,5,7,3),(0,4,5,1),(2,3,7,6),(0,1,3,2),(4,6,7,5)],mat)
    if bevel:
        mod=ob.modifiers.new('Edge fillets','BEVEL');mod.width=min(bevel,min(dims)*.42);mod.segments=4
        with bpy.context.temp_override(object=ob,active_object=ob,selected_objects=[ob]):bpy.ops.object.modifier_apply(modifier=mod.name)
        mod=ob.modifiers.new('Weighted normals','WEIGHTED_NORMAL');mod.keep_sharp=True
        with bpy.context.temp_override(object=ob,active_object=ob,selected_objects=[ob]):bpy.ops.object.modifier_apply(modifier=mod.name)
    return ob
def rings(name,profile,mat,segments=48):
    # (height, X radius, Z radius, Z centre). Winding follows bottom -> outer lip -> inner well.
    verts=[];faces=[]
    for h,rx,rz,cz in profile:
        for i in range(segments):
            t=i*math.tau/segments;verts.append((rx*math.cos(t),h,cz+rz*math.sin(t)))
    for j in range(len(profile)-1):
        for i in range(segments):
            a=j*segments+i;b=j*segments+(i+1)%segments;faces.append((a,a+segments,b+segments,b))
    return mesh(name,verts,faces,mat)
def tube(name,points,radius,mat,sides=8):
    points=[Vector(p) for p in points];verts=[];faces=[]
    for i,p in enumerate(points):
        tangent=(points[min(i+1,len(points)-1)]-points[max(i-1,0)]).normalized();axis=Vector((0,1,0))
        if abs(tangent.dot(axis))>.95:axis=Vector((1,0,0))
        u=tangent.cross(axis).normalized();v=tangent.cross(u).normalized()
        for j in range(sides):verts.append(p+radius*(math.cos(j*math.tau/sides)*u+math.sin(j*math.tau/sides)*v))
    for i in range(len(points)-1):
        for j in range(sides):faces.append((i*sides+j,i*sides+(j+1)%sides,(i+1)*sides+(j+1)%sides,(i+1)*sides+j))
    return mesh(name,verts,faces,mat)
def asset(name):
    global current
    current=bpy.data.collections.new(name);scene.collection.children.link(current);assets[name]=current

asset('toilet-porcelain')
rings('Pedestal',[(0,.16,.22,.02),(.025,.19,.25,.02),(.10,.16,.21,.02),(.26,.12,.18,.015),(.33,.18,.25,.035)],'Porcelain')
rings('Hollow ceramic bowl',[(.25,.13,.20,.05),(.30,.23,.30,.06),(.39,.28,.37,.06),(.445,.285,.375,.06),(.46,.27,.36,.06),(.45,.225,.30,.06),(.39,.205,.27,.06),(.32,.12,.18,.045),(.285,.075,.10,.025)],'Porcelain')
rings('Thick oval seat',[(.455,.275,.365,.06),(.48,.28,.37,.06),(.495,.267,.355,.06),(.495,.21,.29,.06),(.478,.203,.28,.06),(.457,.213,.29,.06),(.455,.275,.365,.06)],'Seat')
rings('Water in well',[(.30,.075,.10,.025),(.30,.001,.001,.025)],'Water')
box('Cistern',(.55,.43,.23),(0,.65,-.34),'Porcelain',.075)
box('Cistern lid',(.575,.035,.25),(0,.8825,-.34),'Seat',.025)
box('Raised seat lid',(.51,.37,.035),(0,.677,-.205),'Seat',.13)
for x in [-.095,.095]:box('Seat hinge',(.055,.035,.045),(x,.475,-.245),'Chrome',.012)
for x,w in [(-.045,.045),(.025,.065)]:box('Dual flush button',(w,.012,.055),(x,.906,-.34),'Chrome',.018)
tube('Supply pipe',[(.20,.18,-.39),(.25,.18,-.39),(.25,.46,-.39),(.20,.50,-.39)],.018,'Chrome')
box('Supply valve',(.07,.045,.055),(.255,.20,-.39),'Chrome',.012)

asset('window-casement') # floor-local origin is sill bottom. Pane fronts face +Z.
# Open frame assembled from rails, rather than one solid painted box.
for x in [-.735,.735]:box('Outer side stile',(.09,1.23,.12),(x,.70,0),'Frame',.012)
for y in [.13,1.27]:box('Outer header rail',(1.56,.09,.12),(0,y,0),'Frame',.012)
box('Deep projecting sill',(1.68,.085,.25),(0,.065,.065),'Frame',.018)
for x in [-.355,.355]:
    box('Rubber pane seal',(.665,1.055,.025),(x,.70,.025),'Gasket',.006)
    box('Glazed pane',(.625,1.015,.018),(x,.70,.046),'WindowGlass',.004)
    for dx in [-.325,.325]:box('Casement vertical bead',(.025,1.09,.035),(x+dx,.70,.075),'Frame',.004)
    for y in [.17,1.23]:box('Casement horizontal bead',(.65,.025,.035),(x,y,.075),'Frame',.004)
    # Thin pale streaks give a restrained glass cue without an emissive blue panel.
    box('Glass reflection streak',(.014,.70,.003),(x-.19,.70,.058),'Reflection',.001)
box('Centre mullion',(.055,1.14,.065),(0,.70,.078),'Frame',.007)
for x in [-.055,.055]:box('Window latch',(.023,.13,.032),(x,.68,.12),'Chrome',.007)

asset('plant-rubber')
rings('Tapered ceramic planter',[(0,.155,.155,0),(.025,.165,.165,0),(.36,.215,.215,0),(.40,.22,.22,0),(.412,.214,.214,0),(.41,.188,.188,0),(.36,.185,.185,0)],'Terracotta')
rings('Visible soil',[(.365,.187,.187,0),(.365,.001,.001,0)],'Soil')
rings('Pot foot',[(0,.15,.15,0),(.018,.15,.15,0)],'Terracotta')
random.seed(39)
tube('Main woody stem',[(0,.365,0),(.025,.75,.012),(-.02,1.13,.005),(.015,1.48,.01)],.016,'Stem',10)
for i in range(19):
    angle=i*2.399963;h=.55+(i/18)*.91;length=.26 if i>14 else .32;width=.105 if i>14 else .13
    stem=Vector((.015*math.sin(i),h,.01*math.cos(i)));direction=Vector((math.cos(angle),.15,math.sin(angle)));side=Vector((-math.sin(angle),0,math.cos(angle)))
    start=stem+direction*.055;tube('Leaf petiole',[stem,start],.006,'Stem',6)
    verts=[];faces=[];mid=[]
    for j in range(9):
        t=j/8;centre=start+direction*(length*t)+Vector((0,.115*math.sin(math.pi*t)-.04*t,0));mid.append(centre)
        half=max(.0005,width*math.sin(math.pi*t)**.75)
        for k in range(5):
            a=(k-2)/2;p=centre+side*(half*a)+Vector((0,-.025*abs(a)*math.sin(math.pi*t),0));verts.append(p)
    for j in range(8):
        for k in range(4):a=j*5+k;faces.append((a,a+1,a+6,a+5))
    mesh('Curved rubber leaf',verts,faces,['LeafDark','LeafGreen','LeafLight'][i%3]);tube('Leaf midrib',mid,.0018,'Vein',4)

report={}
for name,coll in assets.items():
    for mat in materials.values():
        selected=[o for o in coll.objects if o.data.materials[0]==mat]
        if not selected:continue
        for ob in bpy.context.selected_objects:ob.select_set(False)
        for ob in selected:ob.select_set(True)
        bpy.context.view_layer.objects.active=selected[0]
        if len(selected)>1:bpy.ops.object.join()
        selected[0].name=name+'_'+mat.name
    bpy.context.view_layer.update();objects=list(coll.objects);pts=[o.matrix_world@v.co for o in objects for v in o.data.vertices]
    lo=[min(p[k] for p in pts) for k in range(3)];hi=[max(p[k] for p in pts) for k in range(3)];tris=0
    for ob in objects:ob.data.calc_loop_triangles();tris+=len(ob.data.loop_triangles)
    assert tris<12000 and len(objects)<=8,(name,tris,len(objects))
    for ob in bpy.context.selected_objects:ob.select_set(False)
    for ob in objects:ob.select_set(True)
    bpy.ops.export_scene.gltf(filepath=os.path.join(PUBLIC,name+'.glb'),export_format='GLB',use_selection=True,export_yup=True,export_animations=False)
    report[name]={'triangles':tris,'draws':len(objects),'minBlender':lo,'maxBlender':hi}
with open(os.path.join(OUT,'asset-audit.json'),'w') as file:json.dump(report,file,indent=2)
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(ROOT,'art','furniture','home-polish.blend'),copy=True)
scene.render.engine='BLENDER_EEVEE';scene.eevee.taa_render_samples=48;scene.render.resolution_x=800;scene.render.resolution_y=750;scene.render.resolution_percentage=100;scene.world.color=(.23,.23,.23)
for name,loc,energy,size in [('Key',(-3,-4,5),450,4),('Fill',(4,-1,3),300,4),('Rim',(0,4,4),350,3)]:
    light=bpy.data.lights.new(name,'AREA');light.energy=energy;light.size=size;ob=bpy.data.objects.new(name,light);scene.collection.objects.link(ob);ob.location=loc;ob.rotation_euler=(Vector((0,0,.6))-ob.location).to_track_quat('-Z','Y').to_euler()
camera=bpy.data.cameras.new('PolishReview');cam=bpy.data.objects.new('PolishReview',camera);scene.collection.objects.link(cam);scene.camera=cam;camera.type='ORTHO'
for name,coll in assets.items():
    for other in assets.values():other.hide_render=other!=coll
    lo=Vector(report[name]['minBlender']);hi=Vector(report[name]['maxBlender']);target=(lo+hi)/2;camera.ortho_scale=max(hi.x-lo.x,hi.y-lo.y,hi.z-lo.z)*1.55
    for view,direction in [('front',(2,-3,2.2)),('back',(-2,3,1.8))]:
        cam.location=target+Vector(direction);cam.rotation_euler=(target-cam.location).to_track_quat('-Z','Y').to_euler();scene.render.filepath=os.path.join(OUT,name+'-'+view+'.png');bpy.ops.render.render(write_still=True)
print('RESULT',json.dumps(report))
