const assert=require('node:assert/strict');
const fs=require('node:fs');
const load=require('./load-ts.cjs');
const {applyDakarYoff}=load('lib/dakar-yoff.ts');
const city=load('lib/dakar-city-layout.ts');
const original=JSON.parse(fs.readFileSync('public/maps/dakar-editor.json','utf8'));
const other={...original,cityId:'topoexport'};
assert.strictEqual(applyDakarYoff(other),other,'other maps must remain unchanged');
city.applyCityEditorDocument(original);
const document=city.getActiveCityEditorDocument();
assert.strictEqual(applyDakarYoff(document),document,'migration is repeatable');
const homes=city.CITY_LAYOUT.buildings.filter(b=>b.id.startsWith('yoff-house-')||['residential-se-south-2','residential-se-south-4'].includes(b.id));
assert.equal(homes.length,7);
for(const home of homes){const entry=city.cityEntrance(home);assert(city.cityWalkable(entry,.35),`${home.id} entrance blocked`);assert(city.cityPath(city.CITY_LAYOUT.spawn,entry)?.length,`${home.id} unreachable`);}
for(let x=-103;x<=-37;x+=1)assert(city.cityDriveable({x,z:-42},.9),`lane blocked at ${x}`);
assert(city.cityPath(city.CITY_LAYOUT.spawn,{x:-142,z:-48})?.length,'extended beach unreachable');
assert(fs.existsSync('public/models/dakar-city/yoff-meshy-house.glb'),'optimized house is missing');
console.log('PASS: Yoff house routes, vehicle lane, shore, repeat migration, map isolation');
