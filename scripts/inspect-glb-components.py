import bpy, bmesh, sys, json
from mathutils import Vector

path=sys.argv[sys.argv.index('--')+1]
bpy.ops.import_scene.gltf(filepath=path)
for ob in (o for o in bpy.context.scene.objects if o.type=='MESH'):
    mesh=ob.data
    bm=bmesh.new();bm.from_mesh(mesh)
    bmesh.ops.remove_doubles(bm,verts=list(bm.verts),dist=0.00001)
    bm.to_mesh(mesh);bm.free()
    parent=list(range(len(mesh.vertices)))
    def find(i):
        while parent[i]!=i:
            parent[i]=parent[parent[i]]
            i=parent[i]
        return i
    for e in mesh.edges:
        a,b=e.vertices
        a,b=find(a),find(b)
        if a!=b: parent[b]=a
    groups={}
    for v in mesh.vertices:
        k=find(v.index)
        if k not in groups: groups[k]=[]
        groups[k].append(ob.matrix_world @ v.co)
    out=[]
    for vs in groups.values():
        if len(vs)<100:continue
        out.append({'vertices':len(vs),'min':[round(min(v[i] for v in vs),3) for i in range(3)],'max':[round(max(v[i] for v in vs),3) for i in range(3)]})
    print('COMPONENTS '+json.dumps(sorted(out,key=lambda x:-x['vertices'])[:40]))
