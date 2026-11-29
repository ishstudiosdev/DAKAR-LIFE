"""NPC-only braided nape bun. Keeps every approved scalp/root vertex unchanged.

Mesh braids are appropriate for this stylized mobile game: no runtime strand
simulation or opaque helmet shell. Run against a separate authoring copy.
"""
import bpy
import json
import math
import os
from mathutils import Vector

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT = os.path.join(ROOT, 'art', 'characters', 'marieme-review')

def main():
    assert bpy.app.version >= (5, 2, 0)
    os.makedirs(OUT, exist_ok=True)
    bpy.ops.wm.open_mainfile(filepath=os.path.join(ROOT, 'art', 'characters', 'facial-forms-working.blend'))
    original = bpy.data.objects['Dakar_Cornrows']
    # Later head repair scenes store a triangle-split copy. Recover the original
    # authoring connectivity rather than welding unrelated crossing braids.
    with bpy.data.libraries.load(os.path.join(ROOT,'art','characters','cornrows-working.blend'),link=False) as (src,dst):
        dst.meshes=['CornrowsReferenceMesh']
    mesh = dst.meshes[0]
    mesh.calc_loop_triangles()
    repaired = json.load(open(os.path.join(ROOT, 'public', 'avatars', 'customization', 'head-rebuild.json')))
    raw = repaired['hairPosition']
    assert len(raw) == len(mesh.loop_triangles)*9
    arm = bpy.data.objects['Armature']
    head = arm.matrix_world @ arm.data.bones['mixamorig:Head'].head_local
    # Recover the approved head-local triangle stream as indexed braid geometry.
    points = [Vector((0, 0, 0)) for _ in mesh.vertices]
    counts = [0]*len(points)
    for ti, tri in enumerate(mesh.loop_triangles):
        for corner, vi in enumerate(tri.vertices):
            k=ti*9+corner*3
            points[vi] += Vector((raw[k]*.01, -raw[k+2]*.01, raw[k+1]*.01))+head
            counts[vi] += 1
    points = [p/n for p,n in zip(points, counts)]
    assert len(points) == 19*3*85*3, 'Source braid topology changed; do not guess'
    newpoints = [p.copy() for p in points]
    root_error = 0
    for row in range(19):
        def ids(i):
            return [(row*3+s)*85*3+i*3+j for s in range(3) for j in range(3)]
        path = [sum((points[v] for v in ids(i)), Vector())/9 for i in range(85)]
        target = [p.copy() for p in path]
        start=path[56]
        angle = (row/19)*math.tau + .35
        radius = .035 + .002*math.sin(row*1.9)
        entry=Vector((radius*math.cos(angle), .085, 1.390+radius*math.sin(angle)))
        for i in range(57,85):
            t=(i-56)/28
            if t<.34:
                u=t/.34
                # Smooth gathering from the individually fitted nape rows.
                a=start+Vector((0,.025,-.004))
                b=entry-Vector((0,.022,0))
                target[i]=(1-u)**3*start+3*(1-u)**2*u*a+3*(1-u)*u*u*b+u**3*entry
            else:
                u=(t-.34)/.66
                theta=angle+u*math.pi*1.1
                r=radius*(1-.98*u)
                target[i]=Vector((r*math.cos(theta), .085+.018*math.sin(u*math.pi/2), 1.390+r*math.sin(theta)))
        for i in range(57,85):
            old_tangent=(path[min(84,i+1)]-path[i-1]).normalized()
            new_tangent=(target[min(84,i+1)]-target[i-1]).normalized()
            rotation=old_tangent.rotation_difference(new_tangent)
            for vi in ids(i):
                newpoints[vi]=target[i]+rotation@(points[vi]-path[i])
        for i in range(57):
            root_error=max(root_error,max((newpoints[v]-points[v]).length for v in ids(i)))
    faces=[tuple(p.vertices) for p in mesh.polygons]
    newmesh=bpy.data.meshes.new('Marieme_BraidedNapeBunMesh')
    newmesh.from_pydata(newpoints, [], faces)
    assert not newmesh.validate()
    newmesh.update();newmesh.shade_smooth();newmesh.calc_loop_triangles()
    hair=bpy.data.objects.new('Marieme_BraidedNapeBun',newmesh)
    bpy.context.scene.collection.objects.link(hair)
    hair['agent_task']='marieme_hair'
    newmesh.materials.append(original.data.materials[0].copy())
    original.hide_render=True
    positions=[];normals=[]
    for tri in newmesh.loop_triangles:
        for vi in tri.vertices:
            p=newmesh.vertices[vi].co-head;n=newmesh.vertices[vi].normal
            positions.extend(round(v,6) for v in (p.x*100,p.z*100,-p.y*100))
            normals.extend(round(v,6) for v in (n.x,n.z,-n.y))
    assert root_error<1e-9
    assert len(newmesh.loop_triangles)<35000
    assert all(math.isfinite(x) for x in positions+normals)
    asset={'id':'marieme-braided-nape-bun','position':positions,'normal':normals,
           'triangles':len(newmesh.loop_triangles),'preservedRootRings':57,'rootDisplacementMeters':root_error}
    with open(os.path.join(ROOT,'public','avatars','customization','marieme-hair.json'),'w') as f:
        json.dump(asset,f,separators=(',',':'))
    for ob in list(bpy.data.objects):
        if ob.type=='MESH' and ob.data.shape_keys:
            for key in ob.data.shape_keys.key_blocks: key.value=0
        if ob.name.startswith('Player_Part_') and ob.name not in ['Player_Part_01']:
            ob.hide_render=True
        if ob.type in ['LIGHT','CAMERA']: ob.hide_render=True
    for group,value in [('face','round'),('nose','wide'),('mouth','full'),('eyes','almond')]:
        for ob in list(bpy.data.objects):
            if ob.type=='MESH' and ob.data.shape_keys:
                key=ob.data.shape_keys.key_blocks.get(group+'_'+value)
                if key: key.value=1
    # The NPC's face cage is applied at runtime; match its gentle head-shape
    # displacement here by adding the original hair's same shape-key delta.
    keys=original.data.shape_keys
    if keys:
        for group,value in [('face','round')]:
            key=keys.key_blocks.get(group+'_'+value)
            if key:
                deltas=[Vector() for _ in points]
                for ti,tri in enumerate(mesh.loop_triangles):
                    for corner,vi in enumerate(tri.vertices):
                        k=ti*3+corner
                        deltas[vi]+=key.data[k].co-keys.key_blocks[0].data[k].co
                for i,v in enumerate(newmesh.vertices):
                    if i//3%85<=56: v.co+=deltas[i]/counts[i]
    bpy.context.view_layer.update()
    scene=bpy.context.scene
    scene.render.engine='BLENDER_EEVEE';scene.eevee.taa_render_samples=24
    scene.render.resolution_x=480;scene.render.resolution_y=540;scene.render.resolution_percentage=100
    scene.world.color=(.15,.15,.15)
    for name,loc,energy in [('MariemeKey',(-1,-2,3),150),('MariemeFill',(2,-1,2),100),('MariemeRim',(0,2,2),120)]:
        data=bpy.data.lights.new(name,'AREA');data.energy=energy;data.shape='DISK';data.size=1.5
        ob=bpy.data.objects.new(name,data);scene.collection.objects.link(ob);ob.location=loc
        ob.rotation_euler=(Vector((0,0,1.46))-ob.location).to_track_quat('-Z','Y').to_euler()
    camdata=bpy.data.cameras.new('MariemeHairReviewCamera');camdata.lens=90
    cam=bpy.data.objects.new('MariemeHairReviewCamera',camdata);scene.collection.objects.link(cam);scene.camera=cam
    bpy.ops.wm.save_as_mainfile(filepath=os.path.join(ROOT,'art','characters','marieme-hair-working.blend'),copy=True)
    for view,direction in [('front',(0,-1,.1)),('profile',(1,0,.08)),('back',(0,1,.15)),('rear-threequarter',(.7,1,.25))]:
        target=Vector((0,.025,1.45));cam.location=target+Vector(direction).normalized()*.93
        cam.rotation_euler=(target-cam.location).to_track_quat('-Z','Y').to_euler()
        scene.render.filepath=os.path.join(OUT,'hair-'+view+'.png');bpy.ops.render.render(write_still=True)
    with open(os.path.join(OUT,'hair-audit.json'),'w') as f:
        json.dump({k:v for k,v in asset.items() if k not in ['position','normal']},f,indent=2)
    print('RESULT',json.dumps({'triangles':asset['triangles'],'preservedRootRings':57,'rootError':root_error,'version':bpy.app.version_string}))

if __name__=='__main__': main()
