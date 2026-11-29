const assert = require('node:assert/strict');
const load = require('./load-ts.cjs');
const {CITY_LAYOUT, cityWalkable, applyCityEditorDocument, createDefaultEditorDocument} = load('lib/dakar-city-layout.ts');
const {dakarNpcRoute} = load('lib/dakar-npc-route.ts');

// The game applies the editor document before creating residents. Exercise
// those current collision bounds, not only the uninitialized base layout.
applyCityEditorDocument(createDefaultEditorDocument());
for (const id of ['cafe', 'fashion', 'recording-studio', 'furniture', 'beach-sport']) {
  const building = CITY_LAYOUT.buildings.find(item => item.id === id);
  assert(building, `missing resident location ${id}`);
  const route = dakarNpcRoute(building);
  assert(route, `no safe resident route at ${id}`);
  for (let i = 0; i <= 180; i++) {
    const t = i / 180;
    assert(cityWalkable({x: route[0].x * (1-t) + route[1].x * t, z: route[0].z * (1-t) + route[1].z * t}, .3), `${id} route intersects an obstacle`);
  }
}
const outside = {...CITY_LAYOUT.buildings[0], x: CITY_LAYOUT.land.maxX + 100};
assert.equal(dakarNpcRoute(outside), null, 'do not spawn NPCs outside the city');
console.log('PASS: Original Dakar NPC routes and the beach host position clear obstacles; unsafe starts are rejected');
