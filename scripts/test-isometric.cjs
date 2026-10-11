const fs = require("node:fs");
const ts = require("typescript");
const assert = require("node:assert/strict");
const source = fs.readFileSync("lib/isometric-world.ts", "utf8");
const compiled = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.CommonJS },
}).outputText;
const api = { exports: {} };
new Function("module", "exports", compiled)(api, api.exports);
const { project, unproject, PLACES, entrance, findPath, blocked } = api.exports;
for (let angle = 0; angle < 4; angle++) {
  const p = { x: 7.25, y: 23.5 },
    restored = unproject(project(p, angle), angle);
  assert.ok(
    Math.abs(restored.x - p.x) < 1e-9 && Math.abs(restored.y - p.y) < 1e-9,
    "rotation round trip",
  );
}
for (const from of PLACES)
  for (const to of PLACES) {
    if (from === to) continue;
    const path = findPath(entrance(from), entrance(to));
    assert.ok(path.length > 0, `${from.id} reaches ${to.id}`);
    let previous = entrance(from);
    for (const point of path) {
      assert.equal(blocked(point.x, point.y), false, "path avoids obstacles");
      assert.equal(
        Math.abs(previous.x - point.x) + Math.abs(previous.y - point.y),
        1,
        "adjacent waypoints",
      );
      previous = point;
    }
    assert.deepEqual(path.at(-1), entrance(to));
  }
assert.deepEqual(
  findPath({ x: 5, y: 6 }, { x: 1, y: 1 }, true),
  [],
  "bed blocks walking",
);
assert.deepEqual(
  findPath({ x: 7, y: 11 }, { x: -4, y: 3 }),
  [],
  "outside world rejected",
);
assert.ok(
  findPath({ x: 5, y: 6 }, { x: 5, y: 2 }, true).length,
  "room aisle is navigable",
);
console.log(
  "Passed: camera projection, all 20 shop routes, collision avoidance, room navigation, world boundaries.",
);
const homeCompiled = ts.transpileModule(
  fs.readFileSync("lib/home-objects.ts", "utf8"),
  { compilerOptions: { module: ts.ModuleKind.CommonJS } },
).outputText;
const homes = { exports: {} };
new Function("module", "exports", homeCompiled)(homes, homes.exports);
for (const item of homes.exports.HOME_OBJECTS) {
  const route = findPath({ x: 5, y: 6 }, item.stand, true);
  assert.ok(route.length, `${item.id} has a reachable interaction point`);
  assert.deepEqual(route.at(-1), item.stand);
  for (const step of route) assert.equal(blocked(step.x, step.y, true), false);
  for (let angle = 0; angle < 4; angle++)
    assert.deepEqual(unproject(project(item.stand, angle), angle), item.stand);
}
assert.equal(
  blocked(1, 8, true),
  true,
  "shower footprint blocks floor movement",
);
console.log(
  "Passed: bed, fridge and shower approaches in every camera orientation.",
);
