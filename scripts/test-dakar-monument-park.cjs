const assert = require('node:assert/strict');
const fs = require('node:fs');
const load = require('./load-ts.cjs');
const {applyDakarMonumentPark,PARK_MARKER} = load('lib/dakar-monument-park.ts');
const {applyCityEditorDocument,CITY_LAYOUT,cityPath,cityWalkable,cityDriveable,cityEntrance} = load('lib/dakar-city-layout.ts');
const input = JSON.parse(fs.readFileSync('public/maps/dakar-editor.json','utf8'));
const other = {...input,cityId:'topoexport'};
assert.strictEqual(applyDakarMonumentPark(other),other,'other maps must not change');
const output = applyDakarMonumentPark(input);
assert(output.objects.some(o=>o.id===PARK_MARKER),'park marker is missing');
assert.strictEqual(applyDakarMonumentPark(output),output,'migration must be idempotent');
applyCityEditorDocument(input);
assert(cityWalkable({x:0,z:29},.4),'park entrance must be walkable');
assert(cityPath(CITY_LAYOUT.spawn,{x:0,z:29})?.length,'park must be reachable from spawn');
for(let i=0;i<144;i++){const angle=i*Math.PI*2/144;assert(cityDriveable({x:Math.cos(angle)*24,z:6+Math.sin(angle)*24},.9),`roundabout is blocked at ${i}`);}
for (const id of ['residential-se-pompidou-1','residential-se-pompidou-3','garden-villa-sandaga-market','garden-villa-boat-workshop']) {
 const home=CITY_LAYOUT.buildings.find(b=>b.id===id);
 assert(home,`missing relocated home ${id}`);
 assert(cityWalkable(cityEntrance(home),.3),`blocked home entrance ${id}`);
 assert(cityPath(CITY_LAYOUT.spawn,cityEntrance(home))?.length,`unreachable relocated home ${id}`);
}
console.log('PASS: park, relocated home routes, repeat migration and map isolation');
