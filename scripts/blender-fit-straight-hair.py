import bpy,os,bmesh
from mathutils import Vector
from mathutils.bvhtree import BVHTree
out=os.path.abspath('.local-data/vertex-pack');bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=os.path.join(out,'female-rigged.glb'));body=bpy.data.objects['MESH - Female Basemesh'];rig=body.parent
for o in bpy.data.objects:
 if o.name in ('MeshyCornrows','StarterAfro'):o.hide_set(True);o.hide_render=True
original=set(bpy.data.objects);bpy.ops.import_scene.gltf(filepath=os.path.join(out,'meshy-straight-optimized.glb'));hair=next(o for o in bpy.data.objects if o not in original and o.type=='MESH');hair.name='MeshyStraightHairStudy';world=hair.matrix_world.copy()
for v in hair.data.vertices:
 p=world@v.co;v.co=Vector((p.x*.24,p.y*.34+.025,p.z*.24+1.43))
# Fit the crown to the character's real head rather than a guessed cap.
head=BVHTree.FromPolygons([v.co for v in body.data.vertices],[list(p.vertices) for p in body.data.polygons]);center=Vector((0,.025,1.54))
for v in hair.data.vertices:
 p=v.co
 if p.z>1.49:
  delta=p-center
  if delta.length>.001:
   direction=delta.normalized();hit,normal,index,distance=head.ray_cast(center,direction,.35)
   if hit is not None and direction.z>-.25:
    radius=delta.length
    if radius<distance+.003:radius=distance+.003
    elif radius>distance+.025:radius=distance+.025+(radius-distance-.025)*.35
    v.co=center+direction*radius
 # Let the front sections fall around the face and onto the shoulders.
 p=v.co
 if p.z<1.55 and p.y<-.025:
  t=max(0,min(1,(1.55-p.z)/.08))
  p.x += (1 if p.x>=0 else -1)*.028*t*max(0,1-abs(p.x)/.16)
  # Sweep the hair framing the face gently toward the temples. Taper the
  # change above the part and below the chin so the loose lengths remain in
  # front of the shoulders without a sudden bend in the mesh.
  face_band=max(0,min(1,(p.z-1.40)/.06,(1.56-p.z)/.06))
  side=max(0,min(1,(abs(p.x)-.04)/.05))
  p.y+=.028*face_band*side
hair.parent=rig;hair.matrix_world=body.matrix_world.copy();hair.vertex_groups.new(name='DEF-spine.006').add(list(range(len(hair.data.vertices))),1,'REPLACE');m=hair.modifiers.new('Follow head','ARMATURE');m.object=rig
bpy.ops.object.select_all(action='SELECT');path=os.path.join(out,'meshy-straight-fitting.glb');bpy.ops.export_scene.gltf(filepath=path,export_format='GLB',use_selection=True,export_animations=False,export_morph=False,export_def_bones=False);print('FITTING_EXPORT',os.path.getsize(path))



