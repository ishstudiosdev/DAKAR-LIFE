import bpy,os,bmesh
from mathutils import Vector
out=os.path.abspath('.local-data/vertex-pack');bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=os.path.join(out,'female-rigged.glb'));body=bpy.data.objects['MESH - Female Basemesh'];rig=body.parent
for o in bpy.data.objects:
 if o.name in ('MeshyCornrows','StarterAfro'):o.hide_set(True);o.hide_render=True
# Place the existing fitted scalp curls beneath the Meshy hair, filling sparse
# gaps without changing either the original curls or the imported cornrows.
underlay=bpy.data.objects['StarterAfro'].copy();underlay.data=underlay.data.copy();underlay.name='ShortAfroUnderlay';bpy.context.scene.collection.objects.link(underlay);underlay.hide_render=False;underlay.hide_set(False)
# Keep the filler away from the forehead; the Meshy hair defines that hairline.
bm=bmesh.new();bm.from_mesh(underlay.data)
front=[f for f in bm.faces if f.calc_center_median().y<-.025 and f.calc_center_median().z<1.65]
bmesh.ops.delete(bm,geom=front,context='FACES');bm.to_mesh(underlay.data);bm.free();underlay.data.update()
original=set(bpy.data.objects);bpy.ops.import_scene.gltf(filepath=os.path.join(out,'meshy-short-afro-optimized.glb'));hair=next(o for o in bpy.data.objects if o not in original and o.type=='MESH');hair.name='MeshyShortAfroStudy';world=hair.matrix_world.copy()
# The generated cap includes pale, faceted fragments. Remove only light
# textured triangles from a fitting copy so the character's scalp shows through.
image=next(n.image for n in hair.data.materials[0].node_tree.nodes if n.type=='TEX_IMAGE' and n.image)
w,h=image.size;pixels=list(image.pixels);uv=hair.data.uv_layers.active.data
remove=[]
for face in hair.data.polygons:
 colors=[]
 for loop in face.loop_indices:
  u=uv[loop].uv;x=int(u.x*w)%w;y=int(u.y*h)%h;i=4*(y*w+x);colors.append(sum(pixels[i:i+3])/3)
 if sum(colors)/len(colors)>.16:remove.append(face.index)
bm=bmesh.new();bm.from_mesh(hair.data);bm.faces.ensure_lookup_table();bmesh.ops.delete(bm,geom=[bm.faces[i] for i in remove],context='FACES');bmesh.ops.delete(bm,geom=[v for v in bm.verts if not v.link_faces],context='VERTS');bm.to_mesh(hair.data);bm.free();hair.data.update();print('PALE_CAP_REMOVED',len(remove))
for v in hair.data.vertices:
 p=world@v.co;v.co=Vector((p.x*.18,p.y*.18+.010,p.z*.18+1.565))
hair.parent=rig;hair.matrix_world=body.matrix_world.copy();hair.vertex_groups.new(name='DEF-spine.006').add(list(range(len(hair.data.vertices))),1,'REPLACE');m=hair.modifiers.new('Follow head','ARMATURE');m.object=rig
bpy.ops.object.select_all(action='SELECT');path=os.path.join(out,'meshy-short-afro-fitting.glb');bpy.ops.export_scene.gltf(filepath=path,export_format='GLB',use_selection=True,export_animations=False,export_morph=False,export_def_bones=False);print('FITTING_EXPORT',os.path.getsize(path))

