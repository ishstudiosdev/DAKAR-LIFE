const assert = require('node:assert/strict');
const load = require('./load-ts.cjs');
const { DISTRICTS } = load('lib/isometric-world.ts');
const { VENUES, venueForPlace, venuePath } = load('lib/venues.ts');
const { businessInterior } = load('lib/business-interiors.ts');

const indoor = DISTRICTS.flatMap((district) => district.places).filter((place) => !place.outdoor);
assert.equal(indoor.length, Object.keys(VENUES).length, 'each indoor place has one venue');
for (const place of indoor) {
  const kind = venueForPlace(place.id);
  assert.ok(kind, `${place.id} has a 3D venue`);
  const config = VENUES[kind];
  const room = businessInterior(place.id);
  assert.equal(config.width, room.width);
  assert.equal(config.depth, room.depth);
  const host = config.stops.activity ?? config.stops[config.sellerTarget];
  assert.ok(host, `${place.id} has a host`);
  assert.ok(venuePath(config, config.spawn, host).length, `${place.id} can reach its host`);
  assert.ok(venuePath(config, host, config.exit).length, `${place.id} can leave after an activity`);
  for (const fixture of room.fixtures) {
    assert.ok(fixture.x >= 0 && fixture.y >= 0 && fixture.x + fixture.w <= room.width && fixture.y + fixture.d <= room.depth, `${place.id} fixture fits the room`);
  }
}
console.log(`${indoor.length} 3D interiors have bounded furnishings and reachable hosts/exits.`);
