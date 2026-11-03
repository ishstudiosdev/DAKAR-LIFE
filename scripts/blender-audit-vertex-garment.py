import bpy,os
bpy.ops.import_scene.gltf(filepath=os.path.abspath('.local-data/vertex-pack/female-rigged.glb'))
for o in bpy.data.objects:
 if o.type=='MESH':print('OBJECT',o.name,len(o.data.vertices),[m.name for m in o.data.materials], 'shape',len(o.data.shape_keys.key_blocks) if o.data.shape_keys else 0,'parents',o.parent.name if o.parent else '-', 'matrix',str(o.matrix_world))
