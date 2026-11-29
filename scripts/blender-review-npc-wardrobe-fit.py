"""Render an isolated fit study; does not modify any shipped character asset."""
import bpy, bmesh, os, math
from mathutils import Vector
from mathutils.kdtree import KDTree
from mathutils.bvhtree import BVHTree

root = os.path.abspath('.')
out = os.path.join(root, '.local-data', 'vertex-pack')
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=os.path.join(out, 'npc-marieme.glb'))
mat = bpy.data.materials.new('Study apron'); mat.use_nodes = True
mat.node_tree.nodes.get('Principled BSDF').inputs['Base Color'].default_value = (.035, .13, .09, 1)
mat.node_tree.nodes.get('Principled BSDF').inputs['Roughness'].default_value = .85
def make_part(name, vertices, faces):
    mesh = bpy.data.meshes.new(name); mesh.from_pydata(vertices, [], faces); mesh.update()
    bm=bmesh.new(); bm.from_mesh(mesh)
    bmesh.ops.remove_doubles(bm, verts=bm.verts, dist=0.00001)
    bm.to_mesh(mesh); bm.free(); mesh.update()
    ob = bpy.data.objects.new(name, mesh); bpy.context.collection.objects.link(ob); mesh.materials.append(mat)
    for polygon in mesh.polygons: polygon.use_smooth = True
    return ob

# Cut a clean bib directly from the approved top, including interpolated edge
# vertices. This is an unrigged visual fit study, never a production export.
top = bpy.data.objects['MariemeSalonTop']; top.data.calc_loop_triangles()
verts, faces = [], []
def clip(poly, axis, limit, sign):
    result = []
    for a,b in zip(poly,poly[1:]+poly[:1]):
        da = sign*(a[axis]-limit); db = sign*(b[axis]-limit)
        if da >= 0: result.append(a)
        if (da >= 0) != (db >= 0): result.append(a.lerp(b, da/(da-db)))
    return result
for tri in top.data.loop_triangles:
    poly = [top.data.vertices[i].co.copy() for i in tri.vertices]
    for axis,limit,sign in ((0,-.078,1),(0,.078,-1),(2,.99,1),(2,1.24,-1),(1,-.025,-1)):
        if poly: poly=clip(poly,axis,limit,sign)
    if len(poly)<3: continue
    start=len(verts); verts.extend([v + Vector((0,-.008,0)) for v in poly])
    faces.extend((start,start+i,start+i+1) for i in range(1,len(poly)-1))
make_part('Fitted bib study',verts,faces)

# A gently flared cloth panel starts at the waist and curves around the hips.
verts=[]; faces=[]; rows=18; columns=32
for r in range(rows+1):
    t=r/rows; width=.12 + .045*t
    for c in range(columns+1):
        u=2*c/columns-1
        x=width*u; y=-.111+.025*t+.055*u*u + .003*math.cos(u*math.pi*5)*t
        z=.99-.40*t + .008*t*u*u
        verts.append((x,y,z))
for r in range(rows):
    for c in range(columns):
        i=r*(columns+1)+c; faces.append((i,i+1,i+columns+2,i+columns+1))
make_part('Fitted apron study',verts,faces)

# Rounded straps make the garment's construction legible from each angle.
def strap(name, points, thickness):
    curve=bpy.data.curves.new(name,'CURVE'); curve.dimensions='3D'
    curve.resolution_u=16; curve.bevel_depth=thickness; curve.bevel_resolution=3
    spline=curve.splines.new('BEZIER'); spline.bezier_points.add(len(points)-1)
    for point,co in zip(spline.bezier_points,points):
        point.co=co; point.handle_left_type='AUTO'; point.handle_right_type='AUTO'
    obj=bpy.data.objects.new(name,curve); bpy.context.collection.objects.link(obj); obj.data.materials.append(mat)
strap('Neck strap',[(-.064,-.125,1.23),(-.09,-.095,1.30),(-.09,.005,1.37),(0,.08,1.39),(.09,.005,1.37),(.09,-.095,1.30),(.064,-.125,1.23)],.007)
strap('Waist tie',[(-.11,-.09,.99),(-.15,0,.99),(-.12,.095,.99),(0,.125,.99),(.12,.095,.99),(.15,0,.99),(.11,-.09,.99)],.006)

# Bind this isolated study to the existing armature and transfer available
# shape deltas from the nearest body vertices. The result still requires
# visual motion and morph validation before it can be used in the game.
body=bpy.data.objects['MESH - Female Basemesh']; rig=body.parent
tree=KDTree(len(body.data.vertices))
for vertex in body.data.vertices: tree.insert(vertex.co,vertex.index)
tree.balance()
for name in ('Fitted bib study','Fitted apron study','Neck strap','Waist tie'):
    obj=bpy.data.objects[name]
    if obj.type=='CURVE':
        bpy.ops.object.select_all(action='DESELECT'); obj.select_set(True); bpy.context.view_layer.objects.active=obj
        bpy.ops.object.convert(target='MESH'); obj=bpy.context.object
    obj.parent=rig; obj.matrix_world=body.matrix_world.copy()
    for group in body.vertex_groups: obj.vertex_groups.new(name=group.name)
    bindings=[tree.find(v.co)[1] for v in obj.data.vertices]
    # Smooth body shape transfer across nearby surface vertices. A single
    # nearest vertex can jump between opposite legs or across a seam.
    morph_bindings=[]
    for vertex in obj.data.vertices:
        nearby=tree.find_n(vertex.co, 8)
        weighted=[(i,1.0/max(distance,.003)**2) for _,i,distance in nearby]
        total=sum(weight for _,weight in weighted)
        morph_bindings.append([(i,weight/total) for i,weight in weighted])
    for index,source_index in enumerate(bindings):
        for influence in body.data.vertices[source_index].groups:
            if influence.weight>0: obj.vertex_groups[influence.group].add([index],influence.weight,'REPLACE')
    if body.data.shape_keys:
        obj.shape_key_add(name='Basis'); basis=body.data.shape_keys.key_blocks[0]
        for source in list(body.data.shape_keys.key_blocks)[1:]:
            target=obj.shape_key_add(name=source.name,from_mix=False); target.value=source.value
            for index,nearby in enumerate(morph_bindings):
                delta=sum(((source.data[i].co-basis.data[i].co)*weight for i,weight in nearby),Vector())
                target.data[index].co=obj.data.vertices[index].co+delta
    modifier=obj.modifiers.new('Study armature','ARMATURE'); modifier.object=rig
    assert all(sum(g.weight for g in vertex.groups)>.99 for vertex in obj.data.vertices),name
    print('BOUND_STUDY',name,len(bindings),'active morphs', [(key.name, round(key.value,3)) for key in obj.data.shape_keys.key_blocks if key.value])
    for morph in ('Large Torso','Large Hips'):
        key=obj.data.shape_keys.key_blocks.get(morph); ref=obj.data.shape_keys.key_blocks[0]
        if key: print('STUDY_MORPH_DELTA',name,morph,round(max((key.data[i].co-ref.data[i].co).length for i in range(len(bindings))),4))
for ob in bpy.data.objects:
    if ob.name in ('StarterAfro', 'MeshyCornrows', 'MariemeBun'): ob.hide_render = ob.name != 'MeshyCornrows'
scene = bpy.context.scene
scene.render.engine = 'BLENDER_EEVEE'
scene.render.resolution_x, scene.render.resolution_y = 600, 850
scene.world = bpy.data.worlds.new('World'); scene.world.color = (.18, .18, .18)
camera = bpy.data.objects.new('Camera', bpy.data.cameras.new('Camera')); scene.collection.objects.link(camera)
scene.camera = camera; camera.data.type = 'ORTHO'; camera.data.ortho_scale = 1.95
camera.location = (1, -5, 1.2); camera.rotation_euler = (Vector((0, 0, .85)) - camera.location).to_track_quat('-Z', 'Y').to_euler()
for pos in [(-3, -4, 4), (3, -1, 4)]:
    light = bpy.data.lights.new('Soft', 'AREA'); light.energy = 350; light.size = 4
    ob = bpy.data.objects.new('Soft', light); scene.collection.objects.link(ob); ob.location = pos
    ob.rotation_euler = (Vector((0, 0, .9)) - ob.location).to_track_quat('-Z', 'Y').to_euler()
for label, position in [('front',(1,-5,1.2)), ('side',(5,0,1.2)), ('back',(0,5,1.2))]:
    camera.location=position
    camera.rotation_euler=(Vector((0,0,.85))-camera.location).to_track_quat('-Z','Y').to_euler()
    scene.render.filepath = os.path.join(out, 'npc-apron-fitted-'+label+'.png')
    bpy.ops.render.render(write_still=True)
# Inspect a larger body shape with the same morph values on body and garments.
for obj in bpy.data.objects:
    if obj.type=='MESH' and obj.data.shape_keys:
        for name,value in [('Large Torso',.5),('Large Hips',.5)]:
            key=obj.data.shape_keys.key_blocks.get(name)
            if key: key.value=value
camera.location=(1,-5,1.2)
camera.rotation_euler=(Vector((0,0,.85))-camera.location).to_track_quat('-Z','Y').to_euler()
scene.render.filepath=os.path.join(out,'npc-apron-fitted-body-variation.png')
bpy.ops.render.render(write_still=True)
# Compare against the same morphed body without the experimental garment.
for name in ('Fitted bib study','Fitted apron study','Neck strap','Waist tie'):
    bpy.data.objects[name].hide_render=True
scene.render.filepath=os.path.join(out,'npc-apron-reference-body-variation.png')
bpy.ops.render.render(write_still=True)
# Diagnostic only: compare recalculated normals and welded split vertices on
# the existing shirt. Modifier changes stay inside this transient Blender scene.
top.data.normals_split_custom_set([(0,0,0)]*len(top.data.loops))
weld=top.modifiers.new('Study weld','WELD'); weld.merge_threshold=0.00001
bpy.context.view_layer.objects.active=top
bpy.ops.object.modifier_move_to_index(modifier=weld.name,index=0)
scene.render.filepath=os.path.join(out,'npc-shirt-welded-body-variation.png')
bpy.ops.render.render(write_still=True)
# Render the morphed body without the fitted shirt to distinguish defects in
# the source body from defects introduced by the clothing shell.
top.hide_render=True
scene.render.filepath=os.path.join(out,'npc-body-without-shirt-variation.png')
bpy.ops.render.render(write_still=True)

# Separate outer torso: an initial geometric blockout at the larger-body setting.
# This is a fit study, not a rigged or production-ready garment.
outermat=bpy.data.materials.new('Outer torso study'); outermat.use_nodes=True
outermat.node_tree.nodes.get('Principled BSDF').inputs['Base Color'].default_value=(.22,.055,.12,1)
outermat.node_tree.nodes.get('Principled BSDF').inputs['Roughness'].default_value=.85
outerverts=[]; outerfaces=[]; ringcount=16; segments=48
for row in range(ringcount+1):
    t=row/ringcount; z=.935+.40*t
    # Fuller front at the chest and stomach, tapering toward the neckline.
    rx=.157-.055*t + .025*math.sin(t*math.pi)
    ry=.145-.045*t + .025*math.sin(t*math.pi)
    for col in range(segments):
        a=2*math.pi*col/segments
        outerverts.append((rx*math.cos(a),ry*math.sin(a),z))
for row in range(ringcount):
    for col in range(segments):
        a=row*segments+col; b=row*segments+(col+1)%segments
        outerfaces.append((a,b,b+segments,a+segments))
outer=make_part('Independent outer torso blockout',outerverts,outerfaces)
outer.data.materials.clear(); outer.data.materials.append(outermat)
scene.render.filepath=os.path.join(out,'npc-independent-shirt-blockout.png')
bpy.ops.render.render(write_still=True)

# Derive a second shell from the evaluated morphed body rather than a fixed
# ellipse. Local radial samples include the undergarment; angular smoothing
# keeps isolated vertices from creating spikes. This remains a static study.
bpy.context.view_layer.update()
evaluated=body.evaluated_get(bpy.context.evaluated_depsgraph_get()); evaluated_mesh=evaluated.to_mesh()
arm_groups={g.index for g in body.vertex_groups if any(part in g.name for part in ('upper_arm','forearm','hand.'))}
samples=[]
for v in evaluated_mesh.vertices:
    if not (.91 < v.co.z < 1.38 and abs(v.co.x)<.23 and abs(v.co.y)<.25): continue
    arm_weight=sum(g.weight for g in body.data.vertices[v.index].groups if g.group in arm_groups)
    if arm_weight < .25: samples.append(v.co.copy())
fitted=[]
for row in range(ringcount+1):
    z=.935+.40*row/ringcount
    for col in range(segments):
        a=2*math.pi*col/segments; direction=Vector((math.cos(a),math.sin(a)))
        nearby=[]
        for p in samples:
            radius=math.hypot(p.x,p.y)
            if radius>.025 and abs(p.z-z)<.022:
                alignment=(p.x*direction.x+p.y*direction.y)/radius
                if alignment>.97: nearby.append(radius)
        radius=(max(nearby) if nearby else .14)+.012
        fitted.append((direction.x*radius,direction.y*radius,z))
evaluated.to_mesh_clear()
for repeat in range(3):
    smoothed=[]
    for row in range(ringcount+1):
        for col in range(segments):
            i=row*segments+col; p=Vector(fitted[i]); prev=Vector(fitted[row*segments+(col-1)%segments]); nxt=Vector(fitted[row*segments+(col+1)%segments])
            smoothed.append(tuple(p*.5+(prev+nxt)*.25))
    fitted=smoothed
outer.hide_render=True
fittedouter=make_part('Body sampled outer torso study',fitted,outerfaces)
fittedouter.data.materials.clear(); fittedouter.data.materials.append(outermat)
# Project the shoulder-panel interior onto the evaluated body; blend its ends
# toward the torso opening. This is still an unrigged fitting study.
surface=BVHTree.FromObject(body,bpy.context.evaluated_depsgraph_get())
shoulder_panels=[]
for side in (-1,1):
    verts=[]; faces=[]; rows=12; cols=4
    for r in range(rows+1):
        u=r/rows
        for c in range(cols+1):
            v=c/cols; x=side*(.055+.075*v)
            top_ring=[Vector(p) for p in fitted[-segments:]]
            front=min((p for p in top_ring if p.y<0),key=lambda p:abs(p.x-x))
            back=min((p for p in top_ring if p.y>=0),key=lambda p:abs(p.x-x))
            x=front.x*(1-u)+back.x*u
            y=front.y*(1-u)+back.y*u
            hit,normal,face,distance=surface.ray_cast(Vector((x,y,1.43)),Vector((0,0,-1)),.16)
            surface_z=max(1.335,min(1.40,hit.z+.008)) if hit is not None else 1.335
            blend=math.sin(math.pi*u)**.5
            z=1.335*(1-blend)+surface_z*blend
            verts.append((x,y,z))
    # Smooth the projected height in both directions while preserving the
    # torso-joining ends. Avoid visible spikes from isolated ray hits.
    for _ in range(3):
        updated=list(verts)
        for r in range(1,rows):
            for c in range(1,cols):
                i=r*(cols+1)+c
                z=(verts[i][2]*4+verts[i-1][2]+verts[i+1][2]+verts[i-cols-1][2]+verts[i+cols+1][2])/8
                updated[i]=(verts[i][0],verts[i][1],z)
        verts=updated
    # Smoothing can lower the cloth back into the shoulder. Enforce clearance
    # after smoothing, while the two end rows remain aligned to the torso.
    for r in range(1,rows):
        for c in range(cols+1):
            i=r*(cols+1)+c; x,y,z=verts[i]
            hit,normal,face,distance=surface.ray_cast(Vector((x,y,1.43)),Vector((0,0,-1)),.16)
            if hit is not None and hit.z<1.405:
                verts[i]=(x,y,max(z,hit.z+.012))
    for r in range(rows):
        for c in range(cols):
            i=r*(cols+1)+c;faces.append((i,i+1,i+cols+2,i+cols+1))
    panel=make_part('Shoulder panel '+str(side),verts,faces)
    panel.data.materials.clear(); panel.data.materials.append(outermat)
    shoulder_panels.append(panel)
# Join for a single review object; this is not yet a watertight stitched seam.
bpy.ops.object.select_all(action='DESELECT')
fittedouter.select_set(True)
for panel in shoulder_panels: panel.select_set(True)
bpy.context.view_layer.objects.active=fittedouter
bpy.ops.object.join()
bm=bmesh.new();bm.from_mesh(fittedouter.data)
bmesh.ops.remove_doubles(bm,verts=bm.verts,dist=0.00001)
degenerate=[face for face in bm.faces if face.calc_area()<1e-10]
if degenerate: bmesh.ops.delete(bm,geom=degenerate,context='FACES_ONLY')
loose=[edge for edge in bm.edges if not edge.link_faces]
if loose: bmesh.ops.delete(bm,geom=loose,context='EDGES')
print('SHELL_TOPOLOGY', 'vertices',len(bm.verts),'faces',len(bm.faces),
      'boundary_edges',sum(e.is_boundary for e in bm.edges),
      'non_manifold_edges',sum(not e.is_manifold and not e.is_boundary for e in bm.edges),
      'degenerate_faces',sum(f.calc_area()<1e-10 for f in bm.faces))
boundary=[edge for edge in bm.edges if edge.is_boundary]
seen=set(); components=[]; small_loops=[]
for edge in boundary:
    if edge in seen: continue
    stack=[edge]; seen.add(edge); group=[]
    while stack:
        item=stack.pop(); group.append(item)
        for vertex in item.verts:
            for neighbor in vertex.link_edges:
                if neighbor.is_boundary and neighbor not in seen: seen.add(neighbor);stack.append(neighbor)
    points=[v.co for e in group for v in e.verts]
    components.append((len(group),tuple(round(min(p[i] for p in points),3) for i in range(3)),tuple(round(max(p[i] for p in points),3) for i in range(3))))
    if len(group)==3: small_loops.append(group)
print('SHELL_BOUNDARIES', sorted(components,reverse=True))
print('SHELL_TINY_BOUNDARY_LOOPS',len(small_loops))
bm.to_mesh(fittedouter.data);bm.free();fittedouter.data.update()
for label,position in [('front',(1,-5,1.2)),('side',(5,0,1.2)),('back',(0,5,1.2))]:
    camera.location=position
    camera.rotation_euler=(Vector((0,0,.85))-camera.location).to_track_quat('-Z','Y').to_euler()
    scene.render.filepath=os.path.join(out,'npc-sampled-shirt-'+label+'.png')
    bpy.ops.render.render(write_still=True)
# Isolated rig-transfer diagnostic. This shell was built at one morphed body
# setting and cannot yet be exported as a customizable game garment.
fittedouter.parent=rig; fittedouter.matrix_world=body.matrix_world.copy()
for group in body.vertex_groups: fittedouter.vertex_groups.new(name=group.name)
for vertex in fittedouter.data.vertices:
    candidates=tree.find_n(vertex.co,8); weighted={}; total=0
    for _,index,distance in candidates:
        factor=1/max(distance,.003)**2; total+=factor
        for influence in body.data.vertices[index].groups:
            weighted[influence.group]=weighted.get(influence.group,0)+factor*influence.weight
    top=sorted(weighted.items(),key=lambda item:item[1],reverse=True)[:4]
    norm=sum(weight for _,weight in top)
    for group,weight in top:
        if weight>0: fittedouter.vertex_groups[group].add([vertex.index],weight/norm,'REPLACE')
modifier=fittedouter.modifiers.new('Study armature','ARMATURE'); modifier.object=rig
assert all(sum(g.weight for g in v.groups)>.99 for v in fittedouter.data.vertices)
camera.location=(1,-5,1.2);camera.rotation_euler=(Vector((0,0,.85))-camera.location).to_track_quat('-Z','Y').to_euler()
scene.render.filepath=os.path.join(out,'npc-shirt-rig-neutral.png');bpy.ops.render.render(write_still=True)
bone=rig.pose.bones.get('DEF-upper_arm.L')
if bone:
    bone.rotation_mode='XYZ';bone.rotation_euler[1]=.35
    scene.render.filepath=os.path.join(out,'npc-shirt-rig-arm-test.png');bpy.ops.render.render(write_still=True)
    bone.rotation_euler[1]=.9
    camera.location=(5,0,1.2);camera.rotation_euler=(Vector((0,0,.85))-camera.location).to_track_quat('-Z','Y').to_euler()
    scene.render.filepath=os.path.join(out,'npc-shirt-rig-arm-side-test.png');bpy.ops.render.render(write_still=True)
    hair=bpy.data.objects.get('MeshyCornrows')
    if hair: hair.hide_render=True
    camera.data.ortho_scale=.75;camera.location=(3,-2,1.3)
    camera.rotation_euler=(Vector((0,0,1.25))-camera.location).to_track_quat('-Z','Y').to_euler()
    scene.render.filepath=os.path.join(out,'npc-shirt-armhole-closeup.png');bpy.ops.render.render(write_still=True)
    print('SHIRT_RIG_STUDY',bone.name)
else: print('SHIRT_RIG_STUDY missing upper arm bone')
