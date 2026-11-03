import bpy,os,sys
args=sys.argv[sys.argv.index('--')+1:];source,target=args
bpy.ops.wm.read_factory_settings(use_empty=True);bpy.ops.import_scene.gltf(filepath=os.path.abspath(source))
for obj in bpy.data.objects:
 if obj.name=='MeshyCornrows' and obj.type=='MESH':
  for mat in obj.data.materials:
   if mat and mat.use_nodes:
    for node in mat.node_tree.nodes:
     if node.type=='TEX_IMAGE' and node.image:
      img=node.image
      if max(img.size)>1024:
       scale=1024/max(img.size);img.scale(round(img.size[0]*scale),round(img.size[1]*scale));print('RESIZED_HAIR',img.name,img.size[:])
bpy.ops.object.select_all(action='SELECT');bpy.ops.export_scene.gltf(filepath=os.path.abspath(target),export_format='GLB',use_selection=True,export_animations=False,export_morph=False,export_def_bones=False)
print('FILE_BYTES',os.path.getsize(target))
