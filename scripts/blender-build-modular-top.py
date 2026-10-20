"""First fitted garment: source-derived panels, unchanged source rig and FBX.

Start from head-reference-candidate.blend. Saves a separate authoring copy and
game mesh data. Game budget: <6,000 triangles, <=4 influences per vertex.
"""
import bpy,json,os,math
import numpy as np
from mathutils import Vector
from collections import Counter

ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PANTS=os.environ.get('DAKAR_GARMENT')=='pants'
body=bpy.data.objects['Player_Part_01'];source=body.data
world=[body.matrix_world@v.co for v in source.vertices]
normal_matrix=body.matrix_world.to_3x3().inverted().transposed()
normals=[(normal_matrix@v.normal).normalized() for v in source.vertices]
image=bpy.data.images['file8'];width,height=image.size
pixels=np.empty(width*height*4,dtype=np.float32);image.pixels.foreach_get(pixels)
pixels=pixels.reshape(height,width,4)
uv=source.uv_layers.active.data
chosen=set()
for face in source.polygons:
    center=sum((world[i] for i in face.vertices),Vector())/len(face.vertices)
    if PANTS:
        if .245<center.z<1.055:chosen.add(face.index)
        continue
    if not (1.035<center.z<1.345 and abs(center.x)<.19):continue
    tex=sum((uv[i].uv for i in face.loop_indices),Vector((0,0)))/len(face.loop_indices)
    r,g,b=pixels[min(height-1,max(0,int(tex.y*height))),min(width-1,max(0,int(tex.x*width))),:3]
    is_skin=r>g*1.38 and b<g*.83
    # Waist-length panels cover the exposed midriff too. Covered skin is masked
    # only while this garment is worn, keeping it from punching through in poses.
    if center.z<1.12 or not is_skin:chosen.add(face.index)
assert len(chosen)>100,'Garment selection unexpectedly empty'
if PANTS:
    canonical={};source_ids={}
    for i,p in enumerate(world):source_ids[i]=canonical.setdefault(tuple(round(v,6) for v in p),i)
    with open(os.path.join(ROOT,'public','avatars','customization','indigo-top.json')) as file:top=json.load(file)
    top_polygons={tuple(sorted(p)) for p in top['coveredPolygons']}
    chosen={idx for idx in chosen if tuple(sorted(source_ids[i] for i in source.polygons[idx].vertices)) not in top_polygons}
ids=sorted({i for face in source.polygons if face.index in chosen for i in face.vertices})
lookup={idx:i for i,idx in enumerate(ids)}
faces=[tuple(lookup[i] for i in face.vertices) for face in source.polygons if face.index in chosen]
edges=Counter(tuple(sorted((f[i],f[(i+1)%len(f)]))) for f in faces for i in range(len(f)))
boundary=[edge for edge,count in edges.items() if count==1]
boundary_ids={i for edge in boundary for i in edge}
positions=[world[i]+normals[i]*(.0006 if lookup[i] in boundary_ids else .0025) for i in ids]
weights=[]
for idx in ids:
    items=sorted(((body.vertex_groups[g.group].name,g.weight) for g in source.vertices[idx].groups),key=lambda p:-p[1])[:4]
    total=sum(w for _,w in items)
    assert total>0
    weights.append({name:w/total for name,w in items})

def make_object(name,points,polygons,influences,color):
    mesh=bpy.data.meshes.new(name);mesh.from_pydata(points,[],polygons);mesh.validate();mesh.update();mesh.shade_smooth()
    ob=bpy.data.objects.new(name,mesh);bpy.context.scene.collection.objects.link(ob);ob['agent_task']='modular_top'
    mat=bpy.data.materials.new(name+'_Fabric');shader=mat.node_tree.nodes.get('Principled BSDF')
    from mathutils import Color
    srgb=Color(color);linear=srgb.from_srgb_to_scene_linear()
    shader.inputs['Base Color'].default_value=(*linear,1)
    shader.inputs['Roughness'].default_value=.88
    shader.inputs['Specular IOR Level'].default_value=.25
    mesh.materials.append(mat)
    for i,items in enumerate(influences):
        for bone,weight in items.items():
            group=ob.vertex_groups.get(bone) or ob.vertex_groups.new(name=bone);group.add([i],weight,'REPLACE')
    mod=ob.modifiers.new('ExistingPlayerRig','ARMATURE');mod.object=bpy.data.objects['Armature']
    return ob

garment=make_object('Dakar_PrintPants' if PANTS else 'Dakar_IndigoTop',positions,faces,weights,(.15,.25,.38))
pattern_uv=[]
if PANTS:
    # Rest-space cylindrical UVs around each leg; pattern follows the rig,
    # never world coordinates. Original artwork, not a sampled designer print.
    for p in positions:
        leg=.10 if p.x>=0 else -.10
        pattern_uv.append((math.atan2(p.y,p.x-leg)/(2*math.pi)+.5,(p.z-.245)/.81))
    layer=garment.data.uv_layers.new(name='DakarFabric')
    for loop in garment.data.loops:layer.data[loop.index].uv=pattern_uv[loop.vertex_index]
    size=512;y,x=np.mgrid[0:size,0:size]/size
    u=x*6;v=y*12
    dx=np.abs((u+.5*(np.floor(v)%2))%1-.5);dy=np.abs(v%1-.5)
    diamond=dx+dy
    rgb=np.zeros((size,size,4),dtype=np.float32);rgb[:,:,:3]=(.075,.13,.23);rgb[:,:,3]=1
    rgb[(diamond>.29)&(diamond<.39),:3]=(.79,.59,.25)
    rgb[diamond<.13,:3]=(.89,.82,.64)
    dots=((dx<.025)&(dy>.30)&(dy<.36))
    rgb[dots,:3]=(.64,.28,.15)
    image=bpy.data.images.new('Dakar_OriginalGeometricFabric',width=size,height=size,alpha=True)
    image.pixels.foreach_set(rgb.ravel());image.filepath_raw=os.path.join(ROOT,'public','avatars','customization','dakar-pants-print.png');image.file_format='PNG';image.save();image.pack()
    material=garment.data.materials[0];tree=material.node_tree;shader=tree.nodes.get('Principled BSDF')
    tex=tree.nodes.new('ShaderNodeTexImage');tex.image=image;tree.links.new(tex.outputs['Color'],shader.inputs['Base Color'])
# Fine raised piping around neck, armholes and hem. Each endpoint inherits the
# exact panel influence vector, so trim cannot lag behind the fabric.
trim_pos=[];trim_faces=[];trim_weights=[]
for a,b in boundary:
    p,q=positions[a],positions[b];direction=(q-p).normalized()
    if (q-p).length<.00001:continue
    side=direction.cross(normals[ids[a]]).normalized();up=direction.cross(side).normalized()
    start=len(trim_pos)
    for point,wi in [(p,a),(q,b)]:
        for j in range(4):
            angle=j*math.pi/2
            trim_pos.append(point+side*math.cos(angle)*.0011+up*math.sin(angle)*.0011)
            trim_weights.append(weights[wi])
    for j in range(4):trim_faces.append((start+j,start+(j+1)%4,start+(j+1)%4+4,start+j+4))
trim=make_object('Dakar_PrintPants_Trim' if PANTS else 'Dakar_IndigoTop_Trim',trim_pos,trim_faces,trim_weights,(.73,.59,.36))

def export_mesh(ob,influences):
    mesh=ob.data;mesh.calc_loop_triangles();payload={'position':[],'normal':[],'weights':[]}
    for tri in mesh.loop_triangles:
        tri_uv=[tuple(mesh.uv_layers.active.data[li].uv) for li in tri.loops] if mesh.uv_layers.active else None
        if tri_uv and max(p[0] for p in tri_uv)-min(p[0] for p in tri_uv)>.5:
            tri_uv=[(u+1 if u<.5 else u,v) for u,v in tri_uv]
        for corner,idx in enumerate(tri.vertices):
            p=mesh.vertices[idx].co;n=mesh.vertices[idx].normal
            payload['position'].extend((p.x*100,p.z*100,-p.y*100))
            payload['normal'].extend((n.x,n.z,-n.y))
            payload['weights'].append(influences[idx])
            if PANTS and ob==garment:payload.setdefault('sourceVertex',[]).append(source_ids[ids[idx]])
            if tri_uv:payload.setdefault('uv',[]).extend(tri_uv[corner])
    return payload

source.calc_loop_triangles()
covered=[]
for tri in source.loop_triangles:
    if tri.polygon_index in chosen:
        covered.append([[world[i].x*100,world[i].z*100,-world[i].y*100] for i in tri.vertices])
canonical={};canonical_ids={}
for i,p in enumerate(world):
    key=tuple(round(v,6) for v in p)
    canonical_ids[i]=canonical.setdefault(key,i)
covered_polygons=[[canonical_ids[i] for i in face.vertices] for face in source.polygons if face.index in chosen]
payload={'id':'dakar-print' if PANTS else 'indigo-tank','coveredPolygons':covered_polygons,'expectedCoveredTriangles':len(covered),'panels':[export_mesh(garment,weights),export_mesh(trim,trim_weights)],'selectionFaces':len(chosen)}
assert sum(len(p['position'])//9 for p in payload['panels'])<12000
out=os.path.join(ROOT,'public','avatars','customization','dakar-pants.json' if PANTS else 'indigo-top.json')
with open(out,'w') as file:json.dump(payload,file,separators=(',',':'))
# Authoring review only: remove covered source faces from this saved copy.
import bmesh
body.data=source.copy();bm=bmesh.new();bm.from_mesh(body.data);bm.faces.ensure_lookup_table()
bmesh.ops.delete(bm,geom=[bm.faces[i] for i in chosen],context='FACES');bm.to_mesh(body.data);bm.free()
for name in ['Player_Part_02','Player_Part_03','Player_Part_10','Player_Part_11','Player_Part_16','Player_Part_17','Player_Part_18']:
    ob=bpy.data.objects.get(name)
    if ob:ob.hide_render=True;ob.hide_set(True)
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(ROOT,'art','characters','modular-pants-working.blend' if PANTS else 'modular-top-working.blend'),copy=True)
print('RESULT',json.dumps({'sourceFaces':len(chosen),'coveredTriangles':len(covered),'panelVertices':len(ids),'boundaryEdges':len(boundary),'triangles':sum(len(p['position'])//9 for p in payload['panels'])}))
