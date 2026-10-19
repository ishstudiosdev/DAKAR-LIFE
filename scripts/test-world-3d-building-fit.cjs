const assert = require('node:assert/strict');
const THREE = require('three');
const load = require('./load-ts.cjs');
const { fitBuildingToLot } = load('lib/world-3d-building-fit.ts');
const { world3DBuildingStyle } = load('lib/world-3d-building-style.ts');
const { DISTRICTS } = load('lib/isometric-world.ts');

const districtWalls = new Set();
for (const district of DISTRICTS) {
  for (const place of district.places) {
    const style = world3DBuildingStyle(place);
    assert.equal(style.district, district.id, `${place.id} receives its own district identity`);
    for (const value of [style.wall, style.roof, style.trim, style.accent, style.glass])
      assert.ok(/^#[0-9a-f]{6}$/i.test(value), `${district.id} has valid material colors`);
    districtWalls.add(style.wall);
  }
}
assert.equal(districtWalls.size, DISTRICTS.length, 'all six district wall palettes differ');

for (const [width, depth] of [[5, 5], [12, 7], [4, 2]]) {
  const group = new THREE.Group();
  group.position.set(12, 0, -7);
  const body = new THREE.Mesh(new THREE.BoxGeometry(width - 0.2, 3, depth - 0.2));
  const awning = new THREE.Mesh(new THREE.BoxGeometry(width + 0.3, 0.1, 1.6));
  awning.position.set(0, 1.7, depth / 2 + 0.35);
  group.add(body, awning);
  fitBuildingToLot(group, width, depth);
  group.updateWorldMatrix(true, true);
  const bounds = new THREE.Box3().setFromObject(group);
  assert.ok(bounds.min.x >= 12 - width / 2 - 1e-6 && bounds.max.x <= 12 + width / 2 + 1e-6, 'façade fits width');
  assert.ok(bounds.min.z >= -7 - depth / 2 - 1e-6 && bounds.max.z <= -7 + depth / 2 + 1e-6, 'awning fits depth');
  assert.ok(Math.abs((bounds.min.x + bounds.max.x) / 2 - 12) < 1e-6, 'fitted art stays centered on lot x');
  assert.ok(Math.abs((bounds.min.z + bounds.max.z) / 2 + 7) < 1e-6, 'fitted art stays centered on lot z');
  assert.equal(group.scale.y, 1, 'building height is preserved');
}
console.log('3D building walls and projecting details fit their authored lots.');
