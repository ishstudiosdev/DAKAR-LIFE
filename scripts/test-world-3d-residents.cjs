const assert = require('node:assert/strict');
const load = require('./load-ts.cjs');
const world = load('lib/isometric-world.ts');
const { advanceWorld3DResident } = load('lib/world-3d-residents.ts');

for (const district of world.DISTRICTS) {
  const map = world.buildCity(district.id);
  const start = district.spawn;
  assert.ok(world.pedestrianWalkable(map, start.x, start.y));
  let target = null;
  for (let dy = -7; dy <= 7 && !target; dy++) for (let dx = -7; dx <= 7; dx++) {
    if (Math.abs(dx) + Math.abs(dy) < 3) continue;
    const candidate = { x: start.x + dx, y: start.y + dy };
    if (world.pedestrianWalkable(map, candidate.x, candidate.y) && world.cityPath(map, start, candidate).length)
      { target = candidate; break; }
  }
  assert.ok(target, `${district.id} has a reachable nearby stroll target`);
  const resident = { name: 'Walker', position: { ...start }, path: [], wait: 0, facing: { x: 0, y: 1 } };
  const random = (() => { const values = [0.5 + (target.x - start.x) / 16, 0.5 + (target.y - start.y) / 16]; let index = 0; return () => values[index++ % values.length]; })();
  advanceWorld3DResident(resident, map, 0.1, random);
  assert.ok(resident.path.length, `${district.id} resident finds a stroll`);
  const route = resident.path.map((point) => ({ ...point }));
  for (let i = 0; i < 120 && resident.path.length; i++) {
    advanceWorld3DResident(resident, map, 0.1, random);
    assert.ok(world.pedestrianWalkable(map, Math.round(resident.position.x), Math.round(resident.position.y)), `${district.id} stroll stays walkable`);
  }
  assert.equal(resident.path.length, 0, `${district.id} resident finishes the stroll`);
  assert.deepEqual(resident.position, route.at(-1));
  assert.ok(resident.wait >= 1.5, 'resident rests between strolls');
}
console.log('3D residents stroll on safe routes in all six districts.');
