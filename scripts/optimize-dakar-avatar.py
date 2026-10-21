"""Run with isolated Blender background; preserve the supplied FBX and rig."""
import bpy, json, math, os, struct, time
from pathlib import Path
from mathutils import Vector

started=time.time()
ROOT=Path(__file__).resolve().parents[1]
SOURCE=ROOT/'public/avatars/Ch03_nonPBR.fbx'
OUTPUT=ROOT/'public/avatars/dakar-player-browser.glb'
REPORT=ROOT/'artifacts/dakar-city/avatar-optimization.json'
REQUIRED=['mixamorig'+name for name in ['Hips','Head','LeftArm','RightArm','LeftUpLeg','RightUpLeg']]

def bounds(objects):
    points=[o.matrix_world@Vector(corner) for o in objects if o.type=='MESH' for corner in o.bound_box]
    low=[min(p[i] for p in points) for i in range(3)]
    high=[max(p[i] for p in points) for i in range(3)]
    return {'min':low,'max':high,'size':[high[i]-low[i] for i in range(3)]}

def triangles(objects):
    total=0
    for obj in objects:
        if obj.type=='MESH':obj.data.calc_loop_triangles();total+=len(obj.data.loop_triangles)
    return total

bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
bpy.ops.import_scene.fbx(filepath=str(SOURCE),use_anim=False)
objects=list(bpy.context.scene.objects)
source_bounds=bounds(objects)
source_tris=triangles(objects)
armatures=[o for o in objects if o.type=='ARMATURE']
assert len(armatures)==1,'Expected one supplied humanoid armature'
armature=armatures[0]
original_bones=[b.name for b in armature.data.bones]
# FBXLoader strips ':' through THREE.PropertyBinding.sanitizeNodeName. Make
# that same stable lookup explicit rather than depending on each GLTF loader.
bone_renames={name:name.replace(':','') for name in original_bones}
for obj in objects:
    if obj.type=='MESH':
        for vg in obj.vertex_groups:
            if vg.name in bone_renames:vg.name=bone_renames[vg.name]
for bone in armature.data.bones:bone.name=bone_renames[bone.name]
assert all(armature.data.bones.get(name) for name in REQUIRED),'Required pose bones missing'

images=[]
for image in bpy.data.images:
    if image.type!='IMAGE' or image.size[0]==0:continue
    before=list(image.size)
    scale=min(1,1024/max(before))
    if scale<1:image.scale(max(1,round(before[0]*scale)),max(1,round(before[1]*scale)))
    # Repack the resized pixels, not the original embedded 4K file bytes.
    image.pack()
    images.append({'name':image.name,'before':before,'after':list(image.size)})

for material in bpy.data.materials:
    if not material.use_nodes:continue
    for node in material.node_tree.nodes:
        if node.type=='BSDF_PRINCIPLED':
            node.inputs['Metallic'].default_value=0
            node.inputs['Roughness'].default_value=.78

# Keep rig transforms intact underneath a single normalization root. Blender
# uses Z-up; GLB exporter maps this to Y-up and retains source forward facing.
normalizer=bpy.data.objects.new('Dakar_Player_1_8m',None);bpy.context.collection.objects.link(normalizer)
for obj in objects:
    if obj.parent is None:
        world=obj.matrix_world.copy();obj.parent=normalizer;obj.matrix_world=world
height=source_bounds['size'][2]
assert .5<height<300,'Invalid imported character height'
factor=1.8/height
normalizer.scale=(factor,factor,factor)
normalizer.location=(-(source_bounds['min'][0]+source_bounds['max'][0])*factor/2,-(source_bounds['min'][1]+source_bounds['max'][1])*factor/2,-source_bounds['min'][2]*factor)
bpy.context.view_layer.update()
normalized_bounds=bounds(objects)
assert abs(normalized_bounds['size'][2]-1.8)<.001,'Normalization failed'

bpy.ops.export_scene.gltf(filepath=str(OUTPUT),export_format='GLB',export_yup=True,export_animations=False,export_skins=True,export_texcoords=True,export_normals=True,export_materials='EXPORT',export_image_format='AUTO')
raw=OUTPUT.read_bytes();assert raw[:4]==b'glTF'
json_length=struct.unpack_from('<I',raw,12)[0]
gltf=json.loads(raw[20:20+json_length])
nodes=gltf.get('nodes',[])
names=[n.get('name','') for n in nodes]
assert all(name in names for name in REQUIRED),'Export lost pose bone names'
assert len(gltf.get('skins',[]))==1,'Export lost skin'
joints=len(gltf['skins'][0]['joints'])
assert joints>=len(original_bones),'Export lost skeleton joints'
export_tris=sum(gltf['accessors'][p['indices']]['count']//3 for mesh in gltf['meshes'] for p in mesh['primitives'])
assert export_tris==source_tris,'No geometry decimation allowed'
for mesh in gltf['meshes']:
    for primitive in mesh['primitives']:
        assert all(key in primitive['attributes'] for key in ['JOINTS_0','WEIGHTS_0','TEXCOORD_0']),'Export lost skin weights or UVs'

materials=[{'name':m.get('name'),'baseColorTexture':'baseColorTexture' in m.get('pbrMetallicRoughness',{}),'normalTexture':'normalTexture' in m,'extensions':list(m.get('extensions',{}))} for m in gltf.get('materials',[])]
assert any(m['baseColorTexture'] for m in materials),'Export lost diffuse texture'
assert any(m['normalTexture'] for m in materials),'Export lost normal texture'

# Round trip through GLB importer validates exported skeleton and world scale.
bpy.ops.object.select_all(action='SELECT');bpy.ops.object.delete(use_global=False)
bpy.ops.import_scene.gltf(filepath=str(OUTPUT))
bpy.context.view_layer.update()
roundtrip=bounds(bpy.context.scene.objects)
assert abs(roundtrip['size'][2]-1.8)<.005,'Roundtrip world height changed'
assert abs(roundtrip['min'][2])<.005,'Roundtrip no longer rests on ground'
report={'source':str(SOURCE.relative_to(ROOT)),'output':str(OUTPUT.relative_to(ROOT)),'sourceBytes':SOURCE.stat().st_size,'outputBytes':OUTPUT.stat().st_size,'sourceTriangles':source_tris,'outputTriangles':export_tris,'sourceBoneCount':len(original_bones),'exportJointCount':joints,'requiredBoneNames':REQUIRED,'blenderVersion':bpy.app.version_string,'sourceBoundsBlenderZUp':source_bounds,'normalizedBoundsBlenderZUp':normalized_bounds,'roundtripBoundsBlenderZUp':roundtrip,'images':images,'materials':materials,'exportedEmbeddedImages':len(gltf.get('images',[])),'exportAnimations':False,'orientation':'Y-up in glTF; original FBX forward preserved (+Z in Three.js)','seconds':time.time()-started}
REPORT.parent.mkdir(parents=True,exist_ok=True);REPORT.write_text(json.dumps(report,indent=2)+'\n')
print('DAKAR_AVATAR_OPTIMIZATION '+json.dumps(report))
