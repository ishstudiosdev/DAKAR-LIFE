"""Reusable female NPC workwear, isolated from approved player/Marième/Fatou.
Mobile budget: <8k tris per extra layer; source weights <=4 influences.
"""
import bpy,json,os,math,copy
from mathutils import Vector
from mathutils.kdtree import KDTree
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT=os.path.join(ROOT,'art','characters','npc-wardrobe-review')

def main():
    os.makedirs(OUT,exist_ok=True)
    bpy.ops.wm.open_mainfile(filepath=os.path.join(ROOT,'art','characters','facial-forms-working.blend'))
    body=bpy.data.objects['Player_Part_01'];world=[body.matrix_world@v.co for v in body.data.vertices]
    kd=KDTree(len(world))
    for i,p in enumerate(world):kd.insert(p,i)
    kd.balance()
    def weights(p):
        _,i,_=kd.find(p)
        values=sorted([(body.vertex_groups[g.group].name,g.weight) for g in body.data.vertices[i].groups],key=lambda v:-v[1])[:4]
        total=sum(w for _,w in values);assert total>0
        return {name:w/total for name,w in values}
    def apron_weights(p):
        # A continuous front panel must not inherit the trouser's hard left/right
        # seam or knee weights. Blend both thighs smoothly under a pelvic anchor.
        drop=max(0,min(1,(1.065-p.z)/.48))
        leg=.90*drop*drop*(3-2*drop)
        side=max(0,min(1,(p.x+.08)/.16));side=side*side*(3-2*side)
        return {'mixamorig:Hips':1-leg,'mixamorig:LeftUpLeg':leg*side,'mixamorig:RightUpLeg':leg*(1-side)}
    def panel(name,points,faces,wi,slot):
        mesh=bpy.data.meshes.new(name);mesh.from_pydata(points,[],faces);assert not mesh.validate();mesh.update();mesh.shade_smooth();mesh.calc_loop_triangles()
        data={'name':name,'position':[],'normal':[],'weights':[],'slot':slot}
        for tri in mesh.loop_triangles:
            for i in tri.vertices:
                p=mesh.vertices[i].co;n=mesh.vertices[i].normal
                data['position'] += [p.x*100,p.z*100,-p.y*100];data['normal'] += [n.x,n.z,-n.y];data['weights'].append(wi[i])
        return data
    fatou=json.load(open(os.path.join(ROOT,'public','avatars','customization','fatou-outfit.json')))
    top=json.load(open(os.path.join(ROOT,'public','avatars','customization','indigo-top.json')))
    parts={p['name']:p for p in fatou['panels']}
    def clone(p,name,slot,keep=lambda c:True,offset=0,regions=None):
        out={'name':name,'position':[],'normal':[],'weights':[],'slot':slot}
        for k in range(0,len(p['position']),9):
            center=[sum(p['position'][k+a+3*j] for j in range(3))/3 for a in range(3)]
            if not keep(center):continue
            triangle=[]
            for j in range(3):
                index=k//3+j;co=Vector(p['position'][k+j*3:k+j*3+3]);n=Vector(p['normal'][k+j*3:k+j*3+3])
                triangle.append((co,n,p['weights'][index]))
            for cuts in regions or [[]]:
                polygon=triangle[:]
                for distance in cuts:
                    result=[]
                    for i,b in enumerate(polygon):
                        a=polygon[i-1];da=distance(a[0]);db=distance(b[0])
                        if (da>=0)!=(db>=0):
                            t=da/(da-db);w={bone:a[2].get(bone,0)*(1-t)+b[2].get(bone,0)*t for bone in a[2].keys()|b[2].keys()}
                            values=sorted(w.items(),key=lambda v:-v[1])[:4];total=sum(v for _,v in values)
                            result.append((a[0].lerp(b[0],t),a[1].lerp(b[1],t).normalized(),{bone:v/total for bone,v in values}))
                        if db>=0:result.append(b)
                    polygon=result
                    if not polygon:break
                for i in range(1,len(polygon)-1):
                    for co,n,w in [polygon[0],polygon[i],polygon[i+1]]:
                        out['position'] += list(co+n*offset);out['normal'] += list(n);out['weights'].append(w)
        return out
    # A wrap-front apron follows the hips, rather than a rigid floating board.
    points=[];wi=[];faces=[];N=24;R=16
    for r in range(R+1):
        t=r/R;z=1.065-.48*t
        for j in range(N+1):
            a=(j/N-.5)*2.35;u=min(1,t/.42);ease=u*u*(3-2*u)
            fold=.003*math.sin(a*10)*math.sin(t*math.pi/2)
            rx=.118+.11*ease+fold;ry=.083+.070*ease+fold
            hem=.025*(abs(a)/1.175)**8*t**8
            p=Vector((rx*math.sin(a),-.004-ry*math.cos(a),z+hem))
            points.append(p);wi.append(apron_weights(p))
    for r in range(R):
        for j in range(N):
            a=r*(N+1)+j;faces.append((a,a+1,a+N+2,a+N+1))
    apron=panel('NPC_DrapedApron',points,faces,wi,'cloth')
    bib=clone(top['panels'][0],'NPC_ApronBib','cloth',offset=.45,regions=[[lambda p:p.z-3,lambda p:p.x+7.8,lambda p:7.8-p.x,lambda p:p.y-108,lambda p:126-p.y]])
    sash=clone(parts['Fatou_WaistSash'],'NPC_ApronTie','trim')
    # A raised pocket has its own depth, inherits garment weights and stays clear
    # of the body in idle. It is not a world-space decorative plane.
    pts=[];ww=[];ff=[]
    for r in range(6):
        z=.91-r/5*.13
        for j in range(9):
            x=-.068+j/8*.136;y=-.160-.007*math.sin(j/8*math.pi)*math.sin(r/5*math.pi)
            p=Vector((x,y,z));pts.append(p);ww.append(apron_weights(p))
    for r in range(5):
        for j in range(8):
            a=r*9+j;ff.append((a,a+1,a+10,a+9))
    pocket=panel('NPC_ApronPocket',pts,ff,ww,'trim')
    sleeves=[clone(parts['Fatou_Sleeve_'+str(side)],'NPC_Sleeve_'+str(side),'base') for side in [-1,1]]
    opening=[[lambda p:2-p.z],[lambda p:p.z-2,lambda p:-3.4-p.x],[lambda p:p.z-2,lambda p:p.x-3.4]]
    vest=clone(top['panels'][0],'NPC_OpenVest','cloth',offset=.6,regions=opening)
    lower=clone(parts['Fatou_FlaredDress'],'NPC_VestHem','cloth',offset=.5,regions=[[lambda p:p.y-86,*cuts] for cuts in opening])
    tunic=clone(parts['Fatou_FlaredDress'],'NPC_TunicSkirt','cloth',offset=.2,regions=[[lambda p:p.y-76]])
    collar=clone(top['panels'][1],'NPC_CollarTrim','trim',offset=.5)
    variants={
        'service':[apron,bib,sash,*sleeves],
        'garden':[apron,bib,sash,pocket,*sleeves],
        'tailor':[vest,lower,collar],
        'office':[vest,lower,collar,*sleeves],
        'arts':[tunic,collar],
        'sport':sleeves,
        'workshop':[apron,bib,sash,pocket,*sleeves],
    }
    for name,panels in variants.items():
        assert sum(len(p['position'])//9 for p in panels)<8000
        for p in panels:
            assert len(p['position'])==len(p['normal'])==len(p['weights'])*3
            for w in p['weights']:assert len(w)<=4 and abs(sum(w.values())-1)<1e-5
    with open(os.path.join(ROOT,'public','avatars','customization','npc-wardrobe.json'),'w') as f:json.dump({'variants':variants},f,separators=(',',':'))
    # Render mesh-only silhouette sheets; full head/body/pose checks happen in
    # the game's actual rigged preview, not against a differently exported rig.
    for ob in list(bpy.data.objects):ob.hide_render=True
    scene=bpy.context.scene;scene.render.engine='BLENDER_EEVEE';scene.eevee.taa_render_samples=16
    scene.render.resolution_x=480;scene.render.resolution_y=480;scene.render.resolution_percentage=100;scene.world.color=(.2,.2,.2)
    for name,loc,energy in [('WardrobeKey',(-2,-3,4),300),('WardrobeFill',(3,-2,3),200)]:
        data=bpy.data.lights.new(name,'AREA');data.energy=energy;data.size=2
        ob=bpy.data.objects.new(name,data);scene.collection.objects.link(ob);ob.location=loc;ob.rotation_euler=(Vector((0,0,1))-ob.location).to_track_quat('-Z','Y').to_euler()
    data=bpy.data.cameras.new('WardrobeReviewCamera');data.type='ORTHO';data.ortho_scale=1.2
    cam=bpy.data.objects.new('WardrobeReviewCamera',data);scene.collection.objects.link(cam);scene.camera=cam
    cam.location=(1,-3,1.4);cam.rotation_euler=(Vector((0,0,1))-cam.location).to_track_quat('-Z','Y').to_euler()
    for role in ['service','garden','tailor','office','arts']:
        objs=[]
        for p in variants[role]:
            pts=[(p['position'][k]*.01,-p['position'][k+2]*.01,p['position'][k+1]*.01) for k in range(0,len(p['position']),3)]
            mesh=bpy.data.meshes.new(role+'_'+p['name']);mesh.from_pydata(pts,[],[tuple(range(k,k+3)) for k in range(0,len(pts),3)]);mesh.shade_smooth()
            mesh.normals_split_custom_set_from_vertices([(p['normal'][k],-p['normal'][k+2],p['normal'][k+1]) for k in range(0,len(p['normal']),3)])
            ob=bpy.data.objects.new(role+'_'+p['name'],mesh);scene.collection.objects.link(ob);objs.append(ob)
            mat=bpy.data.materials.new(ob.name);mat.diffuse_color=(.12,.35,.32,1);mat.node_tree.nodes.get('Principled BSDF').inputs['Base Color'].default_value=(.12,.35,.32,1);mesh.materials.append(mat)
        scene.render.filepath=os.path.join(OUT,role+'.png');bpy.ops.render.render(write_still=True)
        for ob in objs:ob.hide_render=True
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(ROOT,'art','characters','npc-wardrobe-working.blend'),copy=True)
    print('RESULT',json.dumps({name:sum(len(p['position'])//9 for p in panels) for name,panels in variants.items()}))

if __name__=='__main__':main()
