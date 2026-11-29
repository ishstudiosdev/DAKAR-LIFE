import bpy, bmesh, sys, os, json
from mathutils import Vector

source, directory = sys.argv[sys.argv.index('--')+1:][:2]
os.makedirs(directory, exist_ok=True)
for name, xsign, zsign in [('upper-left',-1,1),('upper-right',1,1),('lower-left',-1,-1),('lower-right',1,-1)]:
    bpy.ops.wm.read_factory_settings(use_empty=True)
    bpy.ops.import_scene.gltf(filepath=source)
    meshes=[o for o in bpy.context.scene.objects if o.type=='MESH']
    for obj in meshes:
        bm=bmesh.new();bm.from_mesh(obj.data)
        rejected=[]
        for face in bm.faces:
            center=obj.matrix_world @ face.calc_center_median()
            if center.x*xsign < 0 or center.z*zsign < 0: rejected.append(face)
        bmesh.ops.delete(bm,geom=rejected,context='FACES')
        bmesh.ops.delete(bm,geom=[v for v in bm.verts if not v.link_faces],context='VERTS')
        bm.to_mesh(obj.data);bm.free();obj.data.update()
    output=os.path.join(directory,'almadies-split-'+name+'.glb')
    count=sum(len(o.data.polygons) for o in meshes)
    bpy.ops.export_scene.gltf(filepath=output,export_format='GLB')
    print('SPLIT '+json.dumps({'name':name,'triangles':count,'path':output}))
