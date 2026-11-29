// Retired editor maps must not regenerate their deleted project saves.
if (!('topoexport-0e170d' in require('./load-ts.cjs')('lib/dakar-city-profiles.ts').CITY_PROFILES)) { console.log('Retired map fixture: topoexport-0e170d.'); process.exit(0); }
const assert=require('node:assert/strict');
const fs=require('node:fs');
const crypto=require('node:crypto');
const {execFileSync}=require('node:child_process');
const load=require('./load-ts.cjs');
const {parseEditorDocument,duplicateEditorMap}=load('lib/dakar-editor-data.ts');
const read=p=>JSON.parse(fs.readFileSync(p,'utf8'));
const hash=p=>crypto.createHash('sha256').update(fs.readFileSync(p)).digest('hex');
const protectedPaths=['public/maps/dakar-editor.json','public/maps/topoexport-city.json','public/maps/topoexport-city.default.json','lib/generated/topo-city-templates.json'];
const protectedHashes=protectedPaths.map(hash);
const secondSaved=hash('public/maps/topoexport-0e170d-city.json');
const secondDefault=hash('public/maps/topoexport-0e170d-city.default.json');
execFileSync('python',['scripts/import-topo-city.py','--source',`${process.env.USERPROFILE}/Desktop/Dakar Life Game/DL REFERENCE ASSETS/topoexport-0E170D`,'--city','topoexport-0e170d'],{stdio:'pipe'});
assert.deepEqual(protectedPaths.map(hash),protectedHashes,'Second import must leave both existing cities untouched');
assert.equal(hash('public/maps/topoexport-0e170d-city.json'),secondSaved);
assert.equal(hash('public/maps/topoexport-0e170d-city.default.json'),secondDefault);
const manifest=read('lib/generated/topo-city-0e170d-templates.json');
const scene=parseEditorDocument(read('public/maps/topoexport-0e170d-city.default.json'));
require('./check-topo-ground.cjs')(manifest,scene);
assert.equal(scene.cityId,'topoexport-0e170d');
assert.equal(manifest.buildings.length,663);
assert.equal(scene.objects.filter(o=>o.sourceId.startsWith('topo2:building:')).length,663);
assert.equal(scene.objects.filter(o=>o.sourceId.startsWith('foliage:')).length,1810);
assert.equal(scene.roads.length,174);
assert.equal(manifest.terrain.values.length,manifest.terrain.cols*manifest.terrain.rows);
assert.equal(manifest.stats.sourceTerrainVertices,9405);
assert.ok(manifest.source.terrainSource.includes('GLB'));
assert.ok(Math.max(...manifest.terrain.values)>16);
const places=load('lib/isometric-world.ts').NEIGHBORHOODS.flatMap(d=>d.places);
assert.deepEqual(manifest.buildings.filter(b=>b.businessId).map(b=>b.businessId).sort(),places.map(p=>p.id).sort());
for(const b of manifest.buildings){
  const o=scene.objects.find(o=>o.sourceId===`topo2:building:${b.key}`);assert.ok(o);assert.equal(o.position[1],b.groundHeight);
}
for(const r of scene.roads)for(const p of r.points){assert.ok(p.x>=manifest.bounds.minX-.002&&p.x<=manifest.bounds.maxX+.002);assert.ok(p.z>=manifest.bounds.minZ-.002&&p.z<=manifest.bounds.maxZ+.002);}
const copy=duplicateEditorMap(scene,'east');assert.equal(copy.cityId,scene.cityId);assert.equal(copy.objects.length,5070);
console.log('Second city: 663 buildings, 1810 trees, measured GLB ground, 40 businesses, full duplication and isolation from both earlier cities pass.');
