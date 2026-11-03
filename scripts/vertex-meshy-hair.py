import bpy,os
from mathutils import Vector
from mathutils.kdtree import KDTree
from mathutils.bvhtree import BVHTree
def create_hair(body,rig):
 path=os.path.abspath('.local-data/vertex-pack/meshy-hair-clean.blend')
 with bpy.data.libraries.load(path,link=False) as (src,dst):dst.objects=[n for n in src.objects if n=='Mesh_0']
 hair=dst.objects[0];bpy.context.scene.collection.objects.link(hair);hair.name='MeshyCornrows'
 world=hair.matrix_world.copy()
 for v in hair.data.vertices:
  p=world@v.co;v.co=Vector((p.x*.23,p.y*.23+.018,1.64+(p.z-.951563)*.23))
 bvh=BVHTree.FromPolygons([v.co for v in body.data.vertices],[list(p.vertices) for p in body.data.polygons]);center=Vector((0,.025,1.54))
 for v in hair.data.vertices:
  if v.co.z>1.46:
   direction=(v.co-center).normalized();hit,normal,idx,dist=bvh.ray_cast(center,direction,.3)
   if hit is not None:
    radius=(v.co-center).length
    # Keep the roots close to the scalp while retaining small braid relief.
    if direction.z>.15 and radius>dist+.014:radius=dist+.014+(radius-dist-.014)*.20
    v.co=center+direction*max(dist+.002,radius)
 # Raise the temple sweep above the eyebrow; taper smoothly into the crown.
 for v in hair.data.vertices:
  p=v.co
  if p.y<-.015 and p.z>1.46:
   w=max(0,1-abs(p.z-1.51)/.09)*min(1,max(0,(-p.y-.015)/.05))
   p.z+=.025*w
  if p.z<1.45:
   w=min(1,(1.45-p.z)/.12)
   p.y+=(-.035 if p.y<0 else .035)*w
 hair.parent=rig;hair.matrix_world=body.matrix_world.copy()
 for p in hair.data.polygons:p.use_smooth=True
 group=hair.vertex_groups.new(name='DEF-spine.006');group.add(list(range(len(hair.data.vertices))),1,'REPLACE');mod=hair.modifiers.new('Follow head','ARMATURE');mod.object=rig
 # Transfer scalp morph deltas; hanging braids follow their nearest head anchor.
 scalp=[v for v in body.data.vertices if v.co.z>1.47];tree=KDTree(len(scalp))
 for i,v in enumerate(scalp):tree.insert(v.co,i)
 tree.balance();ids=[scalp[tree.find(v.co)[1]].index for v in hair.data.vertices]
 hair.shape_key_add(name='Basis');basis=body.data.shape_keys.key_blocks[0]
 for source in list(body.data.shape_keys.key_blocks)[1:]:
  key=hair.shape_key_add(name=source.name,from_mix=False);key.value=0
  for i,j in enumerate(ids):key.data[i].co=hair.data.vertices[i].co+source.data[j].co-basis.data[j].co
 return hair




