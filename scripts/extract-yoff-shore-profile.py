"""Extract the central descending profile of the supplied Meshy beach in Blender.

Run: blender -b --factory-startup --python-exit-code 1 -P scripts/extract-yoff-shore-profile.py -- SOURCE.glb OUTPUT.json
"""
import bpy, json, sys
from mathutils import Vector

source, output = sys.argv[sys.argv.index('--') + 1:][:2]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=source)
mesh = next(o for o in bpy.context.scene.objects if o.type == 'MESH')
mesh = mesh.evaluated_get(bpy.context.evaluated_depsgraph_get())
inverse = mesh.matrix_world.inverted()
direction = (inverse.to_3x3() @ Vector((0, 0, -1))).normalized()
profile = []
for step in range(33):
    y = .40 - step * (.95 / 32)  # upper beach to lower seabed
    samples = []
    for x in (-.55, -.35, -.15, .05, .25, .45):
        found, location, _, _ = mesh.ray_cast(inverse @ Vector((x, y, 2)), direction)
        if found:
            samples.append((mesh.matrix_world @ location).z)
    if not samples:
        raise RuntimeError(f'No surface found at profile row {step}')
    profile.append(sum(samples) / len(samples))
top, bottom = profile[0], profile[-1]
if top - bottom < .02:
    raise RuntimeError('Source does not have a usable descending slope')
normalized = [max(0, min(1, (top - h) / (top - bottom))) for h in profile]
normalized[0], normalized[-1] = 0, 1
with open(output, 'w', encoding='utf-8') as handle:
    json.dump({'source': 'Meshy_AI_dakar_shoreline_sand__1106123605_image-to-3d-texture.glb', 'profile': [round(v, 4) for v in normalized]}, handle, indent=2)
print('SHORE_PROFILE', json.dumps(normalized))
