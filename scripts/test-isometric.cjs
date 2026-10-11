const fs = require("node:fs");
const ts = require("typescript");
const assert = require("node:assert/strict");
const source = fs.readFileSync("lib/isometric-world.ts", "utf8");
const compiled = ts.transpileModule(source, {
  compilerOptions: { module: ts.ModuleKind.CommonJS },
}).outputText;
const api = { exports: {} };
new Function("module", "exports", compiled)(api, api.exports);
const {
  project,
  unproject,
  entrance,
  findPath,
  blocked,
  NEIGHBORHOODS,
  placesIn,
  outdoorObstacles,
  resolveNeighborhood,
  findPlace,
} = api.exports;
for (let angle = 0; angle < 4; angle++) {
  const p = { x: 7.25, y: 23.5 },
    restored = unproject(project(p, angle), angle);
  assert.ok(
    Math.abs(restored.x - p.x) < 1e-9 && Math.abs(restored.y - p.y) < 1e-9,
    "rotation round trip",
  );
}
assert.equal(NEIGHBORHOODS.length, 6, "six neighborhoods");
const ids = new Set();
let routes = 0;
for (const hood of NEIGHBORHOODS) {
  for (const place of hood.places) {
    assert.ok(!ids.has(place.id), `unique place id ${place.id}`);
    ids.add(place.id);
    if (place.kind !== "home")
      assert.ok(place.seller, `${place.id} has someone to work for`);
  }
  // Every neighborhood must work both as the player's home and as a visit.
  for (const homeHood of [hood.id, NEIGHBORHOODS.find((n) => n !== hood).id]) {
    const obstacles = outdoorObstacles(hood.id, homeHood);
    const stops = [
      hood.spawn,
      ...placesIn(hood.id, homeHood).map(entrance),
    ];
    for (const stop of stops)
      assert.equal(
        blocked(stop.x, stop.y, false, obstacles),
        false,
        `${hood.id}: stop ${stop.x},${stop.y} is walkable`,
      );
    for (const from of stops)
      for (const to of stops) {
        if (from === to) continue;
        const path = findPath(from, to, false, obstacles);
        assert.ok(path.length > 0, `${hood.id}: ${from.x},${from.y} reaches ${to.x},${to.y}`);
        let previous = from;
        for (const point of path) {
          assert.equal(
            blocked(point.x, point.y, false, obstacles),
            false,
            "path avoids obstacles",
          );
          assert.equal(
            Math.abs(previous.x - point.x) + Math.abs(previous.y - point.y),
            1,
            "adjacent waypoints",
          );
          previous = point;
        }
        assert.deepEqual(path.at(-1), to);
        routes++;
      }
  }
  for (const w of hood.water)
    assert.equal(
      blocked(w.x + 1, w.y + 1, false, outdoorObstacles(hood.id, hood.id)),
      true,
      `${hood.id}: water blocks walking`,
    );
}
assert.ok(
  placesIn("yoff", "yoff").some((p) => p.kind === "home") &&
    !placesIn("plateau", "yoff").some((p) => p.kind === "home"),
  "home only exists in the player's neighborhood",
);
assert.equal(resolveNeighborhood("almadies"), "almadies");
assert.equal(resolveNeighborhood(undefined, "Grand Theatre"), "grand-theatre");
assert.equal(resolveNeighborhood("", "Somewhere"), "centre-ville");
assert.equal(findPlace("furniture").hood, "almadies");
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
  `Passed: camera projection, 6 neighborhoods, ${routes} outdoor routes, collision avoidance, room navigation, world boundaries.`,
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
