import bpy,os,bmesh
from mathutils import Vector
from mathutils.bvhtree import BVHTree
out=os.path.abspath('.local-data/vertex-pack');bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=os.path.join(out,'female-rigged.glb'));body=bpy.data.objects['MESH - Female Basemesh'];rig=body.parent
for o in bpy.data.objects:
 if o.name in ('MeshyCornrows','StarterAfro'):o.hide_set(True);o.hide_render=True
original=set(bpy.data.objects);bpy.ops.import_scene.gltf(filepath=os.path.join(out,'meshy-rope-twists-optimized.glb'));hair=next(o for o in bpy.data.objects if o not in original and o.type=='MESH');hair.name='MeshyRopeTwistsStudy';world=hair.matrix_world.copy()
for v in hair.data.vertices:
 p=world@v.co;v.co=Vector((p.x*.20,p.y*.30+.025,p.z*.20+1.46))
# Fit roots against the actual head while keeping the hanging twists intact.
head=BVHTree.FromPolygons([v.co for v in body.data.vertices],[list(p.vertices) for p in body.data.polygons]);center=Vector((0,.025,1.54))
for v in hair.data.vertices:
 p=v.co
 if p.z>1.49:
  direction=(p-center).normalized();hit,normal,index,distance=head.ray_cast(center,direction,.32)
  if hit is not None and direction.z>-.3:
   radius=(p-center).length
   if radius<distance+.002:v.co=center+direction*(distance+.002)
 # Ease front roots above the eyebrows without moving the loose ends.
 p=v.co
 if p.y<-.04 and 1.47<p.z<1.56:
  p.z+=.018*max(0,1-abs(p.z-1.515)/.045)
 # Bring the outer hanging twists toward the front, gradually, without
 # displacing the fitted roots. The original source file is unchanged.
 if p.z<1.47:
  length=max(0,min(1,(1.47-p.z)/.14))
  side=max(0,min(1,(abs(p.x)-.045)/.065))
  p.y-=.075*length*side
hair.parent=rig;hair.matrix_world=body.matrix_world.copy();hair.vertex_groups.new(name='DEF-spine.006').add(list(range(len(hair.data.vertices))),1,'REPLACE');m=hair.modifiers.new('Follow head','ARMATURE');m.object=rig
bpy.ops.object.select_all(action='SELECT');path=os.path.join(out,'meshy-rope-fitting-study.glb');bpy.ops.export_scene.gltf(filepath=path,export_format='GLB',use_selection=True,export_animations=False,export_morph=False,export_def_bones=False);print('FITTING_EXPORT',os.path.getsize(path))



