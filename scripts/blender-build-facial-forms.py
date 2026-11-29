"""Neutral-basis facial keys from the approved mesh, never remesh the rig.
Game target: no extra triangles/textures/bones. Same continuous cage as TS.
Separate Blender authoring copy plus front/profile reference review sheets.
"""
import bpy,os,json,math
from mathutils import Vector
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
with open(os.path.join(ROOT,'assets','character-reference','facial-forms.json'),encoding='utf8') as file:FORMS=json.load(file)
DEFAULT={'nose':'original','mouth':'original','eyes':'original','face':'oval'}
def smooth(a,b,x):
    t=max(0,min(1,(x-a)/(b-a)));return t*t*(3-2*t)
def bell(x,c,r):return math.exp(-((x-c)/r)**2)
def window(d,inner,outer):return 1-smooth(inner,outer,abs(d))
def deform(x,y,z,value):
    if z<1.31:return (x,y,z)
    px,py,pz=x,y,z;front=1-smooth(-.072,-.035,y)
    nose=FORMS['nose'][value['nose']]
    if value['nose']!='original':
        w=window(x,.016,.034)*window(z-1.431,.015,.038)*front;tip=bell(z,1.428,.010)
        px+=x*(nose['width']-1)*w;py-=(nose['projection']*(1-tip*.55)+nose['tip']*tip)*w
    mouth=FORMS['mouth'][value['mouth']]
    if value['mouth']!='original':
        w=window(x,.027,.047)*window(z-1.396,.009,.025)*front
        px+=x*(mouth['width']-1)*w;pz+=(z-1.396)*(mouth['height']-1)*w;py-=mouth['projection']*w
    eye=FORMS['eyes'][value['eyes']]
    if value['eyes']!='original':
        center=-.0415 if x<0 else .0415;dx=x-center;w=window(dx,.027,.052)*math.exp(-((z-1.452)/.025)**4)*(1-smooth(-.035,.005,y))*smooth(.001,.018,abs(x))
        px+=dx*(eye['width']-1)*w;pz+=((z-1.452)*(eye['height']-1)+(1 if x>0 else -1 if x<0 else 0)*dx*eye['tilt'])*w
    shape=FORMS['face'][value['face']]
    if value['face']!='oval':
        neck=smooth(1.325,1.370,z)*(1-smooth(.065,.115,abs(x))*(1-smooth(1.355,1.385,z)));width=shape['jaw']*bell(z,1.366,.040)+shape['cheek']*bell(z,1.432,.040)+shape['forehead']*bell(z,1.515,.055)+shape['narrow']
        lateral=.35+.65*smooth(.020,.065,abs(x));px+=px*width*lateral*neck
        chin_width=1-smooth(.005,.045,abs(x)) if value['face']=='round' else 1
        pz+=((pz-1.462)*shape['length']+shape['chin']*bell(z,1.352,.037)*chin_width)*neck;py+=(py+.015)*shape['narrow']*.45*neck
    return (px,py,pz)

OUT=os.path.join(ROOT,'art','characters','face-forms-review');os.makedirs(OUT,exist_ok=True)
objects=[];audit={};samples=[]
for ob in bpy.data.objects:
    if ob.type!='MESH':continue
    base=[ob.matrix_world@v.co for v in ob.data.vertices]
    if not any(p.z>=1.31 for p in base):continue
    inv=ob.matrix_world.inverted();ob.shape_key_add(name='Basis');keys={}
    for group in DEFAULT:
        for option in FORMS[group]:
            if option==DEFAULT[group]:continue
            key=ob.shape_key_add(name=group+'_'+option);key.value=0;keys[(group,option)]=key
            max_move=0;changed=0
            for i,p in enumerate(base):
                q=Vector(deform(*p,{**DEFAULT,group:option}));key.data[i].co=inv@q
                distance=(q-p).length;max_move=max(max_move,distance)
                if distance>1e-7:changed+=1
            if ob.name=='Player_Part_01':audit[group+'_'+option]={'changedVertices':changed,'maxDisplacementMm':max_move*1000}
    objects.append((ob,base,keys))
    ob['agent_task']='facial_forms'
for group in DEFAULT:
    for option in FORMS[group]:
        for p in [(0,-.110,1.430),(.02,-.10,1.40),(.045,-.088,1.45),(.07,-.015,1.37),(0,.08,1.50),(.06,-.06,1.51)]:
            value={**DEFAULT,group:option};samples.append({'input':p,'features':value,'output':deform(*p,value)})
with open(os.path.join(OUT,'cage-parity.json'),'w') as file:json.dump(samples,file,separators=(',',':'))
with open(os.path.join(OUT,'authoring-audit.json'),'w') as file:json.dump(audit,file,indent=2)
# All keys start disabled. The approved basis remains exactly recoverable.
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(ROOT,'art','characters','facial-forms-working.blend'),copy=True)

# Repeatable comparison lighting/camera; fixed scale within each category.
scene=bpy.context.scene;scene.render.engine='BLENDER_EEVEE';scene.eevee.taa_render_samples=32
scene.render.resolution_x=320;scene.render.resolution_y=400;scene.render.resolution_percentage=100
scene.world.color=(.18,.18,.18);scene.view_settings.view_transform='AgX'
for name,loc,energy,size in [('FaceKey',(-1,-2,3),180,2),('FaceFill',(2,-1,2),110,2),('FaceRim',(0,2,2.5),120,2)]:
    light=bpy.data.lights.new(name,'AREA');light.energy=energy;light.shape='DISK';light.size=size
    ob=bpy.data.objects.new(name,light);scene.collection.objects.link(ob);ob.location=loc;ob.rotation_euler=(Vector((0,0,1.45))-ob.location).to_track_quat('-Z','Y').to_euler()
camera=bpy.data.cameras.new('FaceComparisonCamera');cam=bpy.data.objects.new('FaceComparisonCamera',camera);scene.collection.objects.link(cam);scene.camera=cam;camera.type='PERSP';camera.lens=90
for name in ['Player_Part_02','Player_Part_03','Player_Part_10','Player_Part_11','Player_Part_16','Player_Part_17','Player_Part_18','Dakar_Cornrows']:
    ob=bpy.data.objects.get(name)
    if ob:ob.hide_render=True
def select(group,option):
    for ob,base,keys in objects:
        for pair,key in keys.items():key.value=1 if pair==(group,option) else 0
    bpy.context.view_layer.update()
for group in DEFAULT:
    for view,direction in [('front',(0,-1,0)),('threequarter',(.65,-1,.04)),('profile',(1,0,0))]:
        # Side views chiefly expose nose projection, chin and head length.
        for option in FORMS[group]:
            select(group,option);target=Vector((0,-.005,1.455));cam.location=target+Vector(direction).normalized()*1.05
            cam.rotation_euler=(target-cam.location).to_track_quat('-Z','Y').to_euler()
            scene.render.filepath=os.path.join(OUT,f'{group}-{option}-{view}.png');bpy.ops.render.render(write_still=True)
        # Stitch five native renders into one comparison, no rescaling/cropping.
        import numpy as np
        canvas=np.zeros((400,1600,4),dtype=np.float32)
        for i,option in enumerate(FORMS[group]):
            image=bpy.data.images.load(os.path.join(OUT,f'{group}-{option}-{view}.png'),check_existing=False)
            values=np.empty(320*400*4,dtype=np.float32);image.pixels.foreach_get(values);canvas[:,i*320:(i+1)*320,:]=values.reshape(400,320,4);bpy.data.images.remove(image)
        image=bpy.data.images.new('FaceComparison',width=1600,height=400,alpha=True);image.pixels.foreach_set(canvas.ravel());image.file_format='PNG';image.filepath_raw=os.path.join(OUT,f'{group}-{view}-sheet.png');image.save();bpy.data.images.remove(image)
combos=[
    ({'nose':'narrow','mouth':'thin','eyes':'small','face':'round'},'braids',False),
    (DEFAULT,'original',False),
    ({'nose':'wide','mouth':'full','eyes':'large','face':'square'},'original',True),
    ({'nose':'defined','mouth':'wide','eyes':'almond','face':'heart'},'braids',True),
    ({'nose':'rounded','mouth':'narrow','eyes':'round','face':'long'},'bald',False),
]
for index,(features,hair,glasses) in enumerate(combos):
    for ob,base,keys in objects:
        for key in keys.values():key.value=0
        previous=ob.data.shape_keys.key_blocks.get('ReviewCombo')
        if previous:ob.shape_key_remove(previous)
        key=ob.shape_key_add(name='ReviewCombo');key.value=1;inv=ob.matrix_world.inverted()
        for i,p in enumerate(base):key.data[i].co=inv@Vector(deform(*p,features))
    bpy.data.objects['Player_Part_03'].hide_render=hair!='original'
    bpy.data.objects['Dakar_Cornrows'].hide_render=hair!='braids'
    for part in [10,11,16,17,18]:bpy.data.objects['Player_Part_%02d'%part].hide_render=not glasses
    bpy.context.view_layer.update()
    for view,direction in [('front',(0,-1,0)),('threequarter',(.65,-1,.04)),('profile',(1,0,0))]:
        target=Vector((0,-.005,1.455));cam.location=target+Vector(direction).normalized()*1.05;cam.rotation_euler=(target-cam.location).to_track_quat('-Z','Y').to_euler()
        scene.render.filepath=os.path.join(OUT,f'combination-{index+1}-{view}.png');bpy.ops.render.render(write_still=True)
with open(os.path.join(OUT,'visual-combinations.json'),'w') as file:json.dump(combos,file,indent=2)
print('RESULT',json.dumps({'version':bpy.app.version_string,'objects':len(objects),'variants':audit,'referenceParitySamples':len(samples),'visualCombinations':len(combos)}))
