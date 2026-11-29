"""Fitted game footwear, original rig unchanged. <8k triangles per pair, <=4 weights.
Run on head-reference-candidate.blend; writes a separate footwear working copy.
"""
import bpy,json,os,math,bmesh
from mathutils import Vector,Color
from mathutils.bvhtree import BVHTree

ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
rig=bpy.data.objects['Armature'];body=bpy.data.objects['Player_Part_01']
original=[bpy.data.objects['Player_Part_%02d'%i] for i in [4,5,6,7]]
variants={'everyday-sneakers':[],'leather-sandals':[]}

def weights_at(ob,index):
    items=sorted(((ob.vertex_groups[g.group].name,g.weight) for g in ob.data.vertices[index].groups),key=lambda x:-x[1])[:4]
    total=sum(w for _,w in items)
    assert total>0
    return {n:w/total for n,w in items}

def foot_weights(p):
    side='Left' if p.x>0 else 'Right'
    t=max(0,min(1,(-p.y-.105)/.055));t=t*t*(3-2*t)
    return {'mixamorig:'+side+'Foot':1-t,'mixamorig:'+side+'ToeBase':t}

def mesh(variant,name,verts,faces,color,weights=None,skin=False,rough=.7):
    me=bpy.data.meshes.new(name);me.from_pydata(verts,[],faces);assert not me.validate();me.update();me.shade_smooth()
    ob=bpy.data.objects.new(name,me);bpy.context.scene.collection.objects.link(ob);ob['agent_task']='modular_shoes'
    mat=bpy.data.materials.new(name+'_Material');shader=mat.node_tree.nodes.get('Principled BSDF')
    c=Color(color).from_srgb_to_scene_linear();shader.inputs['Base Color'].default_value=(*c,1);shader.inputs['Roughness'].default_value=rough;shader.inputs['Specular IOR Level'].default_value=.25
    me.materials.append(mat)
    weights=weights or [foot_weights(Vector(p)) for p in verts]
    for i,influences in enumerate(weights):
        for bone,w in influences.items():
            if w<=0:continue
            group=ob.vertex_groups.get(bone) or ob.vertex_groups.new(name=bone);group.add([i],w,'REPLACE')
    mod=ob.modifiers.new('ExistingPlayerRig','ARMATURE');mod.object=rig
    variants[variant].append((ob,weights,color,skin,rough));return ob

def tube(variant,name,path,radius,color):
    verts=[];faces=[]
    for i,p in enumerate(path):
        tangent=(path[min(i+1,len(path)-1)]-path[max(i-1,0)]).normalized()
        side=tangent.cross(Vector((0,0,1)))
        if side.length<.01:side=tangent.cross(Vector((0,1,0)))
        side.normalize();up=tangent.cross(side).normalized()
        for j in range(6):verts.append(p+radius*(math.cos(j*math.tau/6)*side+math.sin(j*math.tau/6)*up))
    for i in range(len(path)-1):
        for j in range(6):a=i*6+j;b=i*6+(j+1)%6;faces.append((a,b,b+6,a+6))
    faces.extend([tuple(reversed(range(6))),tuple(range(len(verts)-6,len(verts)))])
    return mesh(variant,name,verts,faces,color)

# Everyday sneakers: retain the original fitted silhouette and weights, but
# create independent cream canvas, green heel panels, rubber soles and laces.
for source in original:
    points=[source.matrix_world@v.co for v in source.data.vertices]
    weights=[weights_at(source,i) for i in range(len(points))]
    sole=source.name.endswith(('04','05'))
    for accent in ([False] if sole else [False,True]):
        faces=[tuple(f.vertices) for f in source.data.polygons if sole or (sum(points[i].y for i in f.vertices)/len(f.vertices)>-.018)==accent]
        mesh('everyday-sneakers','Shoe_Sneaker_'+source.name+('_Green' if accent else '_Cream'),points,faces,(.16,.30,.25) if accent else ((.78,.76,.68) if sole else (.89,.85,.72)),weights)
    if not sole:
        tree=BVHTree.FromPolygons(points,[tuple(f.vertices) for f in source.data.polygons])
        side=1 if points[0].x>0 else -1;cx=side*.105
        # Surface-projected laces avoid floating above the original shoe upper.
        for row,y in enumerate([-.070,-.090,-.110,-.130]):
            path=[]
            for j in range(9):
                x=cx-.020+j*.005;py=y+(j/8-.5)*(.009 if row%2 else -.009)
                hit=tree.ray_cast(Vector((x,py,.20)),Vector((0,0,-1)))[0]
                assert hit is not None,(source.name,x,py)
                path.append(hit+Vector((0,0,.0015)))
            tube('everyday-sneakers','Shoe_Lace_%s_%s'%(side,row),path,.0015,(.96,.94,.85))

def ellipsoid(variant,name,center,radii,color,skin=False):
    verts=[];faces=[];rings=8;segments=16
    for i in range(rings+1):
        phi=math.pi*i/rings
        for j in range(segments):
            theta=math.tau*j/segments
            verts.append(Vector(center)+Vector((radii[0]*math.sin(phi)*math.cos(theta),radii[1]*math.sin(phi)*math.sin(theta),radii[2]*math.cos(phi))))
    # Unique poles prevent zero-area triangles in exported game meshes.
    verts=[Vector(center)+Vector((0,0,radii[2]))]+verts[segments:-segments]+[Vector(center)-Vector((0,0,radii[2]))]
    for j in range(segments):faces.append((0,1+j,1+(j+1)%segments))
    for i in range(rings-2):
        for j in range(segments):a=1+i*segments+j;b=1+i*segments+(j+1)%segments;faces.append((a,a+segments,b+segments,b))
    last=1+(rings-2)*segments
    for j in range(segments):faces.append((last+j,len(verts)-1,last+(j+1)%segments))
    return mesh(variant,name,verts,faces,color,skin=skin)

for side in [-1,1]:
    cx=side*.105
    # Anatomical foot volume meets the existing ankle stump. Skin is controlled
    # by the same game skin-tone uniform, not a permanently painted brown.
    ellipsoid('leather-sandals','Shoe_Foot_%s'%side,(cx,-.066,.052),(.037,.116,.033),(.50,.27,.12),skin=True)
    ellipsoid('leather-sandals','Shoe_Heel_%s'%side,(cx,.009,.063),(.029,.035,.030),(.50,.27,.12),skin=True)
    for i in range(5):
        # Big toe on the medial edge, smaller toes toward the outside.
        x=cx+side*(-.024+i*.012);y=-.169+i*.003
        ellipsoid('leather-sandals','Shoe_Toe_%s_%s'%(side,i),(x,y,.044),(.009-i*.0006,.021-i*.0018,.013-i*.001),(.50,.27,.12),skin=True)
    # Rounded, thin leather footbed. Footwear bottom matches the original ground.
    verts=[];faces=[];segments=40
    for z in [0,.014,.022]:
        for j in range(segments):
            t=j*math.tau/segments;y=-.071+.132*math.sin(t)
            width=.045 if y<-.07 else .039
            verts.append(Vector((cx+width*math.cos(t),y,z)))
    for r in range(2):
        for j in range(segments):a=r*segments+j;b=r*segments+(j+1)%segments;faces.append((a,b,b+segments,a+segments))
    faces.extend([tuple(reversed(range(segments))),tuple(range(2*segments,3*segments))])
    mesh('leather-sandals','Shoe_SandalSole_%s'%side,verts,faces,(.23,.13,.07),rough=.88)
    # Broad arched leather bands, double-sided thin ribbons in the game.
    for row,y in enumerate([-.122,-.045]):
        verts=[];faces=[]
        for j in range(17):
            t=math.pi*j/16;x=cx+.040*math.cos(t);z=.028+(.067 if row else .065)*math.sin(t)
            for dy in [-.013,.013]:verts.append(Vector((x,y+dy,z)))
        for j in range(16):faces.append((j*2,j*2+1,j*2+3,j*2+2))
        strap=mesh('leather-sandals','Shoe_SandalStrap_%s_%s'%(side,row),verts,faces,(.46,.25,.11),rough=.76)
        # Raised edge stitching stays attached to the same foot/toe blend.
        for edge in [-.011,.011]:
            path=[Vector((cx+.040*math.cos(math.pi*j/16),y+edge,.029+(.067 if row else .065)*math.sin(math.pi*j/16))) for j in range(17)]
            tube('leather-sandals','Shoe_SandalSeam_%s_%s_%s'%(side,row,edge),path,.0007,(.72,.52,.28))

def export(ob,weights,color,skin,rough):
    me=ob.data;me.calc_loop_triangles();p={'position':[],'normal':[],'weights':[],'color':list(color),'skin':skin,'roughness':rough,'name':ob.name}
    for tri in me.loop_triangles:
        assert tri.area>1e-12,(ob.name,tri.index)
        for i in tri.vertices:
            v=me.vertices[i];co=v.co;n=v.normal
            p['position'].extend((co.x*100,co.z*100,-co.y*100));p['normal'].extend((n.x,n.z,-n.y));p['weights'].append(weights[i])
    return p
payload={'variants':{variant:{'id':variant,'coveredPolygons':[],'expectedCoveredTriangles':0,'panels':[export(*part) for part in parts]} for variant,parts in variants.items()}}
for variant,data in payload['variants'].items():
    # Batch identical materials: four skinned draws per pair instead of one
    # draw per toe, strap or lace on mobile.
    grouped={}
    for panel in data['panels']:
        key=(tuple(panel['color']),panel['skin'],panel['roughness'])
        if key not in grouped:grouped[key]={**panel,'name':'Shoe_'+variant+'_'+str(len(grouped)),'position':[],'normal':[],'weights':[]}
        for field in ['position','normal','weights']:grouped[key][field].extend(panel[field])
    data['panels']=list(grouped.values())
payload['expectedCoveredTriangles']=sum(len(ob.data.loop_triangles) for ob in original)
if not payload['expectedCoveredTriangles']:
    for ob in original:ob.data.calc_loop_triangles()
    payload['expectedCoveredTriangles']=sum(len(ob.data.loop_triangles) for ob in original)
for variant,data in payload['variants'].items():
    tris=sum(len(p['position'])//9 for p in data['panels']);assert tris<8000,(variant,tris)
out=os.path.join(ROOT,'public','avatars','customization','shoes.json')
with open(out,'w') as file:json.dump(payload,file,separators=(',',':'))
for ob in original:ob.hide_render=True;ob.hide_set(True)
for name in ['Player_Part_02','Player_Part_03','Player_Part_10','Player_Part_11','Player_Part_16','Player_Part_17','Player_Part_18']:
    ob=bpy.data.objects.get(name)
    if ob:ob.hide_render=True;ob.hide_set(True)
for part in variants['leather-sandals']:part[0].hide_render=True;part[0].hide_set(True)
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(ROOT,'art','characters','modular-shoes-working.blend'),copy=True)
print('RESULT',json.dumps({v:sum(len(p['position'])//9 for p in d['panels']) for v,d in payload['variants'].items()}))
