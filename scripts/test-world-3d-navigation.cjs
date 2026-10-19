const assert = require('node:assert/strict');
const load = require('./load-ts.cjs');
const world = load('lib/isometric-world.ts');
const { world3DGroundDestination } = load('lib/world-3d-navigation.ts');

for (const district of world.DISTRICTS) {
  const map = world.buildCity(district.id);
  const point = district.spawn;
  const target = world3DGroundDestination(map, point.x + 0.5 - world.CITY_W / 2, point.y + 0.5 - world.CITY_H / 2);
  assert.deepEqual(target, point, `${district.id} ground click maps to spawn tile`);
}
const map = world.buildCity('sandaga');
assert.equal(world3DGroundDestination(map, -999, -999), null);
assert.equal(world3DGroundDestination(map, NaN, 0), null);
assert.equal(world3DGroundDestination(map, 0, Infinity), null);
const blocked = world.DISTRICTS[0].places[0];
assert.equal(world3DGroundDestination(map, blocked.x + 0.5 - world.CITY_W / 2, blocked.y + 0.5 - world.CITY_H / 2), null, 'building interior is not a walking destination');
console.log('3D ground clicks map to walkable tiles in all six districts.');
