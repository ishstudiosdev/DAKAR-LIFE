const assert = require('node:assert/strict');
const fs = require('node:fs');
const load = require('./load-ts.cjs');
const {world3DFoliageLayout, world3DZoneTiles, isLawnColor} = load('lib/world-3d-foliage-layout.ts');
const {buildCity, DISTRICTS, CITY_W, isRoad, isWater, isBeach, entrance, pedestrianWalkable} = load('lib/isometric-world.ts');
const {sidewalkTiles} = load('lib/world-3d-streets.ts');
const bytes = fs.readFileSync('public/models/foliage/outdoor.glb');
assert.equal(bytes.readUInt32LE(0), 0x46546c67);
assert.equal(bytes.readUInt32LE(8), bytes.length);
assert.ok(bytes.length < 4 * 1024 * 1024, 'vegetation bundle stays under 4 MB');
const gltf = JSON.parse(bytes.subarray(20, 20 + bytes.readUInt32LE(12)).toString());
const models = new Set(gltf.nodes.map(n => n.name));
assert.ok(gltf.images.length >= 7);
for (const image of gltf.images) {
  assert.equal(typeof image.bufferView, 'number', 'textures are embedded, never author-machine paths');
  const view = gltf.bufferViews[image.bufferView];
  assert.ok(view.byteOffset + view.byteLength <= gltf.buffers[0].byteLength);
}
for (const mesh of gltf.meshes) {
  const bounds = mesh.primitives.map(p => gltf.accessors[p.attributes.POSITION]);
  assert.ok(Math.abs(Math.min(...bounds.map(a => a.min[1]))) < .00001, 'models rest on the ground, including rotated FBX bushes');
  assert.ok(Math.abs(Math.max(...bounds.map(a => a.max[1])) - 1) < .00001, 'model heights are normalized accurately');
  for (const primitive of mesh.primitives) {
    assert.notEqual(primitive.attributes.TEXCOORD_0, undefined, 'every imported surface has UVs');
  }
}
for (const material of gltf.materials) {
  assert.ok(material.pbrMetallicRoughness.baseColorTexture, 'every material uses its supplied texture');
  if (/Leaves|Flowers/.test(material.name)) assert.equal(material.alphaMode, 'MASK', 'leaf cutouts cast the right silhouettes');
}
assert.equal(isLawnColor('#69c875'), true);
assert.equal(isLawnColor('#ffe4a8'), false);
for (const district of DISTRICTS) {
  const map = buildCity(district.id);
  const before = {solid: [...map.solid], road: [...map.road], crosswalk: [...map.crosswalk]};
  const surfaces = world3DZoneTiles(map);
  assert.equal(new Set(surfaces.map(p => p.y * CITY_W + p.x)).size, surfaces.length, 'ground patches never overlap or z-fight');
  for (const surface of surfaces) assert.ok(!isRoad(map, surface.x, surface.y), 'lawn surfaces never overlap roads');
  const park = DISTRICTS.find(d => d.id === 'centre-ville');
  const parkPath = surfaces.find(p => p.x === park.bounds.x + 34 && p.y === park.bounds.y + 26);
  assert.equal(parkPath.lawn, false, 'the path crossing the lawn has a single paved surface');
  const placements = world3DFoliageLayout(map);
  assert.deepEqual(world3DFoliageLayout(map), placements, 'planting is stable across remounts');
  assert.deepEqual({solid: [...map.solid], road: [...map.road], crosswalk: [...map.crosswalk]}, before, 'planting never changes navigation');
  const trees = placements.filter(p => /Tree/.test(p.model));
  assert.equal(trees.length, DISTRICTS.reduce((n, d) => n + d.trees.length, 0), 'every authored tree is replaced');
  for (const d of DISTRICTS) for (const [x, y, palm] of d.trees) {
    assert.ok(trees.some(p => p.x === x + .5 && p.y === y + .5 && p.model.startsWith(palm ? 'PalmTree' : 'NormalTree')));
  }
  const sidewalk = new Set(sidewalkTiles(map).map(p => p.y * CITY_W + p.x));
  for (const p of placements) {
    assert.ok(models.has(p.model), `model exists in GLB: ${p.model}`);
    assert.ok(Number.isFinite(p.height) && p.height > 0);
    if (/Tree/.test(p.model)) continue;
    const x = Math.floor(p.x), y = Math.floor(p.y);
    assert.ok(!isWater(x, y) && !isBeach(x, y) && !isRoad(map, x, y) && !map.solid[y * CITY_W + x]);
    assert.ok(!sidewalk.has(y * CITY_W + x), 'new undergrowth stays off sidewalks');
    for (const d of DISTRICTS) for (const place of d.places) {
      const door = entrance(place);
      assert.ok(Math.hypot(p.x - door.x - .5, p.y - door.y - .5) > .45, 'entrances remain clear');
    }
  }
  assert.ok(placements.length > trees.length + 100, 'lawns and tree beds receive actual modeled vegetation');
  console.log(`${district.id}: ${trees.length} replacement trees, ${placements.length - trees.length} ground plants; navigation unchanged.`);
}
console.log(`GLB validates: ${gltf.meshes.length} meshes, ${gltf.images.length} embedded images, ${(bytes.length / 1048576).toFixed(2)} MB.`);
