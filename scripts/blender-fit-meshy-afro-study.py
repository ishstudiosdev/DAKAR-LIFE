import bpy,os,bmesh
from mathutils import Vector
out=os.path.abspath('.local-data/vertex-pack');bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=os.path.join(out,'female-rigged.glb'));body=bpy.data.objects['MESH - Female Basemesh'];rig=body.parent
for o in bpy.data.objects:
 if o.name in ('MeshyCornrows','StarterAfro'):o.hide_set(True);o.hide_render=True
original=set(bpy.data.objects);bpy.ops.import_scene.gltf(filepath=os.path.join(out,'meshy-afro-optimized.glb'));hair=next(o for o in bpy.data.objects if o not in original and o.type=='MESH');hair.name='MeshyAfroStudy';world=hair.matrix_world.copy()
# Trim stray Meshy-generated spikes above the main crown, then make a second
# reduction on this separate fitting copy. Preserve the original download.
bm=bmesh.new();bm.from_mesh(hair.data)
remove=[f for f in bm.faces if (world@f.calc_center_median()).z>.64]
bmesh.ops.delete(bm,geom=remove,context='FACES');bmesh.ops.delete(bm,geom=[v for v in bm.verts if not v.link_faces],context='VERTS')
bm.to_mesh(hair.data);bm.free();hair.data.update()
bpy.context.view_layer.objects.active=hair;hair.select_set(True)
mod=hair.modifiers.new('Preview triangle reduction','DECIMATE');mod.ratio=.30;bpy.ops.object.modifier_apply(modifier=mod.name)
print('FITTED_HAIR_TRIANGLES',len(hair.data.polygons),flush=True)
for v in hair.data.vertices:
 p=world@v.co;v.co=Vector((p.x*.19,p.y*.19+.035,p.z*.19+1.595))
# Extend a small patch of existing curls over the exposed rear cap.  The
# source texture is retained, and the added geometry follows the same head rig.
bm=bmesh.new();bm.from_mesh(hair.data)
patch=[f for f in bm.faces if 1.58<f.calc_center_median().z<1.68 and f.calc_center_median().y>.045 and abs(f.calc_center_median().x)<.08]
if patch:
 result=bmesh.ops.duplicate(bm,geom=patch)
 copied=[v for v in result['geom'] if isinstance(v,bmesh.types.BMVert)]
 bmesh.ops.translate(bm,verts=copied,vec=Vector((0,.012,-.075)))
bm.to_mesh(hair.data);bm.free();hair.data.update()
hair.parent=rig;hair.matrix_world=body.matrix_world.copy();hair.vertex_groups.new(name='DEF-spine.006').add(list(range(len(hair.data.vertices))),1,'REPLACE');m=hair.modifiers.new('Follow head','ARMATURE');m.object=rig
bpy.ops.object.select_all(action='SELECT');path=os.path.join(out,'meshy-afro-fitting-study.glb');bpy.ops.export_scene.gltf(filepath=path,export_format='GLB',use_selection=True,export_animations=False,export_morph=False,export_def_bones=False);print('FITTING_EXPORT',os.path.getsize(path))

