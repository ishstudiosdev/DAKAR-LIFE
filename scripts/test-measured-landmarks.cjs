const assert = require('node:assert/strict');
const load = require('./load-ts.cjs');
const world = load('lib/isometric-world.ts');
const measured = load('lib/measured-landmarks.ts');
const landmark = id => world.DISTRICTS.flatMap(d => d.places).find(p => p.id === id);
const cases = [
  ['grand-theatre', measured.theatreFootprints, 12, 7],
  ['sandaga-market', measured.marketFootprints, 8, 6],
  ['city-hall', measured.palaisFootprints, 7, 6],
];
for (const [id, footprints, w, d] of cases) {
  const lot = landmark(id);
  assert.ok(lot, `${id} exists`);
  assert.equal(lot.w, w); assert.equal(lot.d, d);
  const parts = Object.values(footprints(lot)).flat();
  for (const part of parts) {
    assert.ok(part.w > 0 && part.d > 0, `${id} has positive geometry`);
    assert.ok(part.x >= lot.x - 1e-9 && part.y >= lot.y - 1e-9, `${id} begins inside lot`);
    assert.ok(part.x + part.w <= lot.x + lot.w + 1e-9, `${id} does not enter next x lot`);
    assert.ok(part.y + part.d <= lot.y + lot.d + 1e-9, `${id} does not enter next y lot`);
  }
  const entry = world.entrance(lot);
  assert.ok(!world.isWater(entry.x, entry.y), `${id} entrance stays dry`);
}
console.log('Passed: three measured landmarks fit authored lots with dry entrances.');
