"""NPC-only flared market dress and fitted cloth headwrap, original artwork.
Reuses the player's skeleton; never edits its FBX or approved character assets.
Mobile budget: 14k triangles, <=4 normalized influences, 512px fabric map.
"""
import bpy, json, math, os
import numpy as np
from mathutils import Vector, Color
from mathutils.kdtree import KDTree
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT=os.path.join(ROOT,'art','characters','fatou-review')
PANELS=[]

def main():
    assert bpy.app.version >= (5,2,0)
    os.makedirs(OUT,exist_ok=True)
    bpy.ops.wm.open_mainfile(filepath=os.path.join(ROOT,'art','characters','facial-forms-working.blend'))
    body=bpy.data.objects['Player_Part_01'];arm=bpy.data.objects['Armature']
    world=[body.matrix_world@v.co for v in body.data.vertices]
    kd=KDTree(len(world))
    for i,p in enumerate(world):kd.insert(p,i)
    kd.balance()
    def weights(p):
        _,i,_=kd.find(p)
        entries=sorted([(body.vertex_groups[g.group].name,g.weight) for g in body.data.vertices[i].groups],key=lambda v:-v[1])[:4]
        total=sum(v for _,v in entries)
        assert total>0
        return {k:v/total for k,v in entries}
    def make(name,verts,faces,wi,uv=None,color=(.05,.32,.29),pattern=False,normals=None):
        mesh=bpy.data.meshes.new(name+'Mesh');mesh.from_pydata(verts,[],faces)
        assert not mesh.validate();mesh.update();mesh.shade_smooth();mesh.calc_loop_triangles()
        if normals:mesh.normals_split_custom_set_from_vertices(normals)
        ob=bpy.data.objects.new(name,mesh);bpy.context.scene.collection.objects.link(ob);ob['agent_task']='fatou_outfit'
        mat=bpy.data.materials.new(name+'Fabric');shader=mat.node_tree.nodes.get('Principled BSDF')
        c=Color(color).from_srgb_to_scene_linear();shader.inputs['Base Color'].default_value=(*c,1);shader.inputs['Roughness'].default_value=.9
        mesh.materials.append(mat)
        if uv:
            layer=mesh.uv_layers.new(name='FabricUV')
            for loop in mesh.loops:layer.data[loop.index].uv=uv[loop.vertex_index]
        if pattern:
            tex=mat.node_tree.nodes.new('ShaderNodeTexImage');tex.image=fabric
            mat.node_tree.links.new(tex.outputs['Color'],shader.inputs['Base Color'])
        for i,influences in enumerate(wi):
            assert 1<=len(influences)<=4 and abs(sum(influences.values())-1)<1e-5
            for bone,w in influences.items():
                group=ob.vertex_groups.get(bone) or ob.vertex_groups.new(name=bone);group.add([i],w,'REPLACE')
        mod=ob.modifiers.new('ExistingPlayerRig','ARMATURE');mod.object=arm
        panel={'name':name,'position':[],'normal':[],'weights':[],'color':color,'pattern':pattern}
        for tri in mesh.loop_triangles:
            for corner,i in enumerate(tri.vertices):
                p=mesh.vertices[i].co;n=Vector(normals[i]) if normals else mesh.vertices[i].normal
                panel['position'].extend([p.x*100,p.z*100,-p.y*100]);panel['normal'].extend([n.x,n.z,-n.y]);panel['weights'].append(wi[i])
                if uv:panel.setdefault('uv',[]).extend(uv[i])
        PANELS.append(panel)
        return ob
    # An original geometric cloth print, UV-bound so it cannot swim in motion.
    size=512;y,x=np.mgrid[0:size,0:size]/size
    u=x*10;v=y*7;dx=np.abs((u+.5*(np.floor(v)%2))%1-.5);dy=np.abs(v%1-.5)
    diamond=dx+dy
    pixels=np.zeros((size,size,4),np.float32);pixels[:,:,:3]=(.035,.25,.23);pixels[:,:,3]=1
    pixels[(diamond>.28)&(diamond<.37),:3]=(.88,.69,.38)
    pixels[diamond<.13,:3]=(.77,.34,.16)
    pixels[(dx<.018)&(dy>.32),:3]=(.95,.84,.61)
    fabric=bpy.data.images.new('FatouOriginalFabric',width=size,height=size,alpha=True)
    fabric.pixels.foreach_set(pixels.ravel());fabric.filepath_raw=os.path.join(ROOT,'public','avatars','customization','fatou-fabric.png');fabric.file_format='PNG';fabric.save();fabric.pack()
    # Source-fitted bodice with its exact source weights, joined visually by a
    # fitted sash to a completely new A-line skirt (not a trouser recolour).
    top=json.load(open(os.path.join(ROOT,'public','avatars','customization','indigo-top.json')))
    for i,panel in enumerate(top['panels']):
        points=[Vector((panel['position'][k]*.01,-panel['position'][k+2]*.01,panel['position'][k+1]*.01)) for k in range(0,len(panel['position']),3)]
        ns=[(panel['normal'][k],-panel['normal'][k+2],panel['normal'][k+1]) for k in range(0,len(panel['normal']),3)]
        make('Fatou_Bodice' if i==0 else 'Fatou_NecklineTrim',points,[tuple(range(k,k+3)) for k in range(0,len(points),3)],panel['weights'],color=(.055,.32,.29) if i==0 else (.82,.59,.27),normals=ns)
    # Radius follows waist -> hip -> flared hem. Low-amplitude pleats supply a
    # cloth silhouette; the station host does not require cloth simulation.
    verts=[];faces=[];wi=[];uv=[];rings=30;sides=64
    for ring in range(rings+1):
        t=ring/rings;z=1.072-.86*t
        rx=.113+.116*min(1,t/.30)+.062*t
        ry=.073+.065*min(1,t/.30)+.036*t
        for j in range(sides+1):
            a=math.tau*j/sides;fold=.006*math.sin(a*12+.18)*math.sin(t*math.pi/2)
            p=Vector(((rx+fold)*math.sin(a),-.006-(ry+fold)*math.cos(a),z))
            verts.append(p);uv.append((j/sides,1-t))
            wi.append(weights(p) if ring<3 else {'mixamorig:Hips':1})
    for r in range(rings):
        for j in range(sides):
            a=r*(sides+1)+j;faces.append((a,a+1,a+sides+2,a+sides+1))
    make('Fatou_FlaredDress',verts,faces,wi,uv,pattern=True)
    # Broad ochre sash and hem use the exact corresponding skirt vertices/weights.
    for name,start,end in [('Fatou_WaistSash',0,2),('Fatou_DressHem',29,30)]:
        ids=[r*(sides+1)+j for r in range(start,end+1) for j in range(sides+1)]
        pts=[verts[i]+Vector((verts[i].x*.004,verts[i].y*.004,0)) for i in ids]
        ff=[]
        for r in range(end-start):
            for j in range(sides):
                a=r*(sides+1)+j;ff.append((a,a+1,a+sides+2,a+sides+1))
        make(name,pts,ff,[wi[i] for i in ids],color=(.84,.60,.28))
    # Short sleeves follow the actual upper-arm surface and source weights.
    for side in [-1,1]:
        selected=[]
        for poly in body.data.polygons:
            center=sum((world[i] for i in poly.vertices),Vector())/len(poly.vertices)
            if 1.17<center.z<1.35 and .065<side*center.x<.32:selected.append(poly)
        ids=sorted({i for poly in selected for i in poly.vertices});lookup={v:i for i,v in enumerate(ids)}
        nm=body.matrix_world.to_3x3().inverted().transposed()
        ns=[(nm@body.data.vertices[i].normal).normalized() for i in ids]
        pts=[world[i]+ns[j]*.007 for j,i in enumerate(ids)]
        influence=[]
        for i in ids:
            entries=sorted([(body.vertex_groups[g.group].name,g.weight) for g in body.data.vertices[i].groups],key=lambda v:-v[1])[:4]
            total=sum(w for _,w in entries);influence.append({k:w/total for k,w in entries})
        make('Fatou_Sleeve_'+str(side),pts,[tuple(lookup[i] for i in poly.vertices) for poly in selected],influence,color=(.055,.32,.29),normals=ns)
    # Cloth wrap fitted around the skull with an asymmetric, folded knot.
    pts=[];ff=[];uv=[];columns=64;rows=24
    for r in range(rows+1):
        t=.001+(r/rows)*.999
        for j in range(columns+1):
            phi=math.tau*j/columns
            edge=1.38+.48*(1-math.cos(phi))/2
            angle=t*edge
            ripple=.0018*math.sin(t*48+phi*2)*math.sin(angle)
            pts.append(Vector(((.101+ripple)*math.sin(phi)*math.sin(angle),.012-(.115+ripple)*math.cos(phi)*math.sin(angle),1.466+(.136+ripple)*math.cos(angle))))
            uv.append((j/columns,t*.5))
    for r in range(rows):
        for j in range(columns):
            a=r*(columns+1)+j;ff.append((a,a+1,a+columns+2,a+columns+1))
    make('Fatou_Headwrap',pts,ff,[{'mixamorig:Head':1} for _ in pts],uv,pattern=True)
    # An overlapping diagonal cloth band makes the wrap read as folded fabric,
    # rather than a smooth cap. It sits 2-3mm above the fitted shell.
    pts=[];ff=[]
    for r in range(4):
        for j in range(65):
            phi=math.tau*j/64;a=1.26+.35*(1-math.cos(phi))/2+.10*math.sin(phi)+(r/3-.5)*.20
            pts.append(Vector((.104*math.sin(phi)*math.sin(a),.012-.118*math.cos(phi)*math.sin(a),1.466+.139*math.cos(a))))
    for r in range(3):
        for j in range(64):
            a=r*65+j;ff.append((a,a+1,a+66,a+65))
    make('Fatou_WrapFold',pts,ff,[{'mixamorig:Head':1} for _ in pts],color=(.84,.60,.28))
    pts=[];ff=[];uv=[]
    for r in range(19):
        a=math.pi*r/18
        for j in range(33):
            p=math.tau*j/32;ridge=1+.075*math.sin(p*5+a*3)
            pts.append(Vector((-.06+.050*math.sin(a)*math.cos(p)*ridge,-.015+.035*math.sin(a)*math.sin(p)*ridge,1.61+.036*math.cos(a))))
            uv.append((j/32,r/18))
    for r in range(18):
        for j in range(32):
            a=r*33+j;ff.append((a,a+1,a+34,a+33))
    make('Fatou_WrapKnot',pts,ff,[{'mixamorig:Head':1} for _ in pts],uv,pattern=True)
    count=sum(len(p['position'])//9 for p in PANELS)
    assert count<14000
    with open(os.path.join(ROOT,'public','avatars','customization','fatou-outfit.json'),'w') as f:
        json.dump({'id':'fatou-market-dress','panels':PANELS,'triangles':count},f,separators=(',',':'))
    # A review copy only: conceal the covered source clothing via material alpha.
    for ob in list(bpy.data.objects):
        if ob.type=='MESH' and ob.data.shape_keys:
            for key in ob.data.shape_keys.key_blocks:key.value=0
        if ob.name.startswith('Player_Part_') and ob!=body:ob.hide_render=True
        if ob.name.startswith('Dakar_Cornrows'):ob.hide_render=True
        if ob.type in ['CAMERA','LIGHT']:ob.hide_render=True
    # Authoring body is cropped only in this new review copy, never in source.
    import bmesh
    body.shape_key_clear();body.data=body.data.copy();bm=bmesh.new();bm.from_mesh(body.data)
    cut=[f for f in bm.faces if (body.matrix_world@f.calc_center_median()).z<1.32 and abs((body.matrix_world@f.calc_center_median()).x)<.25]
    bmesh.ops.delete(bm,geom=cut,context='FACES');bm.to_mesh(body.data);bm.free()
    scene=bpy.context.scene;scene.render.engine='BLENDER_EEVEE';scene.eevee.taa_render_samples=24
    scene.render.resolution_x=480;scene.render.resolution_y=700;scene.render.resolution_percentage=100;scene.world.color=(.18,.18,.18)
    for name,loc,energy in [('FatouKey',(-2,-3,4),240),('FatouFill',(2,-1,3),160),('FatouRim',(0,3,3),200)]:
        light=bpy.data.lights.new(name,'AREA');light.energy=energy;light.shape='DISK';light.size=2
        ob=bpy.data.objects.new(name,light);scene.collection.objects.link(ob);ob.location=loc;ob.rotation_euler=(Vector((0,0,.9))-ob.location).to_track_quat('-Z','Y').to_euler()
    camdata=bpy.data.cameras.new('FatouReviewCamera');camdata.lens=70
    cam=bpy.data.objects.new('FatouReviewCamera',camdata);scene.collection.objects.link(cam);scene.camera=cam
    # Rest/arm-down checks use the existing deform hierarchy, no new skeleton.
    for name in ['mixamorig:LeftArm','mixamorig:RightArm']:
        bone=arm.pose.bones.get(name)
        if bone:bone.rotation_mode='XYZ';bone.rotation_euler.y=1.12 if 'Left' in name else -1.12
    for view,direction in [('front',(0,-1,.12)),('threequarter',(.6,-1,.12)),('back',(0,1,.12))]:
        target=Vector((0,0,.88));cam.location=target+Vector(direction).normalized()*3.4
        cam.rotation_euler=(target-cam.location).to_track_quat('-Z','Y').to_euler();scene.render.filepath=os.path.join(OUT,view+'.png');bpy.ops.render.render(write_still=True)
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(ROOT,'art','characters','fatou-outfit-working.blend'),copy=True)
    print('RESULT',json.dumps({'triangles':count,'panels':len(PANELS),'maxInfluences':max(len(w) for p in PANELS for w in p['weights']),'version':bpy.app.version_string}))

if __name__=='__main__':main()
