import bpy,os,json
from mathutils import Vector
out=os.path.abspath('.local-data/vertex-pack')
for entry in json.load(open(os.path.join(out,'npc-review-designs.json'))):
 bpy.ops.wm.read_factory_settings(use_empty=True);d=entry['design'];a=d['appearance'];bpy.ops.import_scene.gltf(filepath=os.path.join(out,'npc-'+d['variant']+'.glb'))
 for obj in bpy.data.objects:
  if obj.name=='StarterAfro':obj.hide_render=d['hair'] not in ['puffs','bun']
  if obj.name=='MeshyCornrows':obj.hide_render=d['hair']!='cornrows'
  if obj.name=='MariemeBun':obj.hide_render=d['hair']!='bun'
  if obj.name in ('MeshyShortAfroStudy','ShortAfroUnderlay'):obj.hide_render=d['hair']!='shortafro'
  if obj.name=='NpcFullAfro':obj.hide_render=d['hair']!='fullafro'
  if obj.name=='MeshyStraightHairStudy':obj.hide_render=d['hair']!='straight'
  if d.get('gym') and obj.name in ('MariemeSalonTop','MariemeSalonTrousers'):obj.hide_render=True
  if obj.name.startswith(('Fatou_Headwrap','Fatou_Wrap')):obj.hide_render=d['hair']!='wrap'
  if obj.type=='MESH' and obj.data.shape_keys:
   for key in obj.data.shape_keys.key_blocks:
    if key.name in a['values']:key.value=a['values'][key.name]
 for part in ['Body','Head']:
  mat=bpy.data.materials.get(part)
  if mat:
   for n in mat.node_tree.nodes:
    if n.type=='TEX_IMAGE' and n.image:
     filename=('gym-'+d.get('gymPalette','study')+'-Body-' if part=='Body' and d.get('gym') else 'skin-'+part+'-')+str(a['tone'])+'.png'
     n.image=bpy.data.images.load(os.path.join(out,filename),check_existing=True)
 if d['top']!='#ffffff':
  for name,hexcolor in [('MariemeSalonTop',d['top']),('FatouMarketTop',d['top']),('MariemeSalonTrousers',d['bottom']),('FatouFittedBelt',d['trim']),('Fatou_HeadwrapFabric',d['top']),('Fatou_WrapFoldFabric',d['top']),('Fatou_WrapKnotFabric',d['top'])]:
   mat=bpy.data.materials.get(name)
   if mat:
    bs=next((n for n in mat.node_tree.nodes if n.type=='BSDF_PRINCIPLED'),None)
    if bs:
     rgb=tuple((int(hexcolor[i:i+2],16)/255)**2.2 for i in (1,3,5));bs.inputs['Base Color'].default_value=(*rgb,1)
 s=bpy.context.scene;s.world=bpy.data.worlds.new('World');s.world.color=(.18,.18,.18);s.render.engine='BLENDER_EEVEE';s.render.resolution_x=450;s.render.resolution_y=700;s.render.resolution_percentage=100
 cam=bpy.data.objects.new('Camera',bpy.data.cameras.new('Camera'));s.collection.objects.link(cam);s.camera=cam;cam.data.type='ORTHO';cam.data.ortho_scale=1.95;cam.location=(1,-5,1.2);cam.rotation_euler=(Vector((0,0,.85))-cam.location).to_track_quat('-Z','Y').to_euler()
 for pos in [(-3,-4,4),(3,-1,4)]:
  light=bpy.data.lights.new('Soft','AREA');light.energy=350;light.size=4;o=bpy.data.objects.new('Soft',light);s.collection.objects.link(o);o.location=pos;o.rotation_euler=(Vector((0,0,.9))-o.location).to_track_quat('-Z','Y').to_euler()
 s.render.filepath=os.path.join(out,'npc-study-'+entry['id']+'.png');bpy.ops.render.render(write_still=True)
