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

const { VENUES, venue, venueForPlace, venueSelection } = load("venues");
const { blocked, findPath } = load("isometric-world");
const configs = Object.values(VENUES);

assert.equal(configs.length, 9);
assert.equal(new Set(configs.map((config) => config.placeId)).size, configs.length);
assert.equal(new Set(configs.map((config) => config.space)).size, configs.length);

for (const config of configs) {
  assert.equal(venue(config.kind), config);
  assert.equal(venueForPlace(config.placeId), config.kind);
  assert.ok(config.stops[config.sellerTarget], `${config.kind} has its seller stop`);
  assert.deepEqual(config.stops.exit, config.exit, `${config.kind} exit is canonical`);
  assert.equal(blocked(config.spawn.x, config.spawn.y, "shop", config.obstacles), false);
  for (const [id, stop] of Object.entries(config.stops)) {
    assert.equal(blocked(stop.x, stop.y, "shop", config.obstacles), false, `${config.kind}:${id} walkable`);
    const route = findPath(config.spawn, stop, "shop", config.obstacles);
    const alreadyThere = Math.hypot(config.spawn.x - stop.x, config.spawn.y - stop.y) < 0.6;
    assert.ok(route.length || alreadyThere, `${config.kind}:${id} reachable`);
  }
}

assert.equal(venueForPlace("sandaga-market"), "market");
assert.equal(venueSelection("fashion", "rack-warm"), "iso-outfit-0");
assert.equal(venueSelection("fashion", "ndeye"), null);
assert.equal(venueSelection("cafe", "table-1"), "table-1");
assert.equal(venueSelection("furniture", "moussa"), null);
assert.equal(venueSelection("salon", "chair"), "chair");
assert.equal(venueSelection("garage", "car-ndar"), "car-ndar");
assert.equal(venueSelection("market", "customer"), "customer");
assert.equal(venueSelection("fishery", "nets"), "nets");
assert.equal(venueSelection("office", "delivery"), "delivery");
assert.equal(venueSelection("theatre", "stage"), "stage");

console.log("Venue registry: unique rooms, walkable stops, routing, sellers, and selections passed.");
