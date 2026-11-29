import bpy,bmesh,os
bpy.ops.wm.open_mainfile(filepath=os.path.abspath('.local-data/vertex-pack/meshy-hair-clean.blend'))
o=bpy.data.objects['Mesh_0'];m=o.matrix_world
bm=bmesh.new();bm.from_mesh(o.data)
remove=[f for f in bm.faces if (m@f.calc_center_median()).z<.40 and ((m@f.calc_center_median()).x/.38)**2+((m@f.calc_center_median()).y/.36)**2<1]
bmesh.ops.delete(bm,geom=remove,context='FACES');bm.to_mesh(o.data);bm.free()
for mat in o.data.materials:
 bs=next(n for n in mat.node_tree.nodes if n.type=='BSDF_PRINCIPLED')
 for l in list(bs.inputs['Base Color'].links):mat.node_tree.links.remove(l)
 bs.inputs['Base Color'].default_value=(.012,.009,.007,1);bs.inputs['Roughness'].default_value=.7;bs.inputs['Metallic'].default_value=0
bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath('.local-data/vertex-pack/meshy-hair-clean.blend'))
