const fs = require("node:fs");
const ts = require("typescript");
const assert = require("node:assert/strict");
const cache = new Map();
function load(name) {
  if (cache.has(name)) return cache.get(name);
  const module = { exports: {} };
  cache.set(name, module.exports);
  const code = ts.transpileModule(fs.readFileSync(`lib/${name}.ts`, "utf8"), { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText;
  new Function("module", "exports", "require", code)(module, module.exports, (path) => load(path.replace("./", "")));
  cache.set(name, module.exports);
  return module.exports;
}
const { VEHICLES, GARAGE_SPAWN, GARAGE_STOPS, GARAGE_OBSTACLES, vehicleQuote, fuelUsed, refuelPrice, repairPrice, ownsVehicle } = load("garage");
const { blocked, findPath } = load("isometric-world");

assert.equal(VEHICLES.length, 3);
assert.equal(new Set(VEHICLES.map((item) => item.id)).size, 3);
assert.ok(VEHICLES.every((item) => item.price > 0 && item.speed > 0));
for (const [id, stop] of Object.entries(GARAGE_STOPS)) {
  assert.equal(blocked(stop.x, stop.y, "shop", GARAGE_OBSTACLES), false, `${id} walkable`);
  const path = findPath(GARAGE_SPAWN, stop, "shop", GARAGE_OBSTACLES);
  assert.ok(path.length || Math.hypot(GARAGE_SPAWN.x - stop.x, GARAGE_SPAWN.y - stop.y) < 0.6, `${id} reachable`);
}
assert.equal(vehicleQuote("car-504", "#fff", [], 349999).ok, false);
assert.equal(vehicleQuote("car-504", "#fff", [], 350000).ok, true);
assert.equal(vehicleQuote("car-504", "#fff", ["car-504"], 0).owned, true);
assert.equal(ownsVehicle(["iso-sofa", "car-ndar"]), true);
assert.equal(ownsVehicle(["iso-sofa"]), false);
assert.equal(fuelUsed(10), 6);
assert.equal(refuelPrice(100), 0);
assert.equal(repairPrice(100), 0);
assert.ok(refuelPrice(20) > 0 && repairPrice(20) > refuelPrice(20));
console.log("Garage Mamadou: catalogue, purchases, ownership, upkeep, and walkable showroom passed.");
