const assert = require('node:assert/strict');
const load = require('./load-ts.cjs');
const { NEIGHBORHOOD_LAYOUT: layout, neighborhoodWalkable: walkable, neighborhoodPath: route, neighborhoodPropIsSolid: solid } = load('lib/neighborhood-layout.ts');
const { neighborhoodCameraFraction: cameraFraction } = load('lib/neighborhood-layout.ts');
const overlaps = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.z < b.z + b.d && a.z + a.d > b.z;
const contains = (r, p) => p.x >= r.x && p.x <= r.x + r.w && p.z >= r.z && p.z <= r.z + r.d;
const sharedWall = (a, b) => {
  const sharedZ = Math.min(a.z + a.d, b.z + b.d) - Math.max(a.z, b.z);
  const sharedX = Math.min(a.x + a.w, b.x + b.w) - Math.max(a.x, b.x);
  return ((a.x + a.w === b.x || b.x + b.w === a.x) && sharedZ >= 5) || ((a.z + a.d === b.z || b.z + b.d === a.z) && sharedX >= 5);
};
assert.equal(layout.width, 192); assert.equal(layout.depth, 160); assert.equal(layout.blocks.length, 8);
assert.deepEqual(layout.buildings.filter(b => b.enterable).map(b => b.enterable).sort(), ['cafe', 'clothing', 'home', 'market', 'studio']);
const homes = layout.buildings.filter(b => b.use === 'home');
assert.ok(homes.length >= 12);
assert.ok(homes.filter(h => layout.buildings.some(b => b.id !== h.id && sharedWall(h, b))).length / homes.length >= .7, 'most homes share genuine party walls');
for (const id of ['courtyards', 'homes']) {
  const residential = layout.buildings.filter(b => b.blockId === id);
  assert.equal(residential.length, 8, `${id} has two attached four-unit rows`);
  assert.ok(residential.filter(b => b.use === 'shop').length >= 2, `${id} includes corner shops`);
  for (const b of residential) {
    assert.ok(b.w >= 6 && b.w <= 8 && b.d >= 13 && b.d <= 16, 'terraces have human-scaled frontages and depths');
    assert.ok(layout.paths.some(p => p.kind === 'sidewalk' && contains(p, b.entrance)), `${b.id} front door faces a street sidewalk`);
    assert.ok(residential.some(other => other.id !== b.id && other.rowId === b.rowId && sharedWall(b, other)), `${b.id} belongs to an attached row`);
  }
}
for (const rowId of ['market-avenue', 'balcony-avenue']) {
  const shops = layout.buildings.filter(b => b.rowId === rowId).sort((a, b) => a.x - b.x);
  assert.equal(shops.length, 6); assert.ok(shops.every(b => b.use === 'shop' && b.facing === 'south'));
  for (let i = 1; i < shops.length; i++) assert.equal(shops[i - 1].x + shops[i - 1].w, shops[i].x, 'commercial frontage is continuous');
  for (const b of shops) assert.ok(layout.paths.some(p => p.kind === 'sidewalk' && contains(p, b.entrance)), 'shops open directly onto sidewalk');
}
for (const prefix of ['music', 'mosque']) {
  const square = layout.paths.find(p => p.id === `${prefix}-square`);
  assert.ok(square.w * square.d >= 1200, 'community plazas are generous pedestrian spaces');
  assert.ok(!layout.roads.some(r => overlaps(square, r)), 'plaza is pedestrian only');
  const gardens = layout.props.filter(p => p.kind === 'garden' && contains(square, p));
  const statues = layout.props.filter(p => p.kind === 'statue' && contains(square, p));
  assert.ok(gardens.length >= 4 && statues.length >= 1, 'plaza contains garden beds and a landmark statue');
  for (const p of [...gardens, ...statues]) assert.ok(!walkable(p.x + p.w / 2, p.z + p.d / 2), 'planted beds and statue bases have collision');
}
const records = [...layout.blocks, ...layout.roads, ...layout.paths, ...layout.buildings, ...layout.props, ...layout.expansions];
assert.equal(new Set(records.map(r => r.id)).size, records.length, 'stable record identifiers are unique');
for (const r of records.filter(r => 'w' in r)) {
  assert.ok(r.x >= 12 && r.z >= 0 && r.w > 0 && r.d > 0 && r.x + r.w <= 192 && r.z + r.d <= 160, `${r.id} stays inside land bounds`);
}
for (let i = 0; i < layout.buildings.length; i++) {
  const b = layout.buildings[i];
  assert.ok(layout.blocks.some(block => block.id === b.blockId && contains(block, b) && contains(block, { x: b.x + b.w, z: b.z + b.d })), `${b.id} fits its planning block`);
  for (const other of layout.buildings.slice(i + 1)) assert.ok(!overlaps(b, other), `${b.id} does not overlap ${other.id}`);
  for (const reserved of [...layout.roads, ...layout.paths]) assert.ok(!overlaps(b, reserved), `${b.id} clears ${reserved.id}`);
  assert.ok(!contains(b, b.entrance), `${b.id} entrance is outside its body`);
  assert.ok(layout.paths.some(p => contains(p, b.entrance)), `${b.id} entrance connects to pedestrian space`);
  assert.ok(walkable(b.entrance.x, b.entrance.z), `${b.id} entrance has character-radius clearance`);
  if (b.facing === 'north') assert.ok(b.entrance.z < b.z);
  if (b.facing === 'south') assert.ok(b.entrance.z > b.z + b.d);
  if (b.facing === 'west') assert.ok(b.entrance.x < b.x);
  if (b.facing === 'east') assert.ok(b.entrance.x > b.x + b.w);
  const steps = route(layout.spawn, b.entrance);
  assert.ok(steps?.length, `${b.id} reachable from player home`);
  assert.deepEqual(steps[0], layout.spawn); assert.deepEqual(steps.at(-1), b.entrance);
  for (let j = 0; j < steps.length; j++) {
    assert.ok(walkable(steps[j].x, steps[j].z), `${b.id} route point is clear`);
    if (j) {
      const previous = steps[j - 1], current = steps[j];
      const n = Math.ceil(Math.hypot(current.x - previous.x, current.z - previous.z) / 0.1);
      for (let k = 0; k <= n; k++) assert.ok(walkable(previous.x + (current.x - previous.x) * k / Math.max(1, n), previous.z + (current.z - previous.z) * k / Math.max(1, n)), `${b.id} route segment is clear`);
    }
  }
}
for (const p of layout.props.filter(solid)) for (const b of layout.buildings) assert.ok(!overlaps(p, b), `${p.id} does not intersect ${b.id}`);
for (const c of layout.paths.filter(p => p.kind === 'crossing')) {
  assert.equal(c.z, 70); assert.equal(c.d, 8);
  assert.ok(layout.paths.some(p => p.kind === 'sidewalk' && contains(p, { x: c.x + 2, z: c.z })));
  assert.ok(layout.paths.some(p => p.kind === 'sidewalk' && contains(p, { x: c.x + 2, z: c.z + c.d })));
  assert.ok(walkable(c.x + 2, 74), 'roads remain crossable');
}
assert.ok(!walkable(12.1, 50), 'character cannot clip into the ocean');
assert.ok(walkable(12.31, 50), 'promenade is usable');
assert.ok(!walkable(NaN, 50)); assert.ok(!walkable(50, 50, -1));
const cafe = layout.buildings.find(b => b.id === 'cafe');
assert.ok(!walkable(cafe.x - 0.29, cafe.z + 2), 'radius stops side clipping');
assert.ok(!walkable(cafe.x - 0.2, cafe.z - 0.2), 'circle collision catches near corners');
assert.ok(walkable(cafe.x - 0.25, cafe.z - 0.25), 'circle collision preserves clear diagonal space');
assert.equal(route(layout.spawn, { x: cafe.x + 1, z: cafe.z + 1 }), null, 'blocked destination rejects navigation');
assert.equal(route({ x: 0, z: 0 }, layout.spawn), null, 'invalid start rejects navigation');
assert.deepEqual(route(layout.spawn, layout.spawn), [layout.spawn]);
const edited = structuredClone(layout);
edited.buildings.push({ ...cafe, id: 'editor-test', x: layout.spawn.x - 1, z: layout.spawn.z - 1, w: 2, d: 2 });
assert.ok(!walkable(layout.spawn.x, layout.spawn.z, 0.3, edited), 'editor draft drives collision');
assert.equal(route(layout.spawn, cafe.entrance, edited), null, 'editor draft drives route planning');
// Near-zoom orbit behind the initial player position previously entered their house.
const target = { ...layout.spawn, y: 1.1 };
const eye = { x: 125.19, y: 4.69, z: 83.27 };
const fraction = cameraFraction(target, eye);
assert.ok(fraction > 0 && fraction < 1, 'orbit camera pulls in before the home facade');
const stopped = { x: target.x + (eye.x - target.x) * fraction, z: target.z + (eye.z - target.z) * fraction };
assert.ok(walkable(stopped.x, stopped.z, .15), 'camera near plane remains outside the house');
assert.equal(cameraFraction(target, { x: 124, y: 8, z: 74 }), 1, 'clear avenue view keeps requested zoom');
assert.equal(cameraFraction(target, target), 1, 'zero-length camera ray is finite');
console.log(`Neighborhood: eight blocks, ${layout.buildings.length} plots, ${homes.length} attached homes, continuous shopfronts, garden plazas, five enterable destinations and radius-safe editable routes verified.`);
