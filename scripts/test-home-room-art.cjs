const assert = require('node:assert/strict');
const path = require('node:path');
const THREE = require('three');
const load = require('./load-ts.cjs');
const { createMaterialLibrary, dispose } = require('./export-dakar-furniture.cjs');
const root = path.resolve(__dirname, '..');
const { addHomeRoomArt } = load(path.join(root, 'lib/home-room-art.ts'));
const { home3DPlan, home3DBuiltIns, home3DWallSegments } = load(path.join(root, 'lib/home-3d-plan.ts'));
const { homeTheme } = load(path.join(root, 'lib/home-theme.ts'));
const parent = new THREE.Group();
const library = createMaterialLibrary();
library.furnitureMaterial = library.material;
const rooms = home3DPlan('Appartement');
const result = addHomeRoomArt(parent, library, rooms, homeTheme('Appartement'));
assert.equal(result.walls.length, home3DWallSegments(rooms).length);
assert.ok(result.decorCount >= 18);
const pickIds = new Set(result.pickMeshes.map(mesh => mesh.userData.homeObjectId));
for (const id of ['bed', 'shower', ...home3DBuiltIns(rooms).map((_, i) => `built-in-${i}`)]) assert.ok(pickIds.has(id), id);
for (const wall of result.walls) {
  assert.equal(wall.fullHeight, 2.5);
  assert.ok(Math.abs(wall.mesh.scale.y * wall.fullHeight - .62) < 1e-8);
  assert.ok(Math.abs(wall.mesh.position.y - .31) < 1e-8);
}
let meshes = 0;
parent.updateMatrixWorld(true);
parent.traverse(node => {
  if (!(node instanceof THREE.Mesh)) return;
  meshes++;
  const bounds = new THREE.Box3().setFromObject(node);
  for (const v of [...bounds.min.toArray(), ...bounds.max.toArray()]) assert.ok(Number.isFinite(v));
});
const groups = parent.children[0].children.filter(node => node.userData.roomDecor);
assert.equal(groups.length, result.decorCount);
for (const group of groups) {
  const bounds = new THREE.Box3().setFromObject(group);
  // Kitchen is deliberately unfurnished. No decor may extend into its open area.
  assert.ok(!(bounds.max.x > -.5 && bounds.min.z < .5), `${group.name} enters empty kitchen`);
  if (group.userData.homeObjectId === 'bed') {
    assert.ok(bounds.min.x >= -5 && bounds.max.x <= -2);
    assert.ok(bounds.min.z >= -5 && bounds.max.z <= -1);
  }
}
const vanity = groups.find(group => group.userData.furnitureId === 'coastal-basin-vanity');
const soap = groups.find(group => group.userData.furnitureId === 'coastal-soap-dispenser');
assert.ok(vanity && soap);
assert.equal(vanity.rotation.y, Math.PI / 2, 'Vanity faces its west wall mirror');
const ray = new THREE.Raycaster(new THREE.Vector3(soap.position.x, 3, soap.position.z), new THREE.Vector3(0, -1, 0));
const surface = ray.intersectObject(vanity, true)[0];
assert.ok(surface, 'Soap has a counter below it');
assert.ok(Math.abs(surface.point.y - new THREE.Box3().setFromObject(soap).min.y) < 1e-6, 'Soap rests on the authored counter');
assert.ok(groups.some(group => group.userData.furnitureId === 'woven-sand-family-rug'));
dispose(parent);
console.log(`Passed: four furnished room shell, ${result.walls.length} cutaway walls, ${result.decorCount} catalog pieces, ${meshes} meshes, action picks and empty kitchen.`);
