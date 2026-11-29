import bpy,os
from mathutils import Vector
out=os.path.abspath('.local-data/vertex-pack');bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=os.path.join(out,'female-rigged.glb'));body=bpy.data.objects['MESH - Female Basemesh']
if os.environ.get('OUTFIT_REVIEW_SKIN_ONLY')=='1':
 # Review-only experiment: the pack's skin-only bake replaces its baked-on
 # underwear. Keep this private until coverage is verified for every pose.
 material=body.data.materials.get('Body')
 texture=next(n for n in material.node_tree.nodes if n.type=='TEX_IMAGE')
 texture.image=bpy.data.images.load(os.path.join(out,'skin-bake-study','Body.png'),check_existing=True)
outfit_id=os.environ.get('OUTFIT_REVIEW_ID','navy')
names={'navy':'NavyOutfitStudy','wax':'WaxOutfitStudy','sunflower':'SunflowerOutfitStudy','beige':'BeigeOutfitStudy','jumpsuit':'JumpsuitOutfitStudy','burgundy':'BurgundyOutfitStudy','leopard':'LeopardOutfitStudy','jilbab':'JilbabOutfitStudy','shopkeeper-a':'ShopkeeperAOutfitStudy','shopkeeper-b':'ShopkeeperBOutfitStudy'}
bpy.ops.import_scene.gltf(filepath=os.path.join(out,os.environ.get('OUTFIT_REVIEW_ASSET','outfit-'+outfit_id+'-morph-study.glb')));dress=bpy.data.objects[names[outfit_id]]
for o in bpy.data.objects:
 if o.name in ('StarterAfro','MeshyCornrows'):o.hide_render=True
hidden=bpy.data.materials.new('Review covered body');hidden.use_nodes=True;hidden.node_tree.nodes.get('Principled BSDF').inputs['Alpha'].default_value=0;hidden.surface_render_method='DITHERED';body.data.materials.append(hidden)
arms={g.index for g in body.vertex_groups if any(s in g.name for s in ('upper_arm','forearm','hand','finger','thumb','palm','f_'))}
limits={'wax':(.80,1.12),'sunflower':(.57,1.26),'beige':(.57,1.31),'jumpsuit':(.14,1.23),'burgundy':(.65,1.23),'leopard':(.65,1.23),'navy':(.14,1.23),'jilbab':(.80,1.45),'shopkeeper-a':(.80,1.31),'shopkeeper-b':(.14,1.27)}
low,high=limits[outfit_id]
for poly in body.data.polygons:
 vertices=[body.data.vertices[i] for i in poly.vertices]
 if body.data.materials[poly.material_index].name=='Body' and all(low<v.co.z<high and sum(g.weight for g in v.groups if g.group in arms)<.15 for v in vertices):poly.material_index=len(body.data.materials)-1
for name in os.environ.get('OUTFIT_REVIEW_MORPHS','Large Hips,Large Torso,Large Legs').split(','):
 if not name:continue
 body.data.shape_keys.key_blocks[name].value=.35;dress.data.shape_keys.key_blocks[name].value=.35
scene=bpy.context.scene;scene.world=bpy.data.worlds.new('World');scene.world.color=(.18,.18,.18);scene.render.engine='BLENDER_EEVEE';scene.render.resolution_x=700;scene.render.resolution_y=850
cam=bpy.data.objects.new('Camera',bpy.data.cameras.new('Camera'));scene.collection.objects.link(cam);scene.camera=cam;cam.data.type='ORTHO';cam.data.ortho_scale=2;cam.location=(0,-5,1);cam.rotation_euler=(Vector((0,0,.85))-cam.location).to_track_quat('-Z','Y').to_euler()
light=bpy.data.lights.new('Light','AREA');light.energy=400;light.size=4;o=bpy.data.objects.new('Light',light);scene.collection.objects.link(o);o.location=(-3,-4,5);o.rotation_euler=(Vector((0,0,.9))-o.location).to_track_quat('-Z','Y').to_euler()
scene.render.filepath=os.path.join(out,os.environ.get('OUTFIT_REVIEW_OUTPUT','outfit-navy-morph-study-masked.png'));bpy.ops.render.render(write_still=True)

