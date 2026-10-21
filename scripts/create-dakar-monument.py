"""Original paired bronze memorial study; isolated Blender CLI scene only.

Two tailored figures and a raised leafy branch, inspired by the supplied Dakar
reference. No attribution to a historical monument or specific persons.
"""
import bpy
import bmesh
import math
import json
import traceback
from pathlib import Path
from mathutils import Vector, Matrix

ROOT=Path(__file__).resolve().parents[1]
ART=ROOT/'artifacts/dakar-city/monument'
OUT=ROOT/'public/models/dakar-city/monument.glb'
PRE=ROOT/'output/dakar-city'
for folder in (ART,OUT.parent,PRE):folder.mkdir(parents=True,exist_ok=True)
LOG=PRE/'monument-build.log'
LOG.write_text('Starting original memorial sculpture\n')

def log(value):
    print(value,flush=True)
    with LOG.open('a') as f:f.write(str(value)+'\n')

bpy.ops.object.select_all(action='SELECT')
bpy.ops.object.delete(use_global=False)

def p(x,f,h):return Vector((x,-f,h))

def material(name,color,rough=.49,metal=.65):
    m=bpy.data.materials.new(name);m.use_nodes=True
    n=m.node_tree.nodes.get('Principled BSDF')
    n.inputs['Base Color'].default_value=(*color,1)
    n.inputs['Metallic'].default_value=metal
    n.inputs['Roughness'].default_value=rough
    return m

bronze=material('Weathered bronze · warm cast surface',(.20,.13,.065))
dark=material('Bronze in sculpted recesses',(.055,.049,.035),.65,.45)
edge=material('Raised burnished bronze',(.26,.18,.09),.38,.7)

def mesh(name,vertices,faces,mat=bronze,smooth=True):
    me=bpy.data.meshes.new(name);me.from_pydata([p(*v) for v in vertices],[],faces);me.update()
    bm=bmesh.new();bm.from_mesh(me);bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces));bm.to_mesh(me);bm.free()
    ob=bpy.data.objects.new(name,me);bpy.context.collection.objects.link(ob)
    ob.data.materials.append(mat)
    for face in me.polygons:face.use_smooth=smooth
    return ob

def bevel(ob,width=.008,segments=2):
    bpy.context.view_layer.objects.active=ob
    mod=ob.modifiers.new('Cast softened edges','BEVEL');mod.width=width;mod.segments=segments
    bpy.ops.object.modifier_apply(modifier=mod.name)
    return ob

def sweep(name,stations,mat=bronze,sides=16,flute=0):
    """Sculpted elliptical cross sections along an anatomically posed axis."""
    if len(stations)>=3:
        sampled=[]
        for k in range(len(stations)-1):
            q0=stations[max(0,k-1)];q1=stations[k]
            q2=stations[k+1];q3=stations[min(len(stations)-1,k+2)]
            for step in range(3):
                t=step/3
                q=tuple(.5*((2*q1[d])+(-q0[d]+q2[d])*t+(2*q0[d]-5*q1[d]+4*q2[d]-q3[d])*t*t+(-q0[d]+3*q1[d]-3*q2[d]+q3[d])*t*t*t) for d in range(5))
                sampled.append(q)
        sampled.append(stations[-1]);stations=sampled
    verts=[];faces=[]
    for i,(x,f,h,rx,ry) in enumerate(stations):
        point=Vector((x,f,h))
        tangent=Vector(stations[min(i+1,len(stations)-1)][:3])-Vector(stations[max(i-1,0)][:3])
        tangent.normalize();u=tangent.cross(Vector((0,1,0)))
        if u.length<.01:u=tangent.cross(Vector((1,0,0)))
        u.normalize();v=tangent.cross(u).normalized()
        for j in range(sides):
            a=j*math.tau/sides
            variation=1+flute*(math.cos(a*5+i*.75)+.35*math.sin(a*9-i*.9))
            co=point+(u*math.cos(a)*rx+v*math.sin(a)*ry)*variation
            verts.append(tuple(co))
    for i in range(len(stations)-1):
        for j in range(sides):faces.append((i*sides+j,i*sides+(j+1)%sides,(i+1)*sides+(j+1)%sides,(i+1)*sides+j))
    faces.extend([tuple(reversed(range(sides))),tuple((len(stations)-1)*sides+j for j in range(sides))])
    return mesh(name,verts,faces,mat)

def tube(name,points,radius,mat=bronze,sides=8):
    return sweep(name,[(*point,radius,radius) for point in points],mat,sides)

def ellipsoid(name,loc,scale,mat=bronze,segments=24,rings=14):
    # Used for sculpt masses and small anatomy, never left as an unjoined limb.
    bpy.ops.mesh.primitive_uv_sphere_add(segments=segments,ring_count=rings,location=p(*loc))
    ob=bpy.context.object;ob.name=name;ob.scale=(scale[0],scale[1],scale[2])
    bpy.ops.object.transform_apply(location=False,rotation=False,scale=True)
    ob.data.materials.append(mat)
    for face in ob.data.polygons:face.use_smooth=True
    return ob

def patch(name,points,mat=bronze,thickness=.008):
    ob=mesh(name,points,[tuple(range(len(points)))],mat)
    mod=ob.modifiers.new('Cast relief thickness','SOLIDIFY');mod.thickness=thickness
    bpy.context.view_layer.objects.active=ob;bpy.ops.object.modifier_apply(modifier=mod.name)
    bevel(ob,.004,2)
    return ob

def join(objects,name,remesh=None,decimate=None):
    bpy.ops.object.select_all(action='DESELECT')
    for ob in objects:ob.select_set(True)
    bpy.context.view_layer.objects.active=objects[0];bpy.ops.object.join()
    ob=bpy.context.object;ob.name=name
    if remesh:
        mod=ob.modifiers.new('Unified modeled sculpt','REMESH');mod.mode='VOXEL';mod.voxel_size=remesh;mod.use_smooth_shade=True
        bpy.ops.object.modifier_apply(modifier=mod.name)
        mod=ob.modifiers.new('Gentle sculpt polish','SMOOTH');mod.factor=.45;mod.iterations=2
        bpy.ops.object.modifier_apply(modifier=mod.name)
    if decimate:
        count=sum(len(face.vertices)-2 for face in ob.data.polygons)
        if count>decimate:
            mod=ob.modifiers.new('Browser silhouette budget','DECIMATE');mod.ratio=decimate/count
            bpy.ops.object.modifier_apply(modifier=mod.name)
    for face in ob.data.polygons:face.use_smooth=True
    return ob

def boot(name,x,f,h,lean=0):
    # Broad toe, raised instep, pinched ankle and rounded heel in one authored form.
    rings=[(-.12,.065,.025,.10),(-.07,.085,.015,.14),(.03,.09,.015,.145),(.14,.085,.016,.09),(.20,.065,.018,.067)]
    verts=[];faces=[]
    for forward,width,base,top in rings:
        for j in range(16):
            a=math.tau*j/16
            verts.append((x+math.cos(a)*width,f+forward,h+base+(top-base)*(.5+.5*math.sin(a))))
    for k in range(len(rings)-1):
        for j in range(16):faces.append((k*16+j,k*16+(j+1)%16,(k+1)*16+(j+1)%16,(k+1)*16+j))
    faces.extend([tuple(reversed(range(16))),tuple(64+j for j in range(16))])
    ob=mesh(name+' shaped leather boot',verts,faces)
    tube(name+' sole welt',[(x-.075,f-.07,h+.025),(x-.086,f+.06,h+.025),(x-.06,f+.18,h+.025),(x+.06,f+.18,h+.025),(x+.086,f+.06,h+.025),(x+.075,f-.07,h+.025)],.009,dark)
    for offset in (.04,.075,.11):tube(name+' instep seam',[(x-.055,f+offset,h+.105-offset*.25),(x,f+offset+.008,h+.117-offset*.25),(x+.055,f+offset,h+.105-offset*.25)],.004,edge)
    return ob

def hand(name,center,direction=(0,0,-1),grip=False):
    # Palm, articulated knuckles, four separate phalange sweeps, opposed thumb.
    center=Vector(center);d=Vector(direction).normalized()
    across=Vector((1,0,0))
    if abs(d.dot(across))>.8:across=Vector((0,1,0))
    across=(across-d*d.dot(across)).normalized();depth=d.cross(across).normalized()
    objects=[]
    wrist=center-d*.085
    objects.append(sweep(name+' anatomical wrist',[(*wrist,.029,.025),(*(center-d*.045),.032,.026),(*(center-d*.018),.037,.027)],sides=14))
    a=center-d*.04;b=center+d*.035
    objects.append(sweep(name+' palm',[(*a,.048,.027),(*center,.051,.029),(*b,.044,.026)],sides=16))
    for i in range(4):
        start=center+d*.025+across*((i-1.5)*.021)
        length=[.066,.082,.078,.058][i]
        if grip:
            nodes=[start,start+d*length*.45+depth*.014,start+d*length*.65+depth*.041,start+d*length*.32+depth*.052]
        else:
            nodes=[start,start+d*length*.42,start+d*length*.80+depth*.012,start+d*length+depth*.02]
        objects.append(sweep(name+' articulated finger '+str(i),[(*q,r,r*.85) for q,r in zip(nodes,(.012,.011,.009,.006))],sides=9))
    thumb=center-across*.046-d*.013
    objects.append(sweep(name+' opposed thumb',[(*thumb,.016,.014),(*(thumb+d*.032-across*.018),.014,.012),(*(center+d*.035+depth*.045-across*.028),.010,.009)],sides=10))
    return join(objects,name+' unified hand',.004,2500)

def head(name,cap='fez'):
    objects=[]
    # Cranial/jaw profile is explicitly shaped; front-only sculpting introduces
    # cheekbones, eye sockets, brow and nasolabial/chin planes into the base skin.
    profiles=[(1.50,.045,.046),(1.53,.062,.064),(1.56,.074,.081),(1.59,.083,.091),
              (1.63,.093,.098),(1.67,.103,.102),(1.71,.106,.103),(1.75,.103,.097),
              (1.79,.094,.087),(1.82,.074,.066),(1.84,.035,.030)]
    verts=[];faces=[];n=40
    for h,rx,depth in profiles:
        for j in range(n):
            a=math.tau*j/n;x=math.sin(a)*rx;f=math.cos(a)*depth
            front=max(0,math.cos(a))**6
            # Nose root, cheeks and mouth planes produce a purposeful face.
            f+=front*(.014*math.exp(-((h-1.66)/.05)**2))
            f-=front*.009*math.exp(-((h-1.705)/.013)**2)
            verts.append((x,f,h))
    for k in range(len(profiles)-1):
        for j in range(n):faces.append((k*n+j,k*n+(j+1)%n,(k+1)*n+(j+1)%n,(k+1)*n+j))
    faces.extend([tuple(reversed(range(n))),tuple((len(profiles)-1)*n+j for j in range(n))])
    objects.append(mesh(name+' anatomical head',verts,faces))
    objects.append(sweep(name+' nose bridge',[(0,.101,1.722,.012,.010),(0,.122,1.685,.016,.014),(0,.143,1.66,.019,.016),(0,.132,1.65,.017,.010)],sides=12))
    for side in (-1,1):
        objects.append(ellipsoid(name+' cheek plane',(side*.060,.083,1.658),(.041,.013,.028)))
        objects.append(ellipsoid(name+' nose wing',(side*.018,.123,1.652),(.012,.011,.010),segments=16,rings=8))
        objects.append(sweep(name+' modeled brow',[(side*.020,.108,1.714,.009,.010),(side*.048,.109,1.722,.012,.010),(side*.077,.090,1.713,.008,.008)],sides=10))
        objects.append(ellipsoid(name+' ear lobe',(side*.105,-.008,1.66),(.020,.021,.040),segments=16,rings=10))
    objects.append(ellipsoid(name+' chin',(0,.083,1.565),(.046,.015,.019)))
    skin=join(objects,name+' sculpted face',.0038,7000)
    # Lids, shallow bronze pupils, lips, and ear rims stay crisp after union.
    for side in (-1,1):
        x=side*.047
        patch(name+' recessed almond eye',[(x-.022,.113,1.699),(x,.120,1.708),(x+.022,.108,1.699),(x,.117,1.693)],dark,.002)
        tube(name+' upper eyelid',[(x-.022,.115,1.699),(x,.123,1.709),(x+.022,.111,1.699)],.004,bronze,6)
        ellipsoid(name+' bronze iris',(x,.124,1.701),(.005,.003,.006),bronze,12,6)
        tube(name+' ear helix',[(side*.112,.009,1.628),(side*.120,.014,1.655),(side*.119,.005,1.687),(side*.108,-.008,1.690)],.005,edge,7)
    tube(name+' upper lip',[(-.033,.103,1.617),(-.012,.119,1.621),(0,.118,1.617),(.012,.119,1.621),(.033,.103,1.617)],.006,bronze,8)
    tube(name+' mouth line',[(-.029,.111,1.613),(0,.123,1.611),(.029,.111,1.613)],.003,dark,6)
    tube(name+' lower lip',[(-.026,.106,1.608),(0,.121,1.603),(.026,.106,1.608)],.006,bronze,8)
    if cap=='fez':
        sweep(name+' tailored high cap',[(0,-.005,1.772,.105,.102),(0,-.006,1.82,.112,.106),(0,-.018,1.91,.095,.086),(0,-.018,1.925,.080,.073)],sides=32,flute=.025)
        for h in (1.786,1.804):
            tube(name+' cap rolled band',[(math.sin(a)*.109,math.cos(a)*.105-.005,h) for a in [j*math.tau/40 for j in range(41)]],.008,edge)
        tube(name+' cap tassel',[(.01,-.02,1.93),(.065,-.05,1.92),(.105,-.07,1.87),(.113,-.071,1.79)],.007,dark)
    else:
        # Oval soft brim and domed crown, explicitly modeled radial profile.
        verts=[];faces=[];rings=[(1.76,.157,.139),(1.775,.151,.135),(1.795,.121,.111),(1.84,.107,.100),(1.88,.078,.076),(1.897,.024,.026)]
        for h,rx,rf in rings:
            for j in range(40):
                a=math.tau*j/40;verts.append((math.sin(a)*rx,math.cos(a)*rf,h+.008*math.cos(a)))
        for k in range(len(rings)-1):
            for j in range(40):faces.append((k*40+j,k*40+(j+1)%40,(k+1)*40+(j+1)%40,(k+1)*40+j))
        faces.append(tuple((len(rings)-1)*40+j for j in range(40)))
        mesh(name+' sculpted brimmed cap',verts,faces)
        tube(name+' rolled cap rim',[(math.sin(a)*.157,math.cos(a)*.139,1.76+.008*math.cos(a)) for a in [j*math.tau/40 for j in range(41)]],.007,edge)
    return skin

def torso(name,longcoat=False):
    # Cross sections narrow at waist, widen into shoulders, and turn in at neck.
    sweep(name+' tailored torso',[(0,0,.96,.170,.125),(0,-.003,1.04,.182,.127),
        (0,-.006,1.16,.205,.135),(0,-.012,1.30,.225,.142),(0,-.014,1.40,.235,.135),
        (0,-.008,1.47,.175,.114),(0,0,1.505,.082,.072)],sides=36,flute=.035)
    sweep(name+' neck',[(0,0,1.45,.070,.061),(0,.003,1.52,.063,.059),(0,0,1.57,.061,.057)],sides=20)
    # Open skirt has an actual center gap and asymmetric cloth flutes.
    bottom=.50 if longcoat else .79
    rings=[(bottom,.285,.175),(bottom+.07,.277,.174),(.91,.202,.145),(1.04,.181,.132)]
    verts=[];faces=[];n=36
    for k,(h,rx,rf) in enumerate(rings):
        for j in range(n):
            a=.10+(math.tau-.20)*j/(n-1)
            fold=1+.065*math.cos(7*a+k*.35)+.025*math.sin(11*a)
            verts.append((math.sin(a)*rx*fold,math.cos(a)*rf*fold,h+.014*math.sin(a*3)))
    for k in range(len(rings)-1):
        for j in range(n-1):faces.append((k*n+j,k*n+j+1,(k+1)*n+j+1,(k+1)*n+j))
    skirt=mesh(name+' folded open coat skirt',verts,faces)
    mod=skirt.modifiers.new('Bronze hem thickness','SOLIDIFY');mod.thickness=.014
    bpy.context.view_layer.objects.active=skirt;bpy.ops.object.modifier_apply(modifier=mod.name)
    mod=skirt.modifiers.new('Supple sculpted cloth','SUBSURF');mod.levels=1
    bpy.ops.object.modifier_apply(modifier=mod.name)
    # Raised seams, lapels and pockets give tailored structure at inspection distance.
    for side in (-1,1):
        patch(name+' folded lapel',[(side*.054,.100,1.50),(side*.154,.122,1.426),(side*.102,.160,1.30),(side*.021,.145,1.41)],edge)
        patch(name+' chest pocket',[(side*.075,.145,1.28),(side*.165,.130,1.28),(side*.164,.139,1.17),(side*.081,.151,1.17)],bronze)
        patch(name+' pocket flap',[(side*.070,.151,1.285),(side*.171,.137,1.285),(side*.158,.158,1.25),(side*.092,.166,1.25)],edge)
        tube(name+' lower coat seam',[(side*.031,.176,bottom+.02),(side*.022,.154,.88),(side*.018,.146,1.02)],.006,edge)
        # A few directional folds, rising out of waist tension and elbow/collar.
        tube(name+' waist diagonal fold',[(side*.175,.073,1.04),(side*.143,.126,1.08),(side*.10,.146,1.12)],.008,bronze)
        tube(name+' shoulder seam',[(side*.077,.087,1.48),(side*.170,.065,1.46),(side*.232,.023,1.414)],.006,edge)
    for h in (1.39,1.31,1.23,1.15,1.07):
        ellipsoid(name+' uniform button',(0,.153,h),(.012,.009,.012),edge,12,8)
    tube(name+' waist belt',[(-.175,.04,1.025),(-.14,.114,1.025),(0,.143,1.025),(.14,.114,1.025),(.175,.04,1.025)],.014,dark)
    patch(name+' belt buckle',[(-.027,.161,1.046),(.027,.161,1.046),(.027,.161,1.006),(-.027,.161,1.006)],edge)

def branch(handpoint):
    hx,hf,hh=handpoint
    stem=[(hx+.035,hf+.02,hh-.035),(hx-.02,hf+.035,hh+.14),(hx-.10,hf+.035,hh+.32),(hx-.12,hf+.025,hh+.42)]
    sweep('Raised branch tapered stem',[(*q,r,r) for q,r in zip(stem,(.013,.012,.009,.003))],sides=10)
    for i in range(9):
        t=i/9;side=-1 if i%2==0 else 1
        root=Vector((hx-.015-.10*t,hf+.035,hh+.10+.29*t))
        end=root+Vector((side*(.10-.025*t),.014,.08))
        mid=(root+end)/2+Vector((0,.014,.018))
        width=.035*(1-.25*t)
        direction=(end-root).normalized();perp=Vector((-direction.z,0,direction.x))*width
        # A raised center ridge and curved blade read as botanical leaves in bronze.
        vertices=[tuple(root),tuple(mid+perp),tuple(end),tuple(mid-perp),tuple(mid+Vector((0,.015,0)))]
        mesh('Bronze leafy branch blade '+str(i),vertices,[(0,1,4),(1,2,4),(2,3,4),(3,0,4)],edge)
        tube('Leaf midrib '+str(i),[tuple(root),tuple(mid+Vector((0,.016,0))),tuple(end)],.003,bronze,6)

def figure(name,offset,yaw,raised=False):
    before=set(bpy.context.scene.objects)
    torso(name,longcoat=raised)
    # Contrapposto: one leg nearly straight, the other moved outward and forward.
    for side in (-1,1):
        outward=.115 if side<0 else .17
        footx=side*outward;footf=.10 if side<0 else -.07
        boot(name+(' left' if side<0 else ' right'),footx,footf,.015)
        sweep(name+' trouser leg '+str(side),[
            (footx,footf,.12,.061,.064),(footx,footf-.015,.30,.067,.066),
            (side*.13,footf+.012,.51,.076,.073),(side*.11,.002,.71,.100,.088),
            (side*.10,-.008,.96,.115,.108)],sides=20,flute=.065)
        sweep(name+' boot shaft '+str(side),[(footx,footf,.10,.066,.069),(footx,footf-.014,.23,.068,.067),
            (side*.142,footf-.008,.40,.075,.073)],sides=20,flute=.025)
        for h in (.23,.285,.34,.39):
            tube(name+' boot wrapped seam',[(footx+math.sin(a)*.071,footf+math.cos(a)*.073-.009,h) for a in [j*math.tau/24 for j in range(25)]],.004,dark,6)
        tube(name+' trouser knee fold',[(side*.13-.055,footf+.058,.50),(side*.13,footf+.085,.485),(side*.13+.055,footf+.058,.50)],.009,bronze)
    head(name,'brim' if raised else 'fez')
    if raised:
        # Shoulder/elbow/wrist form an open diagonal, not an upright rod.
        arm=[(-.14,0,1.41,.110,.105),(-.205,0,1.42,.112,.105),(-.33,.012,1.47,.105,.095),
             (-.49,.025,1.57,.087,.083),(-.58,.035,1.72,.083,.076),
             (-.66,.05,1.89,.064,.060),(-.68,.05,1.95,.059,.054)]
        sweep(name+' raised coat sleeve',arm,sides=24,flute=.045)
        tube(name+' raised cuff edge',[(-.73,.09,1.945),(-.68,.116,1.95),(-.63,.09,1.955)],.010,edge)
        hand(name+' raised grip',(-.696,.065,2.007),(-.17,.03,1),True)
        branch((-.697,.086,2.025))
        # Other arm draws gently toward the companion's shoulder/back.
        sweep(name+' companion sleeve',[(.13,-.015,1.41,.108,.101),(.20,-.015,1.42,.108,.101),(.31,-.05,1.36,.100,.09),(.33,.01,1.16,.084,.079),(.26,.14,1.11,.061,.055)],sides=24,flute=.03)
        hand(name+' resting hand',(.215,.177,1.10),(-1,.1,-.25))
    else:
        sweep(name+' bent right sleeve',[(.14,0,1.41,.11,.106),(.205,0,1.42,.115,.106),(.30,.003,1.30,.108,.095),(.31,.075,1.16,.090,.083),(.235,.17,1.16,.073,.066),(.14,.205,1.21,.061,.054)],sides=24,flute=.03)
        hand(name+' hand at chest',(.104,.222,1.225),(-1,.05,.15),True)
        sweep(name+' relaxed left sleeve',[(-.14,0,1.41,.108,.102),(-.20,0,1.42,.108,.102),(-.27,.014,1.29,.098,.090),(-.26,.065,1.10,.083,.075),(-.20,.16,.99,.061,.057)],sides=24,flute=.03)
        hand(name+' open left hand',(-.185,.19,.93),(.1,.06,-1))
        # A shoulder sash and hip pouch add culturally neutral memorial detail.
        patch(name+' diagonal shoulder sash',[(.12,.143,1.46),(.17,.145,1.43),(-.12,.163,.99),(-.17,.156,1.01)],dark)
        sweep(name+' hip satchel',[(-.19,-.03,.90,.10,.045),(-.20,-.03,1.00,.10,.049),(-.19,-.03,1.06,.092,.042)],sides=20,flute=.025)
    objects=[o for o in bpy.context.scene.objects if o not in before]
    rotation=Matrix.Rotation(yaw,4,'Z')
    transform=Matrix.Translation(p(*offset))@rotation
    for ob in objects:ob.matrix_world=transform@ob.matrix_world
    log('Authored '+name+' with '+str(len(objects))+' named sculpt parts')

def aim(ob,point):ob.rotation_euler=(Vector(point)-ob.location).to_track_quat('-Z','Y').to_euler()

def bake_material(statue):
    """Bake the custom bronze/patina and micro-surface normal to glTF textures."""
    # One unified material keeps the dense sculpt to one browser draw call.
    tones=statue.data.color_attributes.new(name='SculptRoleTone',type='FLOAT_COLOR',domain='CORNER')
    for face in statue.data.polygons:
        source=statue.data.materials[face.material_index] if face.material_index<len(statue.data.materials) else bronze
        color=(.35,.39,.37,1) if source==dark else (1.0,.97,.88,1) if source==edge else (.89,.89,.89,1)
        for loop in face.loop_indices:tones.data[loop].color=color
    statue.data.materials.clear();statue.data.materials.append(bronze)
    for f in statue.data.polygons:f.material_index=0
    nodes=bronze.node_tree.nodes;links=bronze.node_tree.links
    shader=nodes.get('Principled BSDF')
    texcoord=nodes.new('ShaderNodeTexCoord')
    noise=nodes.new('ShaderNodeTexNoise');noise.inputs['Scale'].default_value=5.5;noise.inputs['Detail'].default_value=4.0;noise.inputs['Roughness'].default_value=.7
    links.new(texcoord.outputs['Generated'],noise.inputs['Vector'])
    ramp=nodes.new('ShaderNodeValToRGB')
    cr=ramp.color_ramp
    cr.elements[0].position=.22;cr.elements[0].color=(.070,.061,.038,1)
    cr.elements[1].position=.80;cr.elements[1].color=(.28,.19,.090,1)
    cr.elements.new(.47).color=(.16,.109,.050,1)
    cr.elements.new(.61).color=(.11,.145,.105,1)
    links.new(noise.outputs['Fac'],ramp.inputs['Fac'])
    vertex=nodes.new('ShaderNodeVertexColor');vertex.layer_name='SculptRoleTone'
    tone=nodes.new('ShaderNodeMixRGB');tone.blend_type='MULTIPLY';tone.inputs[0].default_value=1
    links.new(ramp.outputs['Color'],tone.inputs[1]);links.new(vertex.outputs['Color'],tone.inputs[2]);links.new(tone.outputs[0],shader.inputs['Base Color'])
    fine=nodes.new('ShaderNodeTexNoise');fine.inputs['Scale'].default_value=165;fine.inputs['Detail'].default_value=2
    links.new(texcoord.outputs['Generated'],fine.inputs['Vector'])
    bump=nodes.new('ShaderNodeBump');bump.inputs['Strength'].default_value=.20;bump.inputs['Distance'].default_value=.008
    links.new(fine.outputs['Fac'],bump.inputs['Height']);links.new(bump.outputs['Normal'],shader.inputs['Normal'])
    bpy.ops.object.select_all(action='DESELECT');statue.select_set(True);bpy.context.view_layer.objects.active=statue
    bpy.ops.object.mode_set(mode='EDIT');bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.smart_project(angle_limit=1.05,island_margin=.008)
    bpy.ops.object.mode_set(mode='OBJECT')
    scene=bpy.context.scene;scene.render.engine='CYCLES';scene.cycles.samples=8
    scene.render.bake.margin=8
    scene.render.bake.use_pass_direct=False;scene.render.bake.use_pass_indirect=False;scene.render.bake.use_pass_color=True
    albedo=bpy.data.images.new('Memorial cast bronze and patina',width=1024,height=1024)
    bake=nodes.new('ShaderNodeTexImage');bake.image=albedo;nodes.active=bake
    bpy.ops.object.bake(type='DIFFUSE')
    albedo.filepath_raw=str(ART/'bronze-albedo.png');albedo.file_format='PNG';albedo.save()
    normal=bpy.data.images.new('Memorial cast metal normal',width=1024,height=1024);normal.colorspace_settings.name='Non-Color'
    normalnode=nodes.new('ShaderNodeTexImage');normalnode.image=normal;nodes.active=normalnode
    bpy.ops.object.bake(type='NORMAL')
    normal.filepath_raw=str(ART/'bronze-normal.png');normal.file_format='PNG';normal.save()
    for link in list(shader.inputs['Base Color'].links):links.remove(link)
    for link in list(shader.inputs['Normal'].links):links.remove(link)
    links.new(bake.outputs['Color'],shader.inputs['Base Color'])
    normalmap=nodes.new('ShaderNodeNormalMap');normalmap.inputs['Strength'].default_value=.48
    links.new(normalnode.outputs['Color'],normalmap.inputs['Color']);links.new(normalmap.outputs['Normal'],shader.inputs['Normal'])
    statue.data.color_attributes.remove(tones)
    log('Baked original 1K bronze color/patina and cast-metal normal texture')

def render_preview(statue):
    scene=bpy.context.scene;scene.cycles.samples=24;scene.cycles.use_denoising=True
    scene.render.resolution_x=1000;scene.render.resolution_y=1100;scene.render.resolution_percentage=100
    scene.render.image_settings.file_format='PNG'
    scene.world.use_nodes=True
    bg=scene.world.node_tree.nodes.get('Background');bg.inputs['Color'].default_value=(.70,.78,.81,1);bg.inputs['Strength'].default_value=.65
    scene.view_settings.view_transform='AgX'
    ground=material('Preview sandstone',(.50,.43,.31),.85,0)
    bpy.ops.mesh.primitive_plane_add(size=200,location=(0,0,-.015));bpy.context.object.data.materials.append(ground)
    for loc,energy,size,color in [((-4,-6,8),1900,5,(1,.85,.65)),((5,-2,6),1300,4,(.73,.86,1)),((1,5,7),1800,3,(1,.92,.75))]:
        bpy.ops.object.light_add(type='AREA',location=loc);ob=bpy.context.object;ob.data.energy=energy;ob.data.shape='DISK';ob.data.size=size;ob.data.color=color;aim(ob,(0,0,2))
    bpy.ops.object.camera_add(location=(6,-9,5));camera=bpy.context.object;camera.data.type='ORTHO';camera.data.ortho_scale=5.2;scene.camera=camera
    for name,loc in [('front',(5,-9,4.3)),('back',(-5,8,4.2)),('face',(.8,-6,3.6))]:
        camera.location=loc;camera.data.ortho_scale=2.8 if name=='face' else 5.2
        aim(camera,(0,0,2.85 if name=='face' else 2.0))
        scene.render.filepath=str(PRE/('monument-'+name+'.png'));bpy.ops.render.render(write_still=True);log('Rendered '+name)

try:
    figure('Figure of fellowship',(-.27,-.07,0),-.04,True)
    figure('Figure of dignity',(.27,.09,0),.10,False)
    source=[o for o in bpy.context.scene.objects if o.type=='MESH']
    # A low sculpted cast base connects boots; the stone architectural plinth is external.
    sweep('Irregular oval cast base',[(0,0,.012,.58,.38),(0,0,.055,.61,.40),(0,0,.081,.58,.38)],sides=48,flute=.025)
    source=[o for o in bpy.context.scene.objects if o.type=='MESH']
    bpy.ops.wm.save_as_mainfile(filepath=str(ART/'monument-editable.blend'))
    statue=join(source,'Dakar Life · Fellowship bronze monument',decimate=52000)
    # Ground, center, and normalize final 4 m overall height including leafy branch.
    bpy.ops.object.transform_apply(location=False,rotation=True,scale=True)
    coords=[statue.matrix_world@v.co for v in statue.data.vertices]
    minimum=Vector(tuple(min(v[i] for v in coords) for i in range(3)));maximum=Vector(tuple(max(v[i] for v in coords) for i in range(3)))
    center=(minimum+maximum)/2;factor=4/(maximum.z-minimum.z)
    for vert in statue.data.vertices:
        co=statue.matrix_world@vert.co;vert.co=Vector(((co.x-center.x)*factor,(co.y-center.y)*factor,(co.z-minimum.z)*factor))
    statue.matrix_world=Matrix.Identity(4)
    bake_material(statue)
    bpy.ops.object.select_all(action='DESELECT');statue.select_set(True);bpy.context.view_layer.objects.active=statue
    bpy.ops.export_scene.gltf(filepath=str(OUT),export_format='GLB',use_selection=True,export_yup=True,export_animations=False,export_cameras=False,export_lights=False)
    bpy.ops.wm.save_as_mainfile(filepath=str(ART/'monument-final.blend'))
    coords=[v.co for v in statue.data.vertices]
    lo=[min(v[i] for v in coords) for i in range(3)];hi=[max(v[i] for v in coords) for i in range(3)]
    metrics={'name':'Fellowship · original paired bronze memorial','authorship':'Original interpretation inspired by user-provided photo; no historical attribution','units':'meters','up':'+Y','forward':'+Z','ground':0,'height':4,'bounds':{'min':[lo[0],lo[2],-hi[1]],'max':[hi[0],hi[2],-lo[1]]},'triangles':sum(len(p.vertices)-2 for p in statue.data.polygons),'meshes':1,'materials':1,'textures':2,'textureResolution':'1024×1024','glbBytes':OUT.stat().st_size}
    (ART/'metrics.json').write_text(json.dumps(metrics,indent=2));log(metrics)
    render_preview(statue)
    log('COMPLETE')
except Exception:
    log(traceback.format_exc());raise
