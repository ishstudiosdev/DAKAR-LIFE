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
const { YOFF_FIXTURES, YOFF_OBSTACLES, YOFF_SHIFT_ROUTE, YOFF_SPAWN, YOFF_STOPS, seaCondition, yoffNextStation, yoffShiftOutcome } = load("yoff-workplace");
const { blocked, findPath } = load("isometric-world");

assert.deepEqual(YOFF_SHIFT_ROUTE, ["safety", "nets", "sorting"]);
assert.equal(yoffNextStation(3), null);
assert.equal(YOFF_FIXTURES.length, 4);
for (const id of ["mbaye", ...YOFF_SHIFT_ROUTE, "exit"]) {
  const stop = YOFF_STOPS[id];
  assert.equal(blocked(stop.x, stop.y, "shop", YOFF_OBSTACLES), false, `${id} walkable`);
  const route = findPath(YOFF_SPAWN, stop, "shop", YOFF_OBSTACLES);
  const alreadyThere = Math.hypot(YOFF_SPAWN.x - stop.x, YOFF_SPAWN.y - stop.y) < .6;
  assert.ok(route.length || alreadyThere, `${id} reachable`);
}
const calm = { id: "calm", label: "Calme", detail: "", risk: 0, payMultiplier: 1 };
const swell = { id: "swell", label: "Houle", detail: "", risk: 2, payMultiplier: 1.22 };
const strong = yoffShiftOutcome(3, 90, calm), tired = yoffShiftOutcome(3, 10, calm), risky = yoffShiftOutcome(3, 90, swell);
assert.ok(strong.quality > tired.quality, "low energy lowers catch quality");
assert.ok(risky.energyCost > strong.energyCost, "rough water costs more energy");
assert.ok(risky.caughtKg > strong.caughtKg, "rough water can produce a larger catch");
assert.ok(risky.payMultiplier > .65);
assert.ok(["calm", "breeze", "swell"].includes(seaCondition(new Date("2026-10-12T00:00:00Z")).id));
console.log("Yoff workplace: route, sea conditions, energy penalties, catch quality, weight and risk pay passed.");
