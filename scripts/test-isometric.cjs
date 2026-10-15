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
  DISTRICTS,
  CITY_W,
  CITY_H,
  buildCity,
  cityPlaces,
  cityPath,
  roadPath,
  nearestRoad,
  walkable,
  isRoad,
  isWater,
  isBeach,
  COAST_NORTH,
  COAST_EAST,
  districtAt,
  carRapideStops,
  taxiFare,
  planRide,
  approachRoute,
  homePlace,
  CAR_RAPIDE_FARE,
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
for (const [id, x, y] of [
  ["centre-ville", 55, 4], ["sandaga", 31, 39],
  ["plateau", 56, 39], ["almadies", 15, 4],
  ["yoff", 82, 4], ["grand-theatre", 97, 39],
]) {
  const district = DISTRICTS.find((entry) => entry.id === id);
  assert.ok(district?.props.some((prop) => prop.kind === "block" && prop.x === x && prop.y === y),
    `${id} secondary art must map to an authored block footprint`);
}
const ids = new Set();
for (const d of DISTRICTS)
  for (const place of d.places) {
    assert.ok(!ids.has(place.id), `unique place id ${place.id}`);
    ids.add(place.id);
    // Social activity tables are hosted by players, not shopkeeper NPCs.
    if (place.kind !== "activity")
      assert.ok(place.seller, `${place.id} has someone to work for`);
    assert.equal(districtAt(place).id, d.id, `${place.id} sits inside ${d.id}`);
  }
let walks = 0,
  drives = 0;
for (const homeHood of DISTRICTS.map((d) => d.id)) {
  const city = buildCity(homeHood);
  // Every door and every bus stop is reachable on foot from every other:
  // one connected city, no teleporting.
  const stops = [
    ...cityPlaces(homeHood).map(entrance),
    ...carRapideStops().map((s) => s.point),
  ];
  for (const s of stops)
    assert.ok(walkable(city, s.x, s.y), `${homeHood}: ${s.x},${s.y} is walkable`);
  const anchor = stops[0];
  for (const to of stops.slice(1)) {
    const path = cityPath(city, anchor, to);
    assert.ok(path.length, `${homeHood}: walk ${anchor.x},${anchor.y} → ${to.x},${to.y}`);
    let prev = anchor;
    for (const p of path) {
      assert.ok(walkable(city, p.x, p.y), "walk avoids obstacles");
      assert.equal(Math.abs(prev.x - p.x) + Math.abs(prev.y - p.y), 1, "adjacent steps");
      prev = p;
    }
    walks++;
  }
  // Every door has a curb nearby, and every curb connects by road to every other.
  const curbs = stops.map((s) => {
    const r = nearestRoad(city, s);
    assert.ok(r, `${homeHood}: road near ${s.x},${s.y}`);
    assert.ok(r.path.length <= 12, `${homeHood}: road within a short walk of ${s.x},${s.y}`);
    return r.tile;
  });
  for (const to of curbs.slice(1)) {
    const route = roadPath(city, curbs[0], to);
    assert.ok(route, `${homeHood}: drive to ${to.x},${to.y}`);
    for (const p of route) assert.ok(isRoad(city, p.x, p.y), "vehicles stay on roads");
    drives++;
  }
  for (const s of carRapideStops())
    assert.ok(isRoad(city, s.point.x, s.point.y), `${s.hood} stop is on the road`);
}
// The road network is one piece.
{
  const city = buildCity("centre-ville");
  const roads = [];
  for (let x = 0; x < CITY_W; x++)
    for (let y = 0; y < CITY_H; y++) if (isRoad(city, x, y)) roads.push({ x, y });
  const seen = new Set([`${roads[0].x},${roads[0].y}`]);
  const queue = [roads[0]];
  while (queue.length) {
    const p = queue.pop();
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const k = `${p.x + dx},${p.y + dy}`;
      if (!seen.has(k) && isRoad(city, p.x + dx, p.y + dy)) {
        seen.add(k);
        queue.push({ x: p.x + dx, y: p.y + dy });
      }
    }
  }
  assert.equal(seen.size, roads.length, "every road tile connects to every other");
  // Neighbouring districts touch: walking east out of Sandaga lands in Plateau.
  assert.equal(districtAt({ x: 35, y: 50 }).id, "sandaga");
  assert.equal(districtAt({ x: 36, y: 50 }).id, "plateau");
  assert.equal(districtAt({ x: 50, y: 35 }).id, "centre-ville");
  assert.equal(districtAt({ x: 50, y: 36 }).id, "plateau");
  assert.ok(isWater(10, 2) && !walkable(city, 10, 2), "Almadies ocean blocks walking");
  assert.ok(isWater(106, 10) && !walkable(city, 106, 10), "Yoff ocean blocks walking");
  assert.deepEqual(cityPath(city, { x: 50, y: 40 }, { x: -4, y: 3 }), [], "outside the city rejected");
}
{
  // Ride plans: from home in Sandaga across the city to the Grand Théâtre.
  const city = buildCity("sandaga");
  const from = entrance(homePlace("sandaga"));
  const theatre = entrance(findPlace("grand-theatre").place);
  const adj = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y) === 1;
  for (const kind of ["taxi", "car-rapide", "car"]) {
    const plan = planRide(city, from, kind, theatre);
    assert.ok(plan, `${kind} plan exists`);
    assert.deepEqual(plan.walk.at(-1) ?? from, plan.pickup, `${kind}: walk ends at pickup`);
    assert.ok(isRoad(city, plan.pickup.x, plan.pickup.y), `${kind}: pickup on road`);
    assert.ok(isRoad(city, plan.dropoff.x, plan.dropoff.y), `${kind}: dropoff on road`);
    let prev = plan.pickup;
    for (const p of plan.route) {
      assert.ok(isRoad(city, p.x, p.y) && adj(prev, p), `${kind}: drives road to road`);
      prev = p;
    }
    assert.deepEqual(prev, plan.dropoff);
    assert.deepEqual(plan.finish.at(-1) ?? plan.dropoff, theatre, `${kind}: walk ends at the door`);
    assert.ok(districtAt(plan.dropoff).id === "grand-theatre", `${kind}: dropped in the right district`);
  }
  assert.equal(planRide(city, from, "car-rapide", theatre).fare, CAR_RAPIDE_FARE);
  assert.equal(planRide(city, from, "car", theatre).fare, 0, "own car is free");
  const taxi = planRide(city, from, "taxi", theatre);
  assert.ok(taxi.fare > CAR_RAPIDE_FARE, "taxi costs more than the car rapide");
  assert.equal(taxi.fare, taxiFare(taxi.route.length));
  // Arriving vehicles drive in along the road.
  const approach = approachRoute(city, taxi.pickup);
  assert.ok(approach.length > 3, "taxi drives in from down the road");
  assert.deepEqual(approach.at(-1), taxi.pickup);
  for (let i = 1; i < approach.length; i++)
    assert.ok(isRoad(city, approach[i].x, approach[i].y) && adj(approach[i - 1], approach[i]));
}
{
  // One continuous coastline: every column's water is a single band from the
  // north edge, every row's a single band from the east edge, and the coast
  // never jumps by more than one tile between neighbours (no jogs).
  const depth = [];
  for (let x = 0; x < CITY_W; x++) {
    let d = 0;
    while (d < CITY_H && isWater(x, d)) d++;
    for (let y = d; y < CITY_H; y++)
      assert.ok(!isWater(x, y) || x >= COAST_EAST - 8, `column ${x}: no stray water at ${y}`);
    assert.ok(d >= COAST_NORTH, `column ${x}: north coast is continuous`);
    depth.push(d);
  }
  const width = [];
  for (let y = 0; y < CITY_H; y++) {
    let w = 0;
    while (w < CITY_W && isWater(CITY_W - 1 - w, y)) w++;
    assert.ok(w >= CITY_W - COAST_EAST, `row ${y}: east coast is continuous`);
    width.push(w);
  }
  const smooth = (list, name) => {
    for (let i = 1; i < list.length; i++)
      if (list[i] < CITY_H && list[i - 1] < CITY_H && list[i] < 30 && list[i - 1] < 30)
        assert.ok(Math.abs(list[i] - list[i - 1]) <= 1, `${name} has no jog at ${i}`);
  };
  smooth(depth.slice(0, COAST_EAST), "north coast");
  smooth(width.slice(COAST_NORTH), "east coast");
  // The first land tile inland of the sea is always sand.
  for (let x = 0; x < COAST_EAST; x++)
    assert.ok(isBeach(x, depth[x]), `column ${x}: beach along the north shore`);
  for (let y = COAST_NORTH; y < CITY_H; y++)
    assert.ok(isBeach(CITY_W - 1 - width[y], y), `row ${y}: beach along the east shore`);
  for (const d of DISTRICTS) {
    for (const p of d.places)
      for (let x = p.x; x < p.x + p.w; x++)
        for (let y = p.y; y < p.y + p.d; y++)
          assert.ok(!isWater(x, y), `${p.id} stands on land`);
    for (const prop of d.props)
      assert.equal(
        isWater(prop.x, prop.y),
        prop.kind === "boat",
        `${d.id}: ${prop.kind} at ${prop.x},${prop.y} is ${prop.kind === "boat" ? "afloat" : "on land"}`,
      );
  }
}
assert.ok(taxiFare(10) < taxiFare(100), "longer taxi rides cost more");
assert.equal(taxiFare(0) % 50, 0, "fares round to 50 VCFA");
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
  `Passed: one connected city, ${walks} walking routes and ${drives} road routes across 6 home choices, connected road network, room navigation, world boundaries.`,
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
