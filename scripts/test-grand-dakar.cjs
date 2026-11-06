const assert=require('node:assert/strict');
const fs=require('node:fs');
const load=require('./load-ts.cjs');
const {applyGrandDakar}=load('lib/dakar-grand-dakar.ts');
const city=load('lib/dakar-city-layout.ts');
const original=JSON.parse(fs.readFileSync('public/maps/dakar-editor.json','utf8'));
const other={...original,cityId:'topoexport'};
assert.strictEqual(applyGrandDakar(other),other);
city.applyCityEditorDocument(original);
const doc=city.getActiveCityEditorDocument();
assert.strictEqual(applyGrandDakar(doc),doc);
const homes=city.CITY_LAYOUT.buildings.filter(b=>b.id.startsWith('grand-dakar-house-')||['residential-se-north-3','residential-se-north-5'].includes(b.id));
assert.equal(homes.length,6);
for(const home of homes){const entry=city.cityEntrance(home);assert(city.cityWalkable(entry,.35),`${home.id}: blocked entrance`);assert(city.cityPath(city.CITY_LAYOUT.spawn,entry)?.length,`${home.id}: no route`);}
for(let x=37;x<=103;x++)assert(city.cityDriveable({x,z:x>55&&x<91?-41:-42},.9),`lane blocked at ${x}`);
for(const id of ['renaissance-park-marker','yoff-house-1','parcelles-house-1'])assert(doc.objects.some(o=>o.id===id),`${id} missing`);
console.log('PASS: Grand Dakar homes, lane, neighboring areas and other-map isolation');
