"""Local-only purchase evaluation: bake Blender shaders and retain actual morphs."""
import bpy,os,json
from mathutils import Vector
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT=os.path.join(ROOT,'.local-data/vertex-pack');OUT=os.path.join(OUT,'dark');os.makedirs(OUT,exist_ok=True)
bpy.ops.wm.open_mainfile(filepath='C:/Users/ISH/Downloads/DK LIFE/NEW PACK/customisable female basemesh v2.1.blend',use_scripts=False)
for matname,filename in [('Body','Black Body_D.png'),('Head','Black Head_D.png')]:
 bpy.data.materials[matname].node_tree.nodes['Skin Texture'].image=bpy.data.images.load(os.path.join(ROOT,'.local-data/vertex-pack/skin-source',filename))
obj=bpy.data.objects['MESH - Female Basemesh'];rig=obj.parent
for o in list(bpy.data.objects):
 if o not in [obj,rig]:bpy.data.objects.remove(o,do_unlink=True)
rig.animation_data_clear();rig.data.pose_position='REST'
for mod in list(obj.modifiers):obj.modifiers.remove(mod)
obj.parent=None;obj.matrix_world.identity();obj.hide_set(False);obj.hide_viewport=False
for c in bpy.data.collections:c.hide_viewport=False;c.hide_render=False
keys=obj.data.shape_keys
if keys.animation_data:keys.animation_data_clear()
for k in keys.key_blocks:k.value=0
for k in list(keys.key_blocks)[1:]:
 if k.name.startswith('-----'):obj.shape_key_remove(k)
bpy.context.view_layer.objects.active=obj;obj.select_set(True);rig.select_set(False)
scene=bpy.context.scene;scene.render.engine='CYCLES';scene.cycles.samples=1;scene.cycles.device='CPU'
baked={}
for mat in set(obj.data.materials):
 if not mat or mat.name=='Cycles Outline':continue
 nodes=mat.node_tree.nodes;bs=next((n for n in nodes if n.type=='BSDF_PRINCIPLED'),None)
 if not bs:continue
 output=next(n for n in nodes if n.type=='OUTPUT_MATERIAL')
 image=bpy.data.images.new('Dakar '+mat.name,1024,1024,alpha=True)
 target=nodes.new('ShaderNodeTexImage');target.image=image;nodes.active=target
 emit=nodes.new('ShaderNodeEmission')
 if bs.inputs['Base Color'].is_linked:mat.node_tree.links.new(bs.inputs['Base Color'].links[0].from_socket,emit.inputs['Color'])
 else:emit.inputs['Color'].default_value=bs.inputs['Base Color'].default_value
 mat.node_tree.links.new(emit.outputs[0],output.inputs['Surface']);baked[mat.name]=(mat,image)
outline=bpy.data.materials.get('Cycles Outline')
if outline:
 node=outline.node_tree.nodes.new('ShaderNodeTexImage');node.image=bpy.data.images.new('unused',32,32);outline.node_tree.nodes.active=node
scene.render.bake.use_selected_to_active=False
bpy.ops.object.bake(type='EMIT',margin=8)
for name,(mat,image) in baked.items():
 image.filepath_raw=os.path.join(OUT,name.replace(' ','-')+'.png');image.file_format='PNG';image.save();image.pack()
 mat.node_tree.nodes.clear();n=mat.node_tree.nodes;out=n.new('ShaderNodeOutputMaterial');bs=n.new('ShaderNodeBsdfPrincipled');tex=n.new('ShaderNodeTexImage');tex.image=image
 mat.node_tree.links.new(tex.outputs['Color'],bs.inputs['Base Color']);mat.node_tree.links.new(bs.outputs[0],out.inputs['Surface']);bs.inputs['Roughness'].default_value=.65
# Hide decorative eye-shine shell: real engine lighting supplies the highlight.
import bmesh
bm=bmesh.new();bm.from_mesh(obj.data)
remove=[f for f in bm.faces if obj.data.materials[f.material_index].name in ['Fake Eye Shine','Cycles Outline']]
# Keep topology and morph indices intact; transparent material rather than deletion.
bm.free()
for name in ['Fake Eye Shine','Cycles Outline']:
 mat=bpy.data.materials.get(name)
 if mat:
  mat.use_nodes=True;mat.node_tree.nodes.clear();n=mat.node_tree.nodes;bs=n.new('ShaderNodeBsdfPrincipled');bs.inputs['Alpha'].default_value=0;out=n.new('ShaderNodeOutputMaterial');mat.node_tree.links.new(bs.outputs[0],out.inputs['Surface']);mat.surface_render_method='DITHERED'
for p in obj.data.polygons:p.use_smooth=True
bpy.ops.export_scene.gltf(filepath=os.path.join(OUT,'female-preview.glb'),export_format='GLB',use_selection=True,export_animations=False,export_morph=True,export_morph_normal=False,export_morph_tangent=False)
scene.render.engine='BLENDER_EEVEE';scene.eevee.taa_render_samples=24
scene.render.resolution_x=600;scene.render.resolution_y=780;scene.render.resolution_percentage=100
scene.world.color=(.2,.2,.2)
cam=bpy.data.objects.new('Review Camera',bpy.data.cameras.new('Review Camera'));scene.collection.objects.link(cam);scene.camera=cam;cam.data.type='ORTHO';cam.data.ortho_scale=1.95;cam.location=(2,-5,1.5);cam.rotation_euler=(Vector((0,0,.85))-cam.location).to_track_quat('-Z','Y').to_euler()
for pos,power in [((-3,-4,4),450),((3,-2,2),250)]:
 light=bpy.data.lights.new('Softbox','AREA');light.energy=power;light.size=4;o=bpy.data.objects.new('Softbox',light);scene.collection.objects.link(o);o.location=pos;o.rotation_euler=(Vector((0,0,1))-o.location).to_track_quat('-Z','Y').to_euler()
scene.render.filepath=os.path.join(OUT,'preview.png');bpy.ops.render.render(write_still=True)
open(os.path.join(OUT,'controls.json'),'w').write(json.dumps([k.name for k in keys.key_blocks][1:]))
print('RESULT exported local preview with',len(keys.key_blocks)-1,'morphs')
