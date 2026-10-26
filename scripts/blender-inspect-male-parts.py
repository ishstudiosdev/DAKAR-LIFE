import bpy, json, os
import numpy as np
from mathutils import Vector
ROOT=os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
bpy.ops.import_scene.gltf(filepath=os.path.join(ROOT,'public/avatars/male/meshy-male-rigged-v1.glb'))
rig=next(o for o in bpy.context.scene.objects if o.type=='ARMATURE')
rig.data.pose_position='REST'
mesh=next(o for o in bpy.context.scene.objects if o.type=='MESH' and o.name=='char1')
bpy.context.view_layer.update()
points=np.array([list(mesh.matrix_world@v.co) for v in mesh.data.vertices])
print('MESH_MATRIX',list(map(list,mesh.matrix_world)))
print('BOUNDS',points.min(0).tolist(),points.max(0).tolist())
for bone in rig.data.bones:
 print('BONE',bone.name,list(rig.matrix_world@bone.head_local))
for z in np.arange(1.40,1.81,.02):
 p=points[(points[:,2]>z)&(points[:,2]<z+.02)]
 if len(p): print('SLICE',round(z,3),len(p),p.min(0).tolist(),p.max(0).tolist())
im=next(n.image for mat in mesh.data.materials for n in mat.node_tree.nodes if n.type=='TEX_IMAGE')
im.filepath_raw=os.path.join(ROOT,'art/characters/male-intake-review/source-albedo.png');im.file_format='PNG';im.save()
print('DONE')
