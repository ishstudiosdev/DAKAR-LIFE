const assert = require('node:assert/strict');
const load = require('./load-ts.cjs');
const { DISTRICTS, buildCity, cityPath, entrance, homePlace } = load('lib/isometric-world.ts');
const { outdoorMarker } = load('lib/world-3d-outdoor.ts');

const places = DISTRICTS.flatMap((district) => district.places);
const outdoors = places.filter((place) => place.outdoor);
assert.deepEqual(outdoors.map((place) => place.id).sort(), ['beach-ngor', 'beach-sport', 'beach-yoff']);
assert.equal(new Set(outdoors.map(outdoorMarker)).size, outdoors.length, 'each beach has distinct landmark art');
for (const place of places) {
  assert.equal(outdoorMarker(place) !== null, !!place.outdoor, `${place.id} marker matches its outdoor status`);
}
for (const hood of DISTRICTS.map((district) => district.id)) {
  const map = buildCity(hood);
  for (const place of outdoors) {
    const route = cityPath(map, entrance(homePlace(hood)), entrance(place));
    assert.ok(route.length, `${hood} home reaches ${place.id} landmark`);
  }
}
console.log('Three distinct 3D beach landmarks stay reachable from every home.');
