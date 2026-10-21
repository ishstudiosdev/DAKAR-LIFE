const assert = require('node:assert/strict');
const load = require('./load-ts.cjs');
const { NEIGHBORHOODS } = load('lib/isometric-world.ts');
const { CITY_LAYOUT: city, CITY_WALK_RADIUS, cityEntrance, cityWalkable, cityDriveable, cityPath, distanceToRoadSegment } = load('lib/dakar-city-layout.ts');

assert.equal(city.width, 216); assert.equal(city.depth, 144);
assert.deepEqual(city.originalTiles, { width: 108, depth: 72 });
assert.equal(city.tileScale, 2);
const source = NEIGHBORHOODS.flatMap(d => d.places.map(p => ({ ...p, district: d.id })));
const business = city.buildings.filter(b => !b.home);
assert.equal(source.length, 40); assert.equal(business.length, 40);
assert.equal(business.filter(b => !b.outdoor).length, 37);
assert.deepEqual(business.map(b => b.id).sort(), source.map(p => p.id).sort());
for (const p of source) {
  const b = business.find(b => b.id === p.id);
  for (const key of ['name', 'seller', 'district']) assert.equal(b[key], p[key], `${p.id}: preserved ${key}`);
  assert.equal(b.activity, p.role, `${p.id}: preserved activity description`);
}
assert.equal(new Set(city.buildings.map(b => b.id)).size, city.buildings.length);
assert.equal(new Set(business.map(b => b.district)).size, 6);
assert.ok(city.buildings.filter(b => b.home).length >= 8 && city.buildings.filter(b => b.home).length <= 12);
assert.ok(city.plazas.some(p => p.statue && p.radius >= 8));
assert.ok(city.plazas.filter(p => p.kind === 'park' || p.kind === 'courtyard').length >= 3);

const errors = [];
for (const b of city.buildings) {
  if (![b.x, b.z, b.w, b.d, b.floors].every(Number.isFinite) || b.w <= 0 || b.d <= 0) errors.push(`${b.id}: invalid geometry`);
  if (b.x - b.w / 2 < -108 || b.x + b.w / 2 > 108 || b.z - b.d / 2 < -72 || b.z + b.d / 2 > 72) errors.push(`${b.id}: beyond original map bounds`);
  if (!cityWalkable(cityEntrance(b), .35)) errors.push(`${b.id}: blocked exterior entrance`);
  if (!b.outdoor && cityWalkable({ x: b.x, z: b.z })) errors.push(`${b.id}: shell center is walkable`);
}
for (let i = 0; i < city.buildings.length; i++) for (let j = i + 1; j < city.buildings.length; j++) {
  const a = city.buildings[i], b = city.buildings[j];
  if (Math.abs(a.x - b.x) < (a.w + b.w) / 2 - .001 && Math.abs(a.z - b.z) < (a.d + b.d) / 2 - .001) errors.push(`${a.id}/${b.id}: footprint overlap`);
}
// Sample road centerlines at 25 cm intervals against exact rectangle distance.
// This catches facade corners protruding into diagonal roads and the roundabout.
for (const r of city.roads) for (let i = 1; i < r.points.length; i++) {
  const a = r.points[i - 1], b = r.points[i], steps = Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) * 4);
  for (let n = 0; n <= steps; n++) {
    const p = { x: a.x + (b.x - a.x) * n / steps, z: a.z + (b.z - a.z) * n / steps };
    for (const building of city.buildings.filter(b => !b.outdoor)) {
      const dx = Math.max(0, Math.abs(p.x - building.x) - building.w / 2), dz = Math.max(0, Math.abs(p.z - building.z) - building.d / 2);
      if (Math.hypot(dx, dz) < r.width / 2 + 1.8 - .01) { errors.push(`${building.id}: lacks 1.8 m sidewalk clearance beside ${r.id}`); break; }
    }
    if (!cityDriveable(p, .9)) errors.push(`${r.id}: blocked road centerline at ${p.x.toFixed(2)},${p.z.toFixed(2)}`);
  }
}
assert.deepEqual([...new Set(errors)], [], 'bounds, footprint, doorway and pavement checks');

assert.ok(cityWalkable(city.spawn, .35));
let routeMetres = 0;
for (const b of city.buildings) {
  const destination = cityEntrance(b), route = cityPath(city.spawn, destination);
  assert.ok(route && route.length > 0, `${b.id}: route from spawn to actual exterior doorway`);
  assert.deepEqual(route.at(-1), destination);
  let previous = city.spawn;
  for (const point of route) {
    const length = Math.hypot(point.x - previous.x, point.z - previous.z), steps = Math.max(1, Math.ceil(length / .1));
    for (let n = 0; n <= steps; n++) assert.ok(cityWalkable({ x: previous.x + (point.x - previous.x) * n / steps, z: previous.z + (point.z - previous.z) * n / steps }, .3), `${b.id}: continuous radius-safe route`);
    routeMetres += length; previous = point;
  }
}
assert.equal(cityPath(city.spawn, { x: -107, z: 0 }), null, 'water is not walkable');
assert.equal(cityPath(city.spawn, { x: 0, z: 21 }), null, 'statue proxy is solid');
assert.equal(cityPath({ x: NaN, z: 0 }, city.spawn), null, 'invalid coordinates fail closed');
assert.deepEqual(cityPath(city.spawn, city.spawn), []);
assert.equal(cityDriveable({ x: 0, z: 21 }), false, 'cannot drive through island');
assert.equal(cityDriveable({ x: -18, z: -36 }), false, 'cannot drive across the park');

// A vehicle-radius raster flood fill verifies the entire connected road network,
// including bent joins, all four roundabout approaches and both T-junction lanes.
const step = .5, cols = 433, rows = 289, size = cols * rows;
const position = id => ({ x: (id % cols) * step - 108, z: Math.floor(id / cols) * step - 72 });
const index = p => Math.round((p.z + 72) / step) * cols + Math.round((p.x + 108) / step);
const drive = new Uint8Array(size), seen = new Uint8Array(size), queue = new Int32Array(size);
for (let id = 0; id < size; id++) drive[id] = cityDriveable(position(id), .9) ? 1 : 0;
const seed = index(city.roads[0].points[0]); assert.equal(drive[seed], 1);
let count = 1; queue[0] = seed; seen[seed] = 1;
for (let head = 0; head < count; head++) {
  const id = queue[head], x = id % cols, z = Math.floor(id / cols);
  for (const next of [x > 0 ? id - 1 : -1, x + 1 < cols ? id + 1 : -1, z > 0 ? id - cols : -1, z + 1 < rows ? id + cols : -1]) {
    if (next < 0 || seen[next] || !drive[next]) continue;
    seen[next] = 1; queue[count++] = next;
  }
}
for (const r of city.roads) for (const point of r.points) {
  const id = index(point);
  assert.ok(seen[id], `${r.id}: road endpoint or bend connects to the driving network`);
}
assert.equal(count, drive.reduce((a, b) => a + b, 0), 'every vehicle-safe road cell belongs to one connected network');
assert.equal(distanceToRoadSegment({ x: 1, z: 0 }, { x: 0, z: 0 }, { x: 0, z: 0 }), 1, 'zero-length road segment is safe');
// A manual walk stopped here with the old .3m clearance, leaving the .35m
// route planner unable to start. Both now reject that unsafe edge position.
assert.equal(cityWalkable({x:-14.669239469466584,z:-18.69691953409016},CITY_WALK_RADIUS),false);
const fashionDoor=cityEntrance(city.buildings.find(b=>b.id==='fashion'));
for(const p of [{x:-15,z:-18.64},{x:-15,z:-18.6},{x:-5.6,z:-24}]){
  assert.ok(cityWalkable(p,CITY_WALK_RADIUS),'edge start fits manual movement');
  assert.ok(cityPath(p,fashionDoor)?.length,'valid near-wall start can select a destination');
}
console.log(`Dakar city layout: ${business.length} original destinations, ${city.buildings.length - business.length} homes, ${city.roads.length} connected streets, ${city.plazas.length} public spaces.`);
console.log(`All ${city.buildings.length} entrances reachable; ${Math.round(routeMetres)} m of routes sampled continuously; ${count} connected vehicle-safe cells.`);
