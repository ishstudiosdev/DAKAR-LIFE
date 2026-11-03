import bpy,bmesh,os
bpy.ops.wm.open_mainfile(filepath=os.path.abspath('.local-data/vertex-pack/meshy-hair-reduced.blend'))
o=bpy.data.objects['Mesh_0'];img=bpy.data.images['Image_0'];w,h=img.size;px=list(img.pixels);uv=o.data.uv_layers.active.data
remove=[]
for p in o.data.polygons:
 u=sum(uv[i].uv.x for i in p.loop_indices)/len(p.loop_indices);v=sum(uv[i].uv.y for i in p.loop_indices)/len(p.loop_indices);j=((int(v*h)%h)*w+int(u*w)%w)*4
 if sum(px[j:j+3])/3>.48:remove.append(p.index)
bm=bmesh.new();bm.from_mesh(o.data);bm.faces.ensure_lookup_table();bmesh.ops.delete(bm,geom=[bm.faces[i] for i in remove],context='FACES');bm.to_mesh(o.data);bm.free()
print('Removed',len(remove));bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath('.local-data/vertex-pack/meshy-hair-clean.blend'))
