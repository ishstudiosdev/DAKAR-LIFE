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
assert.equal(document.objects.filter(o=>/^yoff-pirogue-[0-3]$/.test(o.id)&&o.assetUrl).length,4,'four textured boats should be on the beach');
assert.equal(document.objects.filter(o=>o.sourceId==='prop:yoff-floating-boat').length,3,'three boats should float offshore');
for(const file of ['public/models/dakar-city/yoff-boat-1.glb','public/models/dakar-city/yoff-boat-2.glb'])assert(fs.existsSync(file),`${file} is missing`);
const homes=city.CITY_LAYOUT.buildings.filter(b=>b.id.startsWith('yoff-house-')||['residential-se-south-2','residential-se-south-4'].includes(b.id));
assert.equal(homes.length,7);
for(const home of homes){const entry=city.cityEntrance(home);assert(city.cityWalkable(entry,.35),`${home.id} entrance blocked`);assert(city.cityPath(city.CITY_LAYOUT.spawn,entry)?.length,`${home.id} unreachable`);}
for(let x=-103;x<=-37;x+=1)assert(city.cityDriveable({x,z:-42},.9),`lane blocked at ${x}`);
assert(city.cityPath(city.CITY_LAYOUT.spawn,{x:-142,z:-48})?.length,'extended beach unreachable');
assert(city.cityWalkable({x:-152,z:-42},.3),'shallow water is not walkable');
assert(city.cityPath(city.CITY_LAYOUT.spawn,{x:-152,z:-42})?.length,'shoreline unreachable');
assert(city.cityWalkable({x:-155.5,z:-42},.3),'player should reach the shallow-water limit');
assert(!city.cityWalkable({x:-156.5,z:-42},.3),'player must not walk past the end of the shoreline');
assert.equal(city.cityGroundHeight({x:-135,z:-42}),0,'boat area must stay flat');
assert(city.cityGroundHeight({x:-152,z:-42})<-.35,'shoreline must slope down');
assert.equal(city.cityGroundHeight({x:-152,z:-10}),0,'shore height must stay within Yoff');
const shore=load('lib/dakar-yoff-shore.ts');
for(const z of [-70,-60,-25,-12,0,15,35,55,70]){
 const edge=shore.dakarCoastEdge(z);
 assert(city.cityWalkable({x:edge+3,z},.3),`coast should be walkable at ${z}`);
 assert(!city.cityWalkable({x:edge-2,z},.3),`deep water must remain blocked at ${z}`);
 assert(city.cityPath(city.CITY_LAYOUT.spawn,{x:edge+3,z})?.length,`coast should be reachable at ${z}`);
}
const older={...document,objects:document.objects.filter(o=>!o.id.startsWith('coast-palm-')),areas:document.areas.filter(a=>!a.id.startsWith('dakar-west-coast-'))};
const migrated=applyDakarYoff(older);
assert.equal(migrated.objects.filter(o=>o.id.startsWith('coast-palm-')).length,4,'saved Yoff layouts receive coastal trees');
assert.equal(migrated.areas.filter(a=>a.id.startsWith('dakar-west-coast-')).length,2,'saved Yoff layouts receive the extended coast');
assert.strictEqual(applyDakarYoff(migrated),migrated,'coastal migration is repeatable');
assert.notEqual(shore.yoffShoreHeight(-145,-42),shore.yoffShoreHeight(-145,-40),'shore should have varied elevation');
for(let x=-155;x<=-138;x+=.25)for(let z=-65;z<=-19;z+=.5){
 const h=shore.yoffShoreHeight(x,z), next=shore.yoffShoreHeight(x+.25,z);
 assert(Number.isFinite(h)&&Math.abs(next-h)<.1,'shore must remain smooth and walkable');
}
assert(fs.existsSync('public/models/dakar-city/yoff-meshy-house.glb'),'optimized house is missing');
console.log('PASS: Yoff house routes, vehicle lane, shore, repeat migration, map isolation');
