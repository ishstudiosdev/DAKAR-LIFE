"""Portable measured home furnishings; factory scene only, never the live Blender file.
Game X/Y/Z metres converted by glTF exporter from Blender X/-Y/Z.
"""
import bpy, math, os, json
from mathutils import Vector, Color
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT=os.path.join(ROOT,'art','furniture','home-set-review');os.makedirs(OUT,exist_ok=True)
PUBLIC=os.path.join(ROOT,'public','furniture');os.makedirs(PUBLIC,exist_ok=True)
for ob in list(bpy.data.objects):bpy.data.objects.remove(ob,do_unlink=True)
scene=bpy.context.scene
materials={}
for name,color,rough,metal in [('Walnut',(.33,.21,.14),.48,0),('Oak',(.57,.40,.25),.55,0),('Cream',(.83,.81,.73),.67,0),('Fabric',(.23,.37,.36),.92,0),('Piping',(.39,.52,.49),.86,0),('Ochre',(.70,.43,.20),.86,0),('Steel',(.66,.69,.68),.31,.8),('Black',(.055,.065,.07),.34,.15),('Enamel',(.81,.83,.79),.30,.12),('Stone',(.35,.36,.32),.64,0),('Glass',(.10,.19,.24),.17,.32),('Indigo',(.12,.24,.30),.72,0)]:
    mat=bpy.data.materials.new('Home_'+name);p=mat.node_tree.nodes.get('Principled BSDF');linear=Color(color).from_srgb_to_scene_linear();p.inputs['Base Color'].default_value=(*linear,1);p.inputs['Roughness'].default_value=rough;p.inputs['Metallic'].default_value=metal;materials[name]=mat
assets={};current=None
def box(name,dims,loc,mat,bevel=.02):
    # loc is game-space X, height, Z; map to Blender X,-Z,height.
    x,y,z=dims[0]/2,dims[2]/2,dims[1]/2
    verts=[(a*x,b*y,c*z) for a,b,c in [(-1,-1,-1),(-1,-1,1),(-1,1,-1),(-1,1,1),(1,-1,-1),(1,-1,1),(1,1,-1),(1,1,1)]]
    faces=[(0,4,6,2),(1,3,7,5),(0,1,5,4),(2,6,7,3),(0,2,3,1),(4,5,7,6)]
    me=bpy.data.meshes.new(name);me.from_pydata(verts,[],faces);me.update();assert not me.validate()
    ob=bpy.data.objects.new(name,me);current.objects.link(ob);ob.location=(loc[0],-loc[2],loc[1]);me.materials.append(materials[mat]);ob['agent_task']='home_set'
    if bevel:
        mod=ob.modifiers.new('Soft manufactured edges','BEVEL');mod.width=min(bevel,min(dims)*.42);mod.segments=5 if mat in ['Fabric','Cream','Ochre'] and bevel>=.04 else 3
        with bpy.context.temp_override(object=ob,active_object=ob,selected_objects=[ob]):bpy.ops.object.modifier_apply(modifier=mod.name)
        for poly in ob.data.polygons:poly.use_smooth=True
        normals=ob.modifiers.new('Weighted planar normals','WEIGHTED_NORMAL');normals.keep_sharp=True
        with bpy.context.temp_override(object=ob,active_object=ob,selected_objects=[ob]):bpy.ops.object.modifier_apply(modifier=normals.name)
    return ob
def tube(name,points,radius,mat):
    cu=bpy.data.curves.new(name,'CURVE');cu.dimensions='3D';cu.bevel_depth=radius;cu.bevel_resolution=2
    spline=cu.splines.new('POLY');spline.points.add(len(points)-1)
    for point,p in zip(spline.points,points):point.co=(p[0],-p[2],p[1],1)
    ob=bpy.data.objects.new(name,cu);current.objects.link(ob);cu.materials.append(materials[mat]);ob['agent_task']='home_set'
    bpy.context.view_layer.update()
    me=bpy.data.meshes.new_from_object(ob.evaluated_get(bpy.context.evaluated_depsgraph_get()))
    meshob=bpy.data.objects.new(name+'_mesh',me);current.objects.link(meshob);meshob['agent_task']='home_set'
    bpy.data.objects.remove(ob,do_unlink=True)
    return meshob
def ring(name,x,h,z,r,mat):
    return tube(name,[(x+math.cos(t*math.tau/32)*r,h,z+math.sin(t*math.tau/32)*r) for t in range(33)],.012,mat)
def asset(name):
    global current
    current=bpy.data.collections.new(name);scene.collection.children.link(current);assets[name]=current

asset('sofa-teranga') # 2.7m wide; front +Z, seat height .49m.
for x in [-1.14,1.14]:
    for z in [-.41,.39]:box('Solid wood foot',(.10,.17,.10),(x,.085,z),'Walnut',.018)
box('Lower timber plinth',(2.52,.20,1.04),(0,.26,0),'Walnut',.045)
box('Upholstered base',(2.58,.18,1.12),(0,.39,0),'Fabric',.065)
box('Back shell',(2.56,.57,.20),(0,.77,-.46),'Fabric',.07)
for x in [-1.23,1.23]:box('Rounded arm',(.24,.46,1.10),(x,.58,0),'Fabric',.085)
for x in [-.53,.53]:
    box('Separate seat cushion',(1.025,.17,.83),(x,.49,.10),'Fabric',.075)
    back=box('Soft back cushion',(1.035,.45,.25),(x,.80,-.30),'Fabric',.09);back.rotation_euler.x=math.radians(-8)
    tube('Cushion front stitch',[(x-.45,.48,.525),(x+.45,.48,.525)],.004,'Piping')
    tube('Back seam',[(x-.44,1.005,-.19),(x+.44,1.005,-.19)],.004,'Piping')
for x,mat in [(-.85,'Ochre'),(.85,'Cream')]:
    p=box('Loose accent pillow',(.35,.35,.14),(x,.74,.01),mat,.075);p.rotation_euler.y=math.radians(12 if x<0 else -12)

asset('dining-table')
box('Rounded oak top',(1.55,.075,.78),(0,.78,0),'Oak',.035)
box('Under top apron',(1.34,.12,.60),(0,.69,0),'Walnut',.015)
for x in [-.61,.61]:
    for z in [-.23,.23]:box('Tapered timber leg',(.075,.67,.075),(x,.335,z),'Walnut',.018)
box('Indigo table runner',(.32,.007,.70),(0,.821,0),'Indigo',.003)
for x in [-.42,.42]:
    ring('Ceramic plate rim',x,.829,0,.15,'Cream');box('Plate',(.25,.008,.25),(x,.824,0),'Cream',.10)

asset('dining-chair') # front +Z, back -Z
for x in [-.23,.23]:
    for z in [-.23,.23]:box('Chair leg',(.065,.44,.065),(x,.22,z),'Walnut',.013)
box('Oak seat frame',(.59,.075,.60),(0,.45,0),'Oak',.04)
box('Fitted seat pad',(.53,.055,.52),(0,.51,.015),'Cream',.04)
for x in [-.245,.245]:box('Back upright',(.065,.50,.07),(x,.73,-.255),'Walnut',.018)
box('Curved looking backrest',(.55,.24,.085),(0,.84,-.27),'Oak',.07)
for z in [-.21,.21]:box('Chair stretcher',(.48,.045,.045),(0,.24,z),'Walnut',.012)

asset('fridge-kitchen') # one 3x3 reserved kitchen footprint, front +Z.
# Cabinet run on left, refrigerator on right. Model centered at (0,0,0).
box('Cabinet carcass',(1.93,.83,.74),(-.46,.465,-.93),'Cream',.02)
box('Recessed kickboard',(1.81,.10,.61),(-.46,.055,-.96),'Black',.006)
box('Stone worktop',(1.99,.055,.82),(-.46,.915,-.91),'Stone',.015)
for x in [-1.10,-.47,.16]:
    box('Inset cabinet door',(.59,.71,.035),(x,.47,-.538),'Cream',.012)
    box('Door pull',(.22,.022,.032),(x,.76,-.505),'Steel',.008)
    box('Door inset panel',(.49,.58,.014),(x,.46,-.515),'Enamel',.01)
# Recessed sink impression: dark basin and four rim strips instead of a floating cube.
box('Sink bowl',(.54,.014,.44),(-1.02,.948,-.94),'Steel',.08)
box('Sink interior',(.43,.012,.33),(-1.02,.957,-.94),'Black',.06)
for x in [-1.30,-.74]:box('Sink side rim',(.035,.018,.48),(x,.962,-.94),'Steel',.01)
for z in [-1.18,-.70]:box('Sink rim',(.58,.018,.035),(-1.02,.962,z),'Steel',.01)
tube('Gooseneck tap',[(-1.02,.96,-1.25),(-1.02,1.18,-1.25),(-1.02,1.25,-1.15),(-1.02,1.25,-1.03),(-1.02,1.18,-.99)],.023,'Steel')
box('Hob black glass',(.65,.018,.57),(.04,.957,-.93),'Black',.025)
for x in [-.11,.19]:
    for z in [-1.08,-.79]:ring('Burner',x,.974,z,.10,'Steel')
box('Tile backsplash',(1.98,.46,.035),(-.46,1.20,-1.35),'Cream',.006)
for x in [-1.25,-.85,-.45,-.05,.35]:box('Tile grout',(.008,.43,.007),(x,1.2,-1.326),'Stone',0)
box('Tile grout horizontal',(1.96,.008,.007),(-.46,1.20,-1.326),'Stone',0)
box('Upper shelf',(1.8,.055,.24),(-.46,1.65,-1.19),'Oak',.012)
for x in [-.95,-.73]:box('Pantry container',(.14,.19,.14),(x,1.77,-1.18),'Ochre',.025)
# Tall two-door refrigerator with rubber gaps, handles, toe vent, and hinge details.
box('Fridge body',(.84,1.88,.80),(1.02,.96,-.91),'Steel',.055)
box('Rubber door seal',(.79,1.78,.025),(1.02,.97,-.493),'Black',.015)
box('Freezer door',(.78,.52,.065),(1.02,1.60,-.455),'Enamel',.035)
box('Main fridge door',(.78,1.20,.065),(1.02,.72,-.455),'Enamel',.035)
for h in [.99,1.51]:box('Vertical door handle',(.035,.26,.06),(.73,h,-.396),'Steel',.012)
for i in range(8):box('Toe vent',(.055,.025,.012),(.76+i*.073,.10,-.412),'Black',.005)
box('Fridge badge',(.13,.035,.008),(1.20,1.74,-.417),'Steel',.006)

asset('tv-console') # Screen front +Z; sofa must be on +Z side.
for x in [-.78,.78]:box('Console foot',(.085,.15,.30),(x,.075,0),'Walnut',.015)
box('Console carcass',(1.90,.38,.43),(0,.33,0),'Walnut',.025)
box('Console top',(1.96,.05,.47),(0,.545,0),'Oak',.018)
for x in [-.62,.62]:
    box('Storage door',(.58,.28,.025),(x,.34,.23),'Oak',.01)
    box('Storage pull',(.13,.018,.027),(x,.43,.25),'Steel',.006)
box('Media cubby',(.55,.27,.02),(0,.34,.05),'Black',.006)
box('Set top box',(.32,.045,.16),(0,.24,.17),'Black',.009)
for x in [-.48,.48]:tube('TV angled foot',[(x-.10,.58,.13),(x,.64,-.015),(x+.10,.58,.13)],.016,'Black')
box('Thin television body',(1.72,1.01,.065),(0,1.13,-.015),'Black',.024)
box('Inset glass screen',(1.64,.915,.009),(0,1.14,.023),'Glass',.012)
# Very subtle glass reflection bands, not a bright emissive billboard.
box('Screen glass reflection',(.018,.83,.003),(-.63,1.14,.029),'Indigo',.001)
box('TV status LED',(.012,.008,.004),(.68,.638,.025),'Cream',.002)

report={}
for name,coll in assets.items():
    # Merge by material for efficient draw calls. Unselected assets never enter the GLB.
    for mat in materials.values():
        selected=[o for o in coll.objects if o.type=='MESH' and o.data.materials[0]==mat]
        if not selected:continue
        for o in bpy.context.selected_objects:o.select_set(False)
        for o in selected:o.select_set(True)
        bpy.context.view_layer.objects.active=selected[0]
        if len(selected)>1:bpy.ops.object.join()
        selected[0].name=name+'_'+mat.name
    bpy.context.view_layer.update();objects=list(coll.objects);pts=[o.matrix_world@v.co for o in objects for v in o.data.vertices]
    lo=[min(p[k] for p in pts) for k in range(3)];hi=[max(p[k] for p in pts) for k in range(3)];tris=0
    for o in objects:o.data.calc_loop_triangles();tris+=len(o.data.loop_triangles)
    assert tris<16000,(name,tris)
    assert lo[2]>-1e-5,(name,lo)
    for o in bpy.context.selected_objects:o.select_set(False)
    for o in objects:o.select_set(True)
    bpy.ops.export_scene.gltf(filepath=os.path.join(PUBLIC,name+'.glb'),export_format='GLB',use_selection=True,export_yup=True,export_animations=False)
    report[name]={'triangles':tris,'draws':len(objects),'minBlender':lo,'maxBlender':hi}
with open(os.path.join(OUT,'asset-audit.json'),'w') as f:json.dump(report,f,indent=2)
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(ROOT,'art','furniture','home-furnishings.blend'),copy=True)
# Review each object from front three-quarter and reverse three-quarter.
scene.render.engine='BLENDER_EEVEE';scene.eevee.taa_render_samples=32;scene.render.resolution_x=800;scene.render.resolution_y=640;scene.render.resolution_percentage=100;scene.world.color=(.20,.20,.20)
for name,loc,energy,size in [('Key',(-3,-4,5),450,4),('Fill',(4,-1,3),300,4),('Rim',(0,4,4),350,3)]:
    light=bpy.data.lights.new(name,'AREA');light.energy=energy;light.size=size;ob=bpy.data.objects.new(name,light);scene.collection.objects.link(ob);ob.location=loc;ob.rotation_euler=(Vector((0,0,.5))-ob.location).to_track_quat('-Z','Y').to_euler()
camera=bpy.data.cameras.new('FurnitureReview');cam=bpy.data.objects.new('FurnitureReview',camera);scene.collection.objects.link(cam);scene.camera=cam;camera.type='ORTHO'
for name,coll in assets.items():
    for other in assets.values():other.hide_render=other!=coll
    lo=Vector(report[name]['minBlender']);hi=Vector(report[name]['maxBlender']);target=(lo+hi)/2;camera.ortho_scale=max(hi.x-lo.x,hi.z-lo.z,hi.y-lo.y)*1.85
    for view,direction in [('front',(3,-4,2.5)),('reverse',(-3,4,2.5))]:
        cam.location=target+Vector(direction);cam.rotation_euler=(target-cam.location).to_track_quat('-Z','Y').to_euler();scene.render.filepath=os.path.join(OUT,name+'-'+view+'.png');bpy.ops.render.render(write_still=True)
print('RESULT',json.dumps(report))
