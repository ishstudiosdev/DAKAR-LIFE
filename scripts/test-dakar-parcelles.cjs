const assert=require('node:assert/strict');
const fs=require('node:fs');
const load=require('./load-ts.cjs');
const {applyDakarParcelles}=load('lib/dakar-parcelles.ts');
const city=load('lib/dakar-city-layout.ts');
const original=JSON.parse(fs.readFileSync('public/maps/dakar-editor.json','utf8'));
const other={...original,cityId:'topoexport'};
assert.strictEqual(applyDakarParcelles(other),other,'other maps must stay unchanged');
city.applyCityEditorDocument(original);
const document=city.getActiveCityEditorDocument();
assert.strictEqual(applyDakarParcelles(document),document,'migration must be repeatable');
const homes=city.CITY_LAYOUT.buildings.filter(b=>b.id.startsWith('parcelles-house-')||['residential-se-south-6','residential-se-north-1'].includes(b.id));
assert.equal(homes.length,6);
for(const home of homes){const entry=city.cityEntrance(home);assert(city.cityWalkable(entry,.35),`${home.id}: entrance blocked`);assert(city.cityPath(city.CITY_LAYOUT.spawn,entry)?.length,`${home.id}: no walking route`);}
for(let x=-35;x<=35;x++)assert(city.cityDriveable({x,z:-42},.9),`sandy lane blocked at ${x}`);
assert(document.objects.some(o=>o.id==='yoff-house-1'),'Yoff must remain present');
assert(document.objects.some(o=>o.id==='renaissance-park-marker'),'monument must remain present');
console.log('PASS: six home routes, sandy lane, Yoff, monument and other-map isolation');
