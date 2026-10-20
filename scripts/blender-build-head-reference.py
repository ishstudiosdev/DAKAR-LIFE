"""Separate head/ear candidate. Keeps the imported body and rig recoverable."""
import bpy, math, os, json
from mathutils import Vector

ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
scene=bpy.context.scene
for name in ['Dakar_Cornrows','Player_Part_03','Player_Part_02','Player_Part_10','Player_Part_11','Player_Part_16','Player_Part_17','Player_Part_18']:
    ob=bpy.data.objects.get(name)
    if ob: ob.hide_render=True; ob.hide_set(True)
head=bpy.data.objects['Armature'].matrix_world@bpy.data.objects['Armature'].data.bones['mixamorig:Head'].head_local
# Replace the old hair-support patch with a rounded skull surface. Interpolate
# angularly from the original border, preserving the seam's exact positions.
cap=bpy.data.objects['Dakar_CornrowsScalp']
capmesh=cap.data
ring_count=16
border_count=(len(capmesh.vertices)-1)//ring_count
origin=Vector((0,-.015,1.475)); radii=Vector((.089,.100,.103))
border=[capmesh.vertices[i].co.copy() for i in range(border_count)]
for ring in range(ring_count):
    t=ring/ring_count
    for i,p in enumerate(border):
        d=Vector(tuple((p[k]-origin[k])/radii[k] for k in range(3)))
        length=d.length
        direction=d.normalized().slerp(Vector((0,1,0)),t)
        # Settle onto a smooth cranium early instead of carrying the irregular
        # imported accessory opening all the way across the back of the skull.
        blend=min(1,t/.35);blend=blend*blend*(3-2*blend)
        radius=length*(1-blend)+blend
        capmesh.vertices[ring*border_count+i].co=origin+Vector(tuple(direction[k]*radii[k]*radius for k in range(3)))
capmesh.vertices[-1].co=origin+Vector((0,radii.y,0))
capmesh.update()
from mathutils.kdtree import KDTree
source_body=bpy.data.objects['Player_Part_01']
kd=KDTree(len(source_body.data.vertices))
for v in source_body.data.vertices:kd.insert(source_body.matrix_world@v.co,v.index)
kd.balance()
normal_matrix=source_body.matrix_world.to_3x3().inverted().transposed()
skull_normals=[]
for i,v in enumerate(capmesh.vertices):
    ring=i//border_count;n=v.normal.copy()
    if ring<4:
        _,idx,_=kd.find(border[i%border_count])
        source=(normal_matrix@source_body.data.vertices[idx].normal).normalized()
        n=n.lerp(source,1-ring/4).normalized()
    skull_normals.append(n)
capmesh.normals_split_custom_set_from_vertices(skull_normals)
def bind_head(ob):
    group=ob.vertex_groups.get('mixamorig:Head') or ob.vertex_groups.new(name='mixamorig:Head')
    group.add(list(range(len(ob.data.vertices))),1,'REPLACE')
    modifier=ob.modifiers.get('HeadReferenceRig') or ob.modifiers.new('HeadReferenceRig','ARMATURE')
    modifier.object=bpy.data.objects['Armature']
bind_head(cap)
# The source border blends head and neck influences. Reuse those exact weights
# at the join, fading to rigid head over four rings, so animated poses stay closed.
cap.vertex_groups.clear()
skull_weights=[]
for i,v in enumerate(capmesh.vertices):
    ring=i//border_count
    blend=max(0,1-ring/4)
    weights={'mixamorig:Head':1-blend}
    if blend:
        _,idx,_=kd.find(border[i%border_count])
        source=source_body.data.vertices[idx]
        total=sum(g.weight for g in source.groups)
        for g in source.groups:
            name=source_body.vertex_groups[g.group].name
            weights[name]=weights.get(name,0)+blend*g.weight/total
    weights={name:value for name,value in weights.items() if value>1e-6}
    skull_weights.append(weights)
    for name,value in weights.items():
        group=cap.vertex_groups.get(name) or cap.vertex_groups.new(name=name)
        group.add([i],value,'REPLACE')
mat=bpy.data.materials.get('HeadReferenceSkin') or bpy.data.materials.new('HeadReferenceSkin')
bsdf=mat.node_tree.nodes.get('Principled BSDF')
bsdf.inputs['Base Color'].default_value=(.13,.052,.025,1)
bsdf.inputs['Roughness'].default_value=.8
bsdf.inputs['Specular IOR Level'].default_value=.15
# Use a single skin foundation across the repaired skull and ears. Retain the
# original lip paint and facial geometry while removing baked accessory shading.
body=bpy.data.objects['Player_Part_01']
headmat=body.data.materials[0].copy();headmat.name='HeadReference_CleanFace'
nt=headmat.node_tree; shader=next(n for n in nt.nodes if n.type=='BSDF_PRINCIPLED')
original=shader.inputs['Base Color'].links[0].from_socket if shader.inputs['Base Color'].is_linked else None
mask=body.data.attributes.get('HeadCleanup') or body.data.attributes.new('HeadCleanup','FLOAT','POINT')
for v in body.data.vertices:
    p=body.matrix_world@v.co
    amount=max(0,min(1,(p.z-1.30)/.10))
    if p.z<1.35 and (abs(p.x)>.032 or p.y<-.03):amount=0
    # Keep the painted lip contour; eyes and eyebrows are separate source meshes.
    lip=((p.x/.038)**2+((p.z-1.400)/.014)**2)
    if p.y<-.065 and lip<1.8: amount*=max(0,min(1,(lip-.65)/1.15))
    mask.data[v.index].value=amount
attribute=nt.nodes.new('ShaderNodeAttribute');attribute.attribute_name='HeadCleanup'
mix=nt.nodes.new('ShaderNodeMixRGB');mix.blend_type='MIX'
if original:nt.links.new(original,mix.inputs[1])
mix.inputs[2].default_value=(.13,.052,.025,1)
nt.links.new(attribute.outputs['Fac'],mix.inputs[0]);nt.links.new(mix.outputs['Color'],shader.inputs['Base Color'])
for name in ['Normal','Roughness','Metallic','Specular IOR Level']:
    for link in list(shader.inputs[name].links):nt.links.remove(link)
shader.inputs['Roughness'].default_value=.8;shader.inputs['Metallic'].default_value=0;shader.inputs['Specular IOR Level'].default_value=.15
body.data.materials.append(headmat)
for p in body.data.polygons:
    if any((body.matrix_world@body.data.vertices[i].co).z>1.30 for i in p.vertices):p.material_index=len(body.data.materials)-1
capmesh.materials.clear();capmesh.materials.append(mat)
export=[]
for side in [-1,1]:
    verts=[]; faces=[]
    # Sculpted ear shell: raised helix, recessed concha, tapered attached lobe.
    rings=18; segments=64
    for j in range(rings+1):
        r=j/rings
        for k in range(segments):
            a=k*2*math.pi/segments
            y=-.005 + .016*r*math.cos(a)*(1+.22*math.sin(a)) + .004*r*math.sin(a)
            z=1.452+.028*r*math.sin(a)
            helix=.008*math.exp(-((r-.84)/.13)**2)
            antihelix=.0035*math.exp(-((r-.49)/.13)**2)*(0.65+.35*math.sin(a))
            tragus=.004*math.exp(-((r-.5)/.2)**2)*max(0,-math.cos(a))**8
            lobe=.003*math.exp(-((r-.7)/.2)**2)*max(0,-math.sin(a))**6
            # Tuck upper/lower attachment into the head; fuller middle gives
            # a curved front silhouette instead of a straight vertical slab.
            silhouette=.006*(1-(r*math.sin(a))**2)
            x=side*(.082+.003*(1-r*r)+silhouette+helix+antihelix+tragus+lobe)
            verts.append((x,y,z))
    for j in range(rings):
        for k in range(segments):
            i=j*segments+k; n=j*segments+(k+1)%segments
            faces.append((i,n,n+segments,i+segments) if side>0 else (i,i+segments,n+segments,n))
    # Close the back into the side of the skull, giving the ear real thickness.
    back=len(verts);verts.append((side*.073,-.005,1.452))
    for k in range(segments):
        a=rings*segments+k;b=rings*segments+(k+1)%segments
        faces.append((b,a,back) if side>0 else (a,b,back))
    name='HeadReference_Ear_L' if side>0 else 'HeadReference_Ear_R'
    old=bpy.data.objects.get(name)
    if old: bpy.data.objects.remove(old,do_unlink=True)
    mesh=bpy.data.meshes.new(name); mesh.from_pydata(verts,[],faces); mesh.validate();mesh.update();mesh.shade_smooth()
    import bmesh
    bm=bmesh.new();bm.from_mesh(mesh)
    bmesh.ops.remove_doubles(bm,verts=list(bm.verts),dist=.00001)
    bmesh.ops.recalc_face_normals(bm,faces=list(bm.faces))
    if sum(f.normal.x*side*f.calc_area() for f in bm.faces)<0:bmesh.ops.reverse_faces(bm,faces=list(bm.faces))
    bm.to_mesh(mesh);bm.free();mesh.update();mesh.shade_smooth()
    ob=bpy.data.objects.new(name,mesh);scene.collection.objects.link(ob);mesh.materials.append(mat)
    ob['agent_task']='head_reference_rebuild'
    bind_head(ob)
    mesh.calc_loop_triangles()
    pos=[];norm=[]
    for tri in mesh.loop_triangles:
        for idx in tri.vertices:
            p=mesh.vertices[idx].co-head;n=mesh.vertices[idx].normal
            pos.extend((p.x*100,p.z*100,-p.y*100));norm.extend((n.x,n.z,-n.y))
    export.append({'name':name,'position':pos,'normal':norm})
capmesh.calc_loop_triangles()
skull={'position':[],'normal':[],'bindPosition':[],'weights':[],'border':[],'normalAnchor':[],'normalBlend':[]}
for tri in capmesh.loop_triangles:
    for idx in tri.vertices:
        p=capmesh.vertices[idx].co-head;n=skull_normals[idx]
        skull['position'].extend((p.x*100,p.z*100,-p.y*100));skull['normal'].extend((n.x,n.z,-n.y))
        world=capmesh.vertices[idx].co
        skull['bindPosition'].extend((world.x*100,world.z*100,-world.y*100))
        skull['weights'].append(skull_weights[idx])
        skull['border'].append(idx<border_count)
        anchor=border[idx%border_count]
        skull['normalAnchor'].extend((anchor.x*100,anchor.z*100,-anchor.y*100))
        skull['normalBlend'].append(max(0,1-(idx//border_count)/4))
retouch=[]
for v in body.data.vertices:
    p=body.matrix_world@v.co
    if p.z>1.30:retouch.append([p.x*100,p.z*100,-p.y*100,mask.data[v.index].value])
os.makedirs(os.path.join(ROOT,'art','characters'),exist_ok=True)
from mathutils.bvhtree import BVHTree
surface=BVHTree.FromPolygons([v.co.copy() for v in capmesh.vertices],[list(p.vertices) for p in capmesh.polygons])
with open(os.path.join(ROOT,'public','avatars','customization','cornrows-source.json')) as f:hairdata=json.load(f)
hair=hairdata['position'][:]
for i in range(0,len(hair),3):
    p=head+Vector((hair[i]/100,-hair[i+2]/100,hair[i+1]/100))
    if p.z<1.40:continue
    direction=(p-origin).normalized()
    hit,_,_,_=surface.ray_cast(origin+direction*.4,-direction,.5)
    if hit is not None:
        displacement=max(0,(hit-origin).length+.004-(p-origin).length)
        if displacement<.035:
            p+=direction*displacement
            local=p-head;hair[i:i+3]=[local.x*100,local.z*100,-local.y*100]
# Keep the Blender review hair identical to the exported game mesh.
hair_ob=bpy.data.objects['Dakar_Cornrows']
review_positions=[head+Vector((hair[i]/100,-hair[i+2]/100,hair[i+1]/100)) for i in range(0,len(hair),3)]
review_mesh=bpy.data.meshes.new('HeadReference_RefittedCornrows')
review_mesh.from_pydata(review_positions,[],[(i,i+1,i+2) for i in range(0,len(review_positions),3)])
for material in hair_ob.data.materials:review_mesh.materials.append(material)
review_mesh.shade_smooth()
review_mesh.normals_split_custom_set_from_vertices([(hairdata['normal'][i],-hairdata['normal'][i+2],hairdata['normal'][i+1]) for i in range(0,len(hair),3)])
hair_ob.data=review_mesh
hair_ob.matrix_world.identity()
bind_head(hair_ob)
skin_body=[]
for v in body.data.vertices:
    p=body.matrix_world@v.co
    skin_body.append([p.x*100,p.z*100,-p.y*100])
payload={'ears':export,'skull':skull,'retouch':retouch,'skinBody':skin_body,'skin':[.13,.052,.025],'hairPosition':hair}
for path in [os.path.join(ROOT,'art','characters','head-reference-candidate.json'),os.path.join(ROOT,'public','avatars','customization','head-rebuild.json')]:
    with open(path,'w') as f:json.dump(payload,f,separators=(',',':'))
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(ROOT,'art','characters','head-reference-candidate.blend'),copy=True)
print('RESULT separate bald head candidate saved; ear shell height=0.056m, original source unchanged')
