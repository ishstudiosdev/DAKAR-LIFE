const assert = require('node:assert/strict');
const fs = require('node:fs');
const variants = require('../lib/merged-street-assets.json');
const map = require('../public/maps/merged-editor.json');
const placements = map.objects.filter(o => !o.hidden && !o.sourceId.startsWith('village:'));
let sourceBytes = 0, gameBytes = 0, sourceTriangles = 0, gameTriangles = 0;

function inspect(url) {
  const bytes = fs.readFileSync('public' + url);
  assert.equal(bytes.toString('ascii', 0, 4), 'glTF');
  assert.equal(bytes.readUInt32LE(8), bytes.length);
  const gltf = JSON.parse(bytes.subarray(20, 20 + bytes.readUInt32LE(12)));
  const triangles = gltf.meshes.flatMap(mesh => mesh.primitives).reduce((sum, prim) =>
    sum + gltf.accessors[prim.indices ?? prim.attributes.POSITION].count / 3, 0);
  return { gltf, bytes: bytes.length, triangles };
}

for (const [url, variant] of Object.entries(variants)) {
  const count = placements.filter(o => o.assetUrl === url).length;
  assert.ok(count > 0, url);
  const source = inspect(url), game = inspect(variant);
  assert.ok(game.bytes < source.bytes && game.triangles <= source.triangles, variant);
  assert.equal(game.gltf.images?.length ?? 0, source.gltf.images?.length ?? 0, variant);
  assert.equal(game.gltf.materials?.length ?? 0, source.gltf.materials?.length ?? 0, variant);
  if (placements.some(o => o.assetUrl === url && !o.sourceId.startsWith('merged:') && !o.sourceId.startsWith('village:')))
    assert.ok(!game.gltf.extensionsRequired?.includes('EXT_meshopt_compression'), variant);
  sourceBytes += source.bytes; gameBytes += game.bytes;
  sourceTriangles += source.triangles * count; gameTriangles += game.triangles * count;
}
assert.ok(gameBytes < sourceBytes * .24, 'Street model download budget');
assert.ok(gameTriangles < sourceTriangles * .63, 'Placed street model triangle budget');
console.log(JSON.stringify({ models: Object.keys(variants).length, sourceBytes, gameBytes, sourceTriangles, gameTriangles }));
