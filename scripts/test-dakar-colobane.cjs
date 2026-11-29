const assert=require('node:assert/strict');
const fs=require('node:fs');
const load=require('./load-ts.cjs');
const {applyDakarColobane}=load('lib/dakar-colobane.ts');
const city=load('lib/dakar-city-layout.ts');
const original=JSON.parse(fs.readFileSync('public/maps/dakar-editor.json','utf8'));
const other={...original,cityId:'topoexport'};
assert.strictEqual(applyDakarColobane(other),other,'other maps must not change');
city.applyCityEditorDocument(original);
const doc=city.getActiveCityEditorDocument();
assert.strictEqual(applyDakarColobane(doc),doc,'migration must be repeatable');
assert.equal(doc.objects.filter(o=>o.sourceId==='prop:colobane-stall').length,12);
for(const p of [{x:43,z:14},{x:60,z:14},{x:80,z:14},{x:101,z:14},{x:73,z:2}]){
 assert(city.cityWalkable(p,.35),'market walkway blocked');
 assert(city.cityPath(city.CITY_LAYOUT.spawn,p)?.length,'market walkway unreachable');
}
for(const id of ['renaissance-park-marker','yoff-house-1','parcelles-house-1','grand-dakar-house-1'])assert(doc.objects.some(o=>o.id===id),`${id} missing`);
console.log('PASS: market entrances, walkways, neighboring districts and map isolation');
