"""Inspect supplied male GLBs without altering their geometry or source files."""
import bpy, os, json, hashlib, math, bmesh
from mathutils import Vector

ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SOURCE=os.path.join(ROOT,'art','characters','male-source')
OUT=os.path.join(ROOT,'art','characters','male-intake-review')
FILES={
    'textured':'Meshy_AI_stylized_male_charact_1025053105_texture.glb',
    'rigged':'Meshy_AI_stylized_male_rigged_All_Animations.glb',
    'sculpt':'Meshy_AI_stylized_male_charact_1025053030_generate.glb',
}

def bounds(objects):
    bpy.context.view_layer.update()
    points=[];dg=bpy.context.evaluated_depsgraph_get()
    for obj in objects:
        if obj.type=='MESH':
            ev=obj.evaluated_get(dg)
            points.extend(ev.matrix_world@Vector(p) for p in ev.bound_box)
    return [min(p[i] for p in points) for i in range(3)], [max(p[i] for p in points) for i in range(3)]

def main():
    os.makedirs(OUT,exist_ok=True)
    bpy.data.objects.remove(bpy.data.objects.get('Cube'),do_unlink=True)
    for obj in list(bpy.data.objects):
        if obj.type in {'LIGHT','CAMERA'}:bpy.data.objects.remove(obj,do_unlink=True)
    groups={};report={'blender':bpy.app.version_string,'sources':{},'edits':'none; intake and presentation only'}
    for role,name in FILES.items():
        path=os.path.join(SOURCE,name);digest=hashlib.sha256(open(path,'rb').read()).hexdigest()
        before=set(bpy.data.objects);bpy.ops.import_scene.gltf(filepath=path)
        objects=[o for o in bpy.data.objects if o not in before]
        coll=bpy.data.collections.new('Male_'+role);bpy.context.scene.collection.children.link(coll)
        for obj in objects:
            for old in list(obj.users_collection):old.objects.unlink(obj)
            coll.objects.link(obj);obj['dakar_male_source']=role
        rigs=[o for o in objects if o.type=='ARMATURE']
        shapes={p.custom_shape for rig in rigs for p in rig.pose.bones if p.custom_shape}
        for shape in shapes:shape.hide_render=True;shape.hide_set(True)
        meshes=[o for o in objects if o.type=='MESH' and o not in shapes]
        for rig in rigs:rig.data.pose_position='REST'
        lo,hi=bounds(meshes)
        entry={'file':name,'sha256':digest,'bounds':{'min':lo,'max':hi},'meshes':[],'rigs':[]}
        for mesh in meshes:
            mesh.data.calc_loop_triangles()
            bm=bmesh.new();bm.from_mesh(mesh.data)
            entry['meshes'].append({'name':mesh.name,'vertices':len(mesh.data.vertices),'triangles':len(mesh.data.loop_triangles),
              'materials':[m.name for m in mesh.data.materials], 'shapeKeys':len(mesh.data.shape_keys.key_blocks) if mesh.data.shape_keys else 0,
              'boundaryEdges':sum(e.is_boundary for e in bm.edges),'nonManifoldEdges':sum(not e.is_manifold for e in bm.edges),
              'unweighted':sum(not any(g.weight>0 for g in v.groups) for v in mesh.data.vertices) if rigs else None,
              'maxInfluences':max((sum(g.weight>1e-6 for g in v.groups) for v in mesh.data.vertices),default=0),
              'maxWeightSumError':max((abs(sum(g.weight for g in v.groups)-1) for v in mesh.data.vertices),default=0) if rigs else None})
            # UV-split export vertices are not physical holes. Audit a temporary
            # welded BMesh too, without editing the source mesh or skinning.
            bmesh.ops.remove_doubles(bm,verts=list(bm.verts),dist=1e-5)
            entry['meshes'][-1]['virtualWeldBoundaryEdges']=sum(e.is_boundary for e in bm.edges)
            entry['meshes'][-1]['virtualWeldNonManifoldEdges']=sum(not e.is_manifold for e in bm.edges)
            bm.free()
        for rig in rigs:
            entry['rigs'].append({'name':rig.name,'bones':[b.name for b in rig.data.bones],
                'fingerBones':[b.name for b in rig.data.bones if any(s in b.name.lower() for s in ['thumb','index','middle','ring','pinky'])]})
        groups[role]=(coll,objects,meshes,rigs);report['sources'][role]=entry
        coll.hide_render=role!='rigged';coll.hide_viewport=role!='rigged'
    report['images']=[{'name':im.name,'size':list(im.size)} for im in bpy.data.images if im.type=='IMAGE']
    report['actions']=[{'name':a.name,'range':list(a.frame_range),'slots':len(a.slots)} for a in bpy.data.actions]
    for a in bpy.data.actions:a.use_fake_user=True
    scene=bpy.context.scene;scene.render.engine='BLENDER_EEVEE';scene.eevee.taa_render_samples=32
    scene.render.resolution_x=540;scene.render.resolution_y=720;scene.render.resolution_percentage=100
    scene.world.color=(.12,.12,.12);scene.view_settings.view_transform='AgX'
    rig=groups['rigged'][3][0];meshes=groups['rigged'][2]
    ad=rig.animation_data_create()
    for track in ad.nla_tracks:track.mute=True
    ad.action=None;rig.data.pose_position='REST'
    lo,hi=bounds(meshes);center=Vector(((lo[0]+hi[0])/2,(lo[1]+hi[1])/2,(lo[2]+hi[2])/2))
    height=hi[2]-lo[2];print('MEASURED_RIG_BOUNDS',lo,hi,flush=True)
    assert math.isfinite(height) and height>0
    # Keep imported transforms untouched. Camera/light framing uses measured
    # scale; a separate game wrapper will normalize the source to 1.8 metres.
    data=bpy.data.cameras.new('MaleReviewCamera');data.type='ORTHO';data.ortho_scale=height*1.22
    camera=bpy.data.objects.new('MaleReviewCamera',data);scene.collection.objects.link(camera);scene.camera=camera
    def aim(pos,target):
        camera.location=pos;camera.rotation_euler=(target-camera.location).to_track_quat('-Z','Y').to_euler()
    unit=height/1.8
    for name,loc,energy,size in [('MaleKey',(-3,-4,4),430,3),('MaleFill',(3,-2,2.5),230,3),('MaleRim',(1,3,3),320,2)]:
        light=bpy.data.lights.new(name,'AREA');light.energy=energy*unit*unit;light.shape='DISK';light.size=size*unit
        obj=bpy.data.objects.new(name,light);scene.collection.objects.link(obj);obj.location=Vector(loc)*unit
        obj.rotation_euler=(center-obj.location).to_track_quat('-Z','Y').to_euler()
    for name,offset in [('front',(0,-4,0)),('side',(4,0,0)),('back',(0,4,0))]:
        aim(center+Vector(offset)*unit,center);scene.render.filepath=os.path.join(OUT,name+'.png');bpy.ops.render.render(write_still=True)
    data.ortho_scale=height*.31
    head=center+Vector((0,-.02*unit,height*.36));aim(head+Vector((0,-4*unit,0)),head)
    scene.render.filepath=os.path.join(OUT,'head.png');bpy.ops.render.render(write_still=True)
    data.ortho_scale=height*1.22;rig.data.pose_position='POSE'
    for action in bpy.data.actions:
        if action.name not in ['Walking','Running']:continue
        ad.action=action;ad.action_slot=ad.action_suitable_slots[0]
        start,end=action.frame_range
        for fraction in [.25,.5,.75]:
            value=start+(end-start)*fraction;scene.frame_set(int(value),subframe=value-int(value))
            low,high=bounds(meshes);target=Vector(((low[0]+high[0])/2,(low[1]+high[1])/2,(low[2]+high[2])/2))
            assert all(math.isfinite(n) for n in low+high)
            aim(target+Vector((2,-4,.2))*unit,target)
            scene.render.filepath=os.path.join(OUT,action.name.lower()+str(int(fraction*100))+'.png');bpy.ops.render.render(write_still=True)
    ad.action=None;rig.data.pose_position='REST';scene.frame_set(1);aim(center+Vector((0,-4*unit,0)),center)
    for im in bpy.data.images:
        if im.type=='IMAGE':im.pack()
    working=os.path.join(ROOT,'art','characters','male-meshy-intake-v1.blend')
    bpy.ops.wm.save_as_mainfile(filepath=working,copy=True)
    with open(os.path.join(OUT,'audit.json'),'w',encoding='utf8') as f:json.dump(report,f,indent=2)
    print('RESULT',json.dumps({'workingFile':working,'sources':report['sources'],'actions':report['actions'],'images':report['images']}))

if __name__=='__main__':main()
