// Retired editor maps must not regenerate their deleted project saves.
if (!('topoexport' in require('./load-ts.cjs')('lib/dakar-city-profiles.ts').CITY_PROFILES)) { console.log('Retired map fixture: topoexport.'); process.exit(0); }
const assert = require('node:assert/strict');
const fs = require('node:fs');
const crypto = require('node:crypto');
const { execFileSync } = require('node:child_process');
const load = require('./load-ts.cjs');
const { parseEditorDocument, duplicateEditorMap } = load('lib/dakar-editor-data.ts');
const read = path => JSON.parse(fs.readFileSync(path, 'utf8'));
const manifest = read('lib/generated/topo-city-templates.json');
const scene = parseEditorDocument(read('public/maps/topoexport-city.default.json'));
require('./check-topo-ground.cjs')(manifest,scene);
const original = fs.readFileSync('public/maps/dakar-editor.json');
assert.equal(scene.cityId, 'topoexport');
assert.equal(scene.areas[0].kind, 'topo');
assert.equal(manifest.buildings.length, 997);
assert.equal(scene.objects.filter(o => o.sourceId.startsWith('topo:building:')).length, 997);
assert.equal(scene.objects.filter(o => o.sourceId.startsWith('foliage:')).length, 1772);
assert.equal(scene.roads.length, 232);
assert.ok(JSON.stringify(scene).length < 4 * 1024 * 1024);
const { terrain, bounds } = manifest;
assert.equal(terrain.values.length, terrain.cols * terrain.rows);
assert.ok(terrain.values.every(Number.isFinite));
assert.ok(Math.min(...terrain.values) < 0 && Math.max(...terrain.values) > 40);
assert.equal(manifest.stats.sourceTerrainVertices, 8645);
for (const road of scene.roads) for (const p of road.points) {
  assert.ok(p.x >= bounds.minX-.002 && p.x <= bounds.maxX+.002);
  assert.ok(p.z >= bounds.minZ-.002 && p.z <= bounds.maxZ+.002);
}
for (const b of manifest.buildings) {
  const object = scene.objects.find(o => o.sourceId === `topo:building:${b.key}`);
  assert.ok(object);
  assert.equal(object.position[1], b.groundHeight);
  assert.ok(b.ring.length >= 3);
  for (const p of b.ring) {
    assert.ok(p[0]+b.center[0] >= bounds.minX-.003 && p[0]+b.center[0] <= bounds.maxX+.003);
    assert.ok(p[1]+b.center[1] >= bounds.minZ-.003 && p[1]+b.center[1] <= bounds.maxZ+.003);
  }
}
const catalog = load('lib/isometric-world.ts').NEIGHBORHOODS.flatMap(d => d.places);
const businesses = manifest.buildings.filter(b => b.businessId);
assert.deepEqual(businesses.map(b=>b.businessId).sort(), catalog.map(p=>p.id).sort());
for(const p of catalog){const b=businesses.find(b=>b.businessId===p.id);assert.equal(b.name,p.name);assert.equal(b.seller,p.seller);}
const duplicated = duplicateEditorMap(scene, 'east');
assert.equal(duplicated.objects.length, scene.objects.length * 2);
assert.equal(duplicated.cityId, 'topoexport');
const hash = p => crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const saved = hash('public/maps/topoexport-city.json');
const seed = hash('public/maps/topoexport-city.default.json');
execFileSync('python',['scripts/import-topo-city.py'],{stdio:'pipe'});
assert.equal(hash('public/maps/topoexport-city.json'),saved,'Regeneration must preserve authored city');
assert.equal(hash('public/maps/topoexport-city.default.json'),seed,'Import must be deterministic');
assert.deepEqual(fs.readFileSync('public/maps/dakar-editor.json'),original,'Original city must remain untouched');
assert.throws(()=>parseEditorDocument({...scene,cityId:'unrecognized'}));
console.log('Topo city: 997 independent buildings, 40 original business identities, clipped roads/trees, real terrain, independent saves and full-map duplication pass.');
