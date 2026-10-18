const fs = require("node:fs");
const ts = require("typescript");
const assert = require("node:assert/strict");

const cache = new Map();
function load(name) {
  if (cache.has(name)) return cache.get(name);
  const module = { exports: {} };
  cache.set(name, module.exports);
  const code = ts.transpileModule(fs.readFileSync(`lib/${name}.ts`, "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS },
  }).outputText;
  new Function("module", "exports", "require", code)(
    module,
    module.exports,
    (path) => load(path.replace("./", "")),
  );
  cache.set(name, module.exports);
  return module.exports;
}

const { VENUES, venue, venueForPlace, venueSelection, venuePath } = load("venues");
const { CITY_ACTIVITIES } = load("city-activities");
const { cityPlaces } = load("isometric-world");
const configs = Object.values(VENUES);

assert.equal(configs.length, 37);
assert.equal(new Set(configs.map((config) => config.placeId)).size, configs.length);
assert.equal(new Set(configs.map((config) => config.space)).size, configs.length);
const places = cityPlaces("sandaga");
assert.equal(places.length, 41, "3D city includes all forty activities plus home");
for (const activity of CITY_ACTIVITIES) {
  const place = places.find((entry) => entry.id === activity.placeId);
  assert.ok(place, `${activity.placeId} exists on the shared city map`);
  assert.ok(place.outdoor || venueForPlace(activity.placeId), `${activity.placeId} can run outdoors or in a 3D venue`);
}

for (const config of configs) {
  assert.equal(venue(config.kind), config);
  assert.equal(venueForPlace(config.placeId), config.kind);
  assert.ok(config.stops[config.sellerTarget], `${config.kind} has its seller stop`);
  assert.deepEqual(config.stops.exit, config.exit, `${config.kind} exit is canonical`);
  const blocked = p => p.x<0||p.y<0||p.x>=config.width||p.y>=config.depth||config.obstacles.some(r=>p.x>=r.x&&p.x<r.x+r.w&&p.y>=r.y&&p.y<r.y+r.d);
  assert.equal(blocked(config.spawn), false);
  for (const [id, stop] of Object.entries(config.stops)) {
    assert.equal(blocked(stop), false, `${config.kind}:${id} walkable`);
    const route = venuePath(config, config.spawn, stop);
    const alreadyThere = Math.hypot(config.spawn.x - stop.x, config.spawn.y - stop.y) < 0.6;
    assert.ok(route.length || alreadyThere, `${config.kind}:${id} reachable`);
  }
}

assert.equal(venueForPlace("sandaga-market"), "sandaga-market");
assert.equal(venueForPlace("home"), null);
assert.equal(venueSelection("fashion", "rack-warm"), "iso-outfit-0");
assert.equal(venueSelection("fashion", "ndeye"), null);
assert.equal(venueSelection("cafe", "table-1"), "table-1");
assert.equal(venueSelection("furniture", "moussa"), null);
assert.equal(venueSelection("salon", "chair"), "chair");
assert.equal(venueSelection("garage", "car-ndar"), "car-ndar");

console.log("Venue registry: unique rooms, walkable stops, routing, sellers, and selections passed.");
