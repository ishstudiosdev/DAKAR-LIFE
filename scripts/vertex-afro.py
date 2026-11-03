"""Fitted game-mesh afro: source scalp triangles carry every head morph."""
import bpy,math,random
from mathutils import Vector
def create_afro(body,rig,full=False):
 rng=random.Random(27);body.data.calc_loop_triangles()
 # Front hairline rises above the brows; rear coverage ends above the neck.
 def scalp(v):
  p=v.co;return p.z>(1.545 if p.y<-.025 else 1.49) and abs(p.x)<.14
 tris=[t for t in body.data.loop_triangles if all(scalp(body.data.vertices[i]) for i in t.vertices)]
 if not tris:raise RuntimeError('No scalp triangles')
 # Small overlapping rounded clumps, never disconnected floating strands.
 vertices=[];faces=[];bindings=[]
 lookup={}
 for tri in tris:
  face=[]
  for idx in tri.vertices:
   if idx not in lookup:
    lookup[idx]=len(vertices);v=body.data.vertices[idx]
    # Keep the hairline close to the face, adding volume toward the crown.
    lift=(.012+.018*max(0,min(1,(v.co.z-1.50)/.10))) if full else .002
    vertices.append(v.co+v.normal*lift);bindings.append(([idx],[1]))
   face.append(lookup[idx])
  faces.append(tuple(face))
 areas=[max(t.area,1e-9) for t in tris]
 for _ in range(900 if full else 400):
  tri=rng.choices(tris,weights=areas,k=1)[0];ids=list(tri.vertices);u=rng.random();v=rng.random()
  if u+v>1:u=1-u;v=1-v
  weights=[1-u-v,u,v];center=sum((body.data.vertices[i].co*w for i,w in zip(ids,weights)),Vector());normal=sum((body.data.vertices[i].normal*w for i,w in zip(ids,weights)),Vector()).normalized()
  radius=rng.uniform(.006,.010) if full else rng.uniform(.008,.011)
  lift=(.018+.022*max(0,min(1,(center.z-1.50)/.10))) if full else .007
  center+=normal*lift
  start=len(vertices)
  if full:
   # Short coiled strands with varying orientation; unlike spherical lumps,
   # each tuft has an irregular, open curl silhouette.
   tangent=normal.cross(Vector((0,0,1)))
   if tangent.length<.001:tangent=normal.cross(Vector((0,1,0)))
   tangent.normalize();bitangent=normal.cross(tangent).normalized()
   phase=rng.uniform(0,2*math.pi);turn=rng.uniform(1.15,1.8);thickness=rng.uniform(.0014,.0022)
   for lat in range(8):
    angle=phase+lat*turn*2*math.pi/7
    radial=tangent*math.cos(angle)+bitangent*math.sin(angle)
    coil=center+radial*radius*.55+normal*(lat/7-.5)*radius*.75
    for lon in range(6):
     phi=2*math.pi*lon/6
     vertices.append(coil+(radial*math.cos(phi)+normal*math.sin(phi))*thickness);bindings.append((ids,weights))
   for lat in range(7):
    for lon in range(6):
     a=start+lat*6+lon;b=start+lat*6+(lon+1)%6;faces.append((a,a+6,b+6,b))
   continue
  for lat in range(6 if full else 4):
   theta=math.pi*lat/(5 if full else 3)
   for lon in range(8 if full else 6):
    phi=2*math.pi*lon/(8 if full else 6);offset=Vector((math.sin(theta)*math.cos(phi),math.sin(theta)*math.sin(phi),math.cos(theta)))*radius
    vertices.append(center+offset);bindings.append((ids,weights))
  for lat in range(5 if full else 3):
   for lon in range(8 if full else 6):
    count=8 if full else 6;a=start+lat*count+lon;b=start+lat*count+(lon+1)%count;faces.append((a+count,b+count,b,a))
 mesh=bpy.data.meshes.new('Full afro curls' if full else 'Afro curls');mesh.from_pydata(vertices,[],faces);mesh.update();hair=bpy.data.objects.new('NpcFullAfro' if full else 'StarterAfro',mesh);bpy.context.scene.collection.objects.link(hair)
 hair.parent=rig
 hair.matrix_world=body.matrix_world.copy()
 for p in mesh.polygons:p.use_smooth=True
 hair.shape_key_add(name='Basis')
 basis=body.data.shape_keys.key_blocks[0]
 for source in list(body.data.shape_keys.key_blocks)[1:]:
  key=hair.shape_key_add(name=source.name,from_mix=False);key.value=0
  for i,(ids,weights) in enumerate(bindings):key.data[i].co=vertices[i]+sum(((source.data[j].co-basis.data[j].co)*w for j,w in zip(ids,weights)),Vector())
 group=hair.vertex_groups.new(name='DEF-spine.006');group.add(list(range(len(vertices))),1,'REPLACE');mod=hair.modifiers.new('Head binding','ARMATURE');mod.object=rig
 mat=bpy.data.materials.new('Afro black');mat.use_nodes=True;bs=mat.node_tree.nodes.get('Principled BSDF');bs.inputs['Base Color'].default_value=(.012,.008,.006,1);bs.inputs['Roughness'].default_value=.9;mesh.materials.append(mat)
 return hair
