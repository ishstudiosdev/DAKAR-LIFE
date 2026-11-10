const assert=require('node:assert/strict'),fs=require('node:fs'),load=require('./load-ts.cjs');
const {addMasalikulJinaan}=load('lib/dakar-masalikul.ts'),city=load('lib/dakar-city-layout.ts');
const base=JSON.parse(fs.readFileSync('public/maps/dakar-editor.json','utf8')),other={...base,cityId:'topoexport'};
assert.strictEqual(addMasalikulJinaan(other),other,'other maps must remain unchanged');city.applyCityEditorDocument(base);const doc=city.getActiveCityEditorDocument();assert.strictEqual(addMasalikulJinaan(doc),doc,'upgrade must be repeatable');
for(const id of ['residential-se-felix-faure-4','residential-se-felix-faure-6'])assert(!doc.objects.some(o=>o.id===id),`${id} should be replaced`);
assert.equal(doc.objects.filter(o=>o.id==='masalikul-jinaan').length,1);assert.equal(doc.objects.filter(o=>o.sourceId==='prop:masalikul-tree').length,4);assert(fs.existsSync('public/models/dakar-city/masalikul-jinaan.glb'));
for(const p of [{x:74,z:34},{x:56,z:43},{x:94,z:43}]){assert(city.cityWalkable(p,.35),'site access blocked');assert(city.cityPath(city.CITY_LAYOUT.spawn,p)?.length,'site access unreachable');}
assert(!city.cityWalkable({x:74,z:47}),'mosque collision is missing');for(const id of ['colobane-market','yoff-beach-mosque','village-football-main','renaissance-park-marker'])assert(doc.objects.some(o=>o.id===id),`${id} missing`);
console.log('PASS: mosque, parking access, roads, neighboring landmarks and other-map isolation');
