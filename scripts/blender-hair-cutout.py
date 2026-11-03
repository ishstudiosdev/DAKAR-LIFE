import bpy,os
bpy.ops.wm.open_mainfile(filepath=os.path.abspath('.local-data/vertex-pack/meshy-hair-reduced.blend'))
o=bpy.data.objects['Mesh_0'];img=bpy.data.images['Image_0'];px=list(img.pixels)
for i in range(0,len(px),4):
 lum=sum(px[i:i+3])/3;px[i+3]=max(0,min(1,(.42-lum)/.18))
 # Keep the braid texture, suppress the pale mannequin/scalp tint.
 for j in range(3):px[i+j]=min(px[i+j],.09)
original=img;img=bpy.data.images.new('Hair RGBA',width=original.size[0],height=original.size[1],alpha=True);img.pixels[:]=px;img.filepath_raw=os.path.abspath('.local-data/vertex-pack/hair-cutout.png');img.file_format='PNG';img.save();img.pack()
mat=o.data.materials[0];bs=next(n for n in mat.node_tree.nodes if n.type=='BSDF_PRINCIPLED');tex=next(n for n in mat.node_tree.nodes if n.type=='TEX_IMAGE' and n.image==original);tex.image=img;mat.node_tree.links.new(tex.outputs['Alpha'],bs.inputs['Alpha']);mat.surface_render_method='DITHERED';bs.inputs['Roughness'].default_value=.85
bpy.ops.wm.save_as_mainfile(filepath=os.path.abspath('.local-data/vertex-pack/meshy-hair-clean.blend'))

