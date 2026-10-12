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
const { SANDAGA_FIXTURES, SANDAGA_OBSTACLES, SANDAGA_SHIFT_ROUTE, SANDAGA_SPAWN, SANDAGA_STOPS, sandagaNextStation } = load("sandaga-workplace");
const { blocked, findPath } = load("isometric-world");

assert.deepEqual(SANDAGA_SHIFT_ROUTE, ["customer", "checkout", "stock"]);
assert.equal(sandagaNextStation(3), null);
assert.equal(SANDAGA_FIXTURES.length, 4);
for (const id of ["fatou", ...SANDAGA_SHIFT_ROUTE, "exit"]) {
  const stop = SANDAGA_STOPS[id];
  assert.ok(stop, `${id} has a station`);
  assert.equal(blocked(stop.x, stop.y, "shop", SANDAGA_OBSTACLES), false, `${id} is walkable`);
  const route = findPath(SANDAGA_SPAWN, stop, "shop", SANDAGA_OBSTACLES);
  const alreadyThere = Math.hypot(SANDAGA_SPAWN.x - stop.x, SANDAGA_SPAWN.y - stop.y) < .6;
  assert.ok(route.length || alreadyThere, `${id} is reachable`);
}
for (let index = 0; index < SANDAGA_SHIFT_ROUTE.length - 1; index++) {
  const from = SANDAGA_STOPS[SANDAGA_SHIFT_ROUTE[index]], to = SANDAGA_STOPS[SANDAGA_SHIFT_ROUTE[index + 1]];
  assert.ok(findPath(from, to, "shop", SANDAGA_OBSTACLES).length, `shift leg ${index + 1} is connected`);
}
console.log("Sandaga workplace: fixtures, manager, three work stations, and the complete walkable shift route passed.");
