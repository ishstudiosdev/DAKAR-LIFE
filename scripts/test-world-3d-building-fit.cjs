const assert = require('node:assert/strict');
const THREE = require('three');
const load = require('./load-ts.cjs');
const { fitBuildingToLot } = load('lib/world-3d-building-fit.ts');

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
