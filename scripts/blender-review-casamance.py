"""Reconnect supplied textures and review separate source characters; no game edits."""
import bpy,os,json,shutil,math,bmesh
from mathutils import Vector
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT=os.path.join(ROOT,'art/characters/casamance-intake')
SUPPLIED='C:/Users/ISH/Downloads/DK LIFE'

def main():
 bpy.ops.wm.open_mainfile(filepath=os.path.join(OUT,'casamance-inspected.blend'))
 shutil.copy2(os.path.join(SUPPLIED,'license.txt'),os.path.join(OUT,'license.txt'))
 shutil.copytree(os.path.join(SUPPLIED,'textures'),os.path.join(OUT,'textures'),dirs_exist_ok=True)
 mapping={'faceM_casamance':'faceM_casamance_baseColor.png','faceF_casamance':'faceF_casamance_baseColor.png','faceF_isthmid':'faceF_casamance_baseColor.png','scalpF_casamance':'scalpF_casamance_baseColor.png','scalpM-black_alt':'kinky_hair_scalp_black_skin.png','tank top black':'tank_top_black_baseColor.png','joggers bpants':'jogger_pants_diffuse_black.png','sports fit female':'sports_fit_female_baseColor.png','BFEMALE HAIR LONG MIDDLE PARTED black':'BFEMALE_HAIR_LONG_MIDDLE_PARTED_black_baseColor.png'}
 for name,filename in mapping.items():
  if name=='joggers bpants':filename='tank_top_black_baseColor.png'
  if name=='scalpM-black_alt':filename='scalpF_casamance_baseColor.png'
  if name=='faceF_isthmid':continue
  mat=bpy.data.materials.get(name)
  if not mat:continue
  bsdf=next(n for n in mat.node_tree.nodes if n.type=='BSDF_PRINCIPLED')
  tex=mat.node_tree.nodes.new('ShaderNodeTexImage');tex.image=bpy.data.images.load(os.path.join(OUT,'textures',filename),check_existing=True);tex.image.pack()
  coord=mat.node_tree.nodes.new('ShaderNodeTexCoord');flip=mat.node_tree.nodes.new('ShaderNodeVectorMath');flip.operation='MULTIPLY_ADD';flip.inputs[1].default_value=(1,-1,1);flip.inputs[2].default_value=(0,1,0)
  mat.node_tree.links.new(coord.outputs['UV'],flip.inputs[0]);mat.node_tree.links.new(flip.outputs['Vector'],tex.inputs['Vector'])
  mat.node_tree.links.new(tex.outputs['Color'],bsdf.inputs['Base Color']);bsdf.inputs['Metallic'].default_value=0;bsdf.inputs['Roughness'].default_value=.85
  if 'HAIR' in name:mat.node_tree.links.new(tex.outputs['Alpha'],bsdf.inputs['Alpha'])
 rigs=[o for o in bpy.data.objects if o.type=='ARMATURE'];meshes=[o for o in bpy.data.objects if o.type=='MESH']
 for rig in rigs:
  rig.animation_data_clear();rig.data.pose_position='REST'
  for bone in rig.pose.bones:bone.matrix_basis.identity()
 bpy.context.view_layer.update()
 groups={rig.name:[o for o in meshes if any(m.type=='ARMATURE' and m.object==rig for m in o.modifiers) or rig.name=='Armature' and not any(m.type=='ARMATURE' for m in o.modifiers)] for rig in rigs}
 scene=bpy.context.scene;scene.render.engine='BLENDER_EEVEE';scene.eevee.taa_render_samples=48
 scene.render.resolution_x=620;scene.render.resolution_y=760;scene.render.resolution_percentage=100;scene.world.color=(.15,.15,.15);scene.view_settings.view_transform='AgX'
 camera_data=bpy.data.cameras.new('Casamance review camera');camera_data.type='ORTHO';camera=bpy.data.objects.new(camera_data.name,camera_data);scene.collection.objects.link(camera);scene.camera=camera
 for name,position,power in [('Key',(-3,-4,4),420),('Fill',(3,-2,2.5),220),('Rim',(1,3,3),250)]:
  data=bpy.data.lights.new('Casamance '+name,'AREA');data.energy=power;data.size=3;obj=bpy.data.objects.new(data.name,data);scene.collection.objects.link(obj);obj.location=position;obj.rotation_euler=(Vector((0,0,1))-obj.location).to_track_quat('-Z','Y').to_euler()
 def render(filename,target,offset,scale):
  camera_data.ortho_scale=scale;target=Vector(target);camera.location=target+Vector(offset);camera.rotation_euler=(target-camera.location).to_track_quat('-Z','Y').to_euler();scene.render.filepath=os.path.join(OUT,filename+'.png');bpy.ops.render.render(write_still=True)
 review={}
 for rig in rigs:
  own=groups[rig.name];label='female' if rig.name.endswith('.F') else 'male'
  for o in meshes:o.hide_render=o not in own
  head=next(o for o in own if o.name.startswith('face-'));bpy.context.view_layer.update()
  points=[head.matrix_world@Vector(p) for p in head.bound_box];center=sum(points,Vector())/len(points)
  for view,offset in [('front',(0,-4,0)),('side',(4,0,0)),('back',(0,4,0)),('three-quarter',(2,-4,0))]:
   render(label+'-'+view,(center.x,0,.94),offset,2.15)
   render(label+'-head-'+view,center,offset,.42)
  hair=[o for o in own if 'hair' in o.name.lower()]
  for o in hair:o.hide_render=True
  render(label+'-head-no-hair',center,(2,-4,0),.42)
  # Inspect the actual facial shell, independently of painted shadow detail.
  clay=bpy.data.materials.new('Casamance audit clay '+label);bsdf=clay.node_tree.nodes.get('Principled BSDF');bsdf.inputs['Base Color'].default_value=(.32,.32,.32,1);bsdf.inputs['Roughness'].default_value=.9
  scene.view_layers[0].material_override=clay
  render(label+'-head-clay',center,(2,-4,0),.42);scene.view_layers[0].material_override=None
  used_names={o.vertex_groups[g.group].name for o in own for v in o.data.vertices for g in v.groups if g.weight>1e-6}
  for o in own:o.data.calc_loop_triangles()
  review[label]={'rig':rig.name,'meshNames':[o.name for o in own],'triangles':sum(len(o.data.loop_triangles) for o in own),'weightedBoneNames':sorted(used_names),'bones':len(rig.data.bones),'separateHairMeshes':[o.name for o in hair]}
 # Verify a derivative male rig connection without changing any supplied file.
 rig_checks={}
 for rig in rigs:
  own=groups[rig.name];label='female' if rig.name.endswith('.F') else 'male'
  before={o.name:[o.matrix_world@v.co for v in o.evaluated_get(bpy.context.evaluated_depsgraph_get()).data.vertices] for o in own}
  added=[]
  for obj in own:
   if not any(m.type=='ARMATURE' for m in obj.modifiers):
    modifier=obj.modifiers.new('Intake test native rig connection','ARMATURE');modifier.object=rig;added.append(obj.name)
  bpy.context.view_layer.update();deps=bpy.context.evaluated_depsgraph_get();drift=0
  for obj in own:
   ev=obj.evaluated_get(deps)
   drift=max(drift,max(((ev.matrix_world@v.co-before[obj.name][v.index]).length for v in ev.data.vertices),default=0))
  action=next(a for a in bpy.data.actions if a.name.startswith(rig.name+'|') and a.name.endswith('look around idle bored fix'))
  ad=rig.animation_data_create();ad.action=action;ad.action_slot=ad.action_suitable_slots[0];rig.data.pose_position='POSE'
  for obj in meshes:obj.hide_render=obj not in own
  maximum=0;finite=True;head=next(o for o in own if o.name.startswith('face-'))
  points=[head.matrix_world@Vector(p) for p in head.bound_box];center=sum(points,Vector())/len(points)
  for fraction in [.15,.5,.85]:
   frame=action.frame_range[0]+fraction*(action.frame_range[1]-action.frame_range[0]);scene.frame_set(int(frame),subframe=frame%1);bpy.context.view_layer.update();deps=bpy.context.evaluated_depsgraph_get()
   for obj in own:
    ev=obj.evaluated_get(deps)
    for v in ev.data.vertices:
     p=ev.matrix_world@v.co;finite=finite and all(math.isfinite(c) for c in p);maximum=max(maximum,(p-before[obj.name][v.index]).length)
   render(label+'-idle-'+str(round(fraction*100)),center,(1,-4,0),.46)
  rig_checks[label]={'addedNativeRigConnections':added,'restDriftMeters':drift,'sampledAction':action.name,'sampledFrames':3,'finiteVertices':finite,'maximumVertexMovementMeters':maximum}
  ad.action=None;rig.data.pose_position='REST'
  for bone in rig.pose.bones:bone.matrix_basis.identity()
 scene.frame_set(1)
 for o in meshes:o.hide_render=False
 render('both-front',(0,0,.94),(0,-4,0),2.75)
 # An albedo-only comparison reveals painted lighting separately from mesh form.
 links=[]
 for mat in bpy.data.materials:
  if not mat.node_tree:continue
  output=next((n for n in mat.node_tree.nodes if n.type=='OUTPUT_MATERIAL' and n.is_active_output),None)
  bsdf=next((n for n in mat.node_tree.nodes if n.type=='BSDF_PRINCIPLED'),None)
  if not output or not bsdf:continue
  source=output.inputs['Surface'].links[0].from_socket if output.inputs['Surface'].links else None
  emission=mat.node_tree.nodes.new('ShaderNodeEmission');emission.inputs['Color'].default_value=bsdf.inputs['Base Color'].default_value
  if bsdf.inputs['Base Color'].links:mat.node_tree.links.new(bsdf.inputs['Base Color'].links[0].from_socket,emission.inputs['Color'])
  links.append((mat,output,source,emission));mat.node_tree.links.new(emission.outputs[0],output.inputs['Surface'])
 render('both-albedo',(0,0,.94),(0,-4,0),2.75)
 for mat,output,source,emission in links:
  mat.node_tree.nodes.remove(emission)
  if source:mat.node_tree.links.new(source,output.inputs['Surface'])
 review['rigConnectionChecks']=rig_checks
 with open(os.path.join(OUT,'review.json'),'w') as f:json.dump(review,f,indent=2)
 bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT,'casamance-textured-review.blend'))
 print('RESULT '+json.dumps({'characters':{k:{'meshes':len(v['meshNames']),'triangles':v['triangles'],'bones':v['bones'],'weightedBones':len(v['weightedBoneNames']),'separateHair':v['separateHairMeshes']} for k,v in review.items() if k!='rigConnectionChecks'},'rigChecks':rig_checks}))

if __name__=='__main__':main()
