import bpy,os,bmesh
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath='C:/Users/ISH/Downloads/DK LIFE/Meshy_AI_cornrow_braids_hairst_1028001617_image-to-3d-texture.glb')
o=next(o for o in bpy.data.objects if o.type=='MESH');bpy.context.view_layer.objects.active=o
mod=o.modifiers.new('Preview reduction','DECIMATE');mod.ratio=.012;bpy.ops.object.modifier_apply(modifier=mod.name)
img=next(n.image for n in o.data.materials[0].node_tree.nodes if n.type=='TEX_IMAGE' and n.image)
w,h=img.size;pixels=list(img.pixels);uv=o.data.uv_layers.active.data
bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath('.local-data/vertex-pack/meshy-hair-reduced.blend'))
img.filepath_raw=os.path.abspath('.local-data/vertex-pack/hair-color.png');img.file_format='PNG';img.save()
remove=[]
for p in o.data.polygons:
 c=uv[p.loop_indices[0]].uv;x=int(c.x*w)%w;y=int(c.y*h)%h;i=(y*w+x)*4
 if sum(pixels[i:i+3])/3>.65:remove.append(p.index)
bm=bmesh.new();bm.from_mesh(o.data);bm.faces.ensure_lookup_table();bmesh.ops.delete(bm,geom=[bm.faces[i] for i in remove],context='FACES');bm.to_mesh(o.data);bm.free()
print('HAIR',len(o.data.vertices),len(o.data.polygons),'removed',len(remove))
bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath('.local-data/vertex-pack/meshy-hair-clean.blend'))

