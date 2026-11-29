const assert = require('node:assert/strict');
const fs = require('node:fs');
const load = require('./load-ts.cjs');
const { streetStops, frontageWalk, advanceWalker } = load('lib/dakar-street-residents.ts');
const { CITY_LAYOUT, applyCityEditorDocument, cityWalkable } = load('lib/dakar-city-layout.ts');
applyCityEditorDocument(JSON.parse(fs.readFileSync('public/maps/merged-editor.json', 'utf8').replace(/^\uFEFF/, '')));
for (const stop of streetStops) {
  const building = CITY_LAYOUT.buildings.find(b => b.id === stop.place);
  assert.ok(building, stop.place);
  const walk = frontageWalk(building);
  assert.ok(walk?.length > 0, stop.place);
  for (let i = 0; i <= 100; i++) {
    const t = i / 100;
    assert.ok(cityWalkable({ x: walk.start.x + (walk.end.x-walk.start.x)*t, z: walk.start.z + (walk.end.z-walk.start.z)*t }, .35), stop.place);
  }
  const walker = { along: 0, direction: 1, wait: 0 };
  while (walker.direction === 1) advanceWalker(walker, walk, stop.pause, .05);
  assert.equal(walker.along, walk.length);
  assert.equal(advanceWalker(walker, walk, stop.pause, .1), false);
  assert.equal(walker.along, walk.length);
  while (walker.direction === -1) advanceWalker(walker, walk, stop.pause, .05);
  assert.equal(walker.along, 0);
}
console.log('All four merged-map frontage walks stay clear, pause, and return.');
