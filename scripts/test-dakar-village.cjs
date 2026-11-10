const assert=require('node:assert/strict'),fs=require('node:fs'),load=require('./load-ts.cjs');
const {addDakarVillage,inDakarVillage}=load('lib/dakar-village.ts'),city=load('lib/dakar-city-layout.ts'),{parseEditorDocument}=load('lib/dakar-editor-data.ts');
const base=JSON.parse(fs.readFileSync('public/maps/dakar-editor.json','utf8'));
const other={...base,cityId:'topoexport'};assert.strictEqual(addDakarVillage(other),other);
city.applyCityEditorDocument(base);const d=city.getActiveCityEditorDocument();assert.equal(d.objects.filter(o=>o.id.startsWith('village-')).length,166);assert.equal(d.roads.filter(o=>o.id.startsWith('village-')).length,7);assert.strictEqual(addDakarVillage(d),d);assert.doesNotThrow(()=>parseEditorDocument(d));
assert(inDakarVillage(-10,-157));assert(!inDakarVillage(105,-240));assert(city.cityWalkable({x:-10,z:-157}));assert(city.cityPath(city.CITY_LAYOUT.spawn,{x:-10,z:-157})?.length);assert(!city.cityWalkable({x:105,z:-240}));
assert(d.objects.some(o=>o.id==='yoff-beach-mosque'));assert.equal(d.objects.filter(o=>o.sourceId==='prop:yoff-floating-boat').length,3);
const boats=d.objects.filter(o=>/^village-(fishing|beached)-boat-/.test(o.id));assert.equal(boats.length,10);assert(boats.every(o=>/^\/models\/dakar-city\/yoff-boat-[12]\.glb$/.test(o.assetUrl)));assert(boats.filter(o=>o.id.startsWith('village-fishing-boat-')).every(o=>!inDakarVillage(o.position[0],o.position[2])));
assert(inDakarVillage(98,-240),'the added beach is walkable');assert(city.cityWalkable({x:98,z:-240}));assert(city.cityGroundHeight({x:98,z:-240})<0,'the outer beach slopes toward the water');
for(const [name,target] of [['entrance',{x:0,z:-85}],['football field',{x:42,z:-182}],['shore',{x:98,z:-240}],['pasture',{x:40,z:-242}]]){
 assert(city.cityWalkable(target),`${name} is blocked`);assert(city.cityPath(city.CITY_LAYOUT.spawn,target)?.length,`${name} is unreachable`);
}
console.log('PASS: village import, city access, coast boundary, Yoff preservation, map isolation and editor round trip');
