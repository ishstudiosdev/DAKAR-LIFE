const assert=require('node:assert/strict'),fs=require('node:fs/promises'),os=require('node:os'),path=require('node:path'),load=require('./load-ts.cjs');
(async()=>{const dir=await fs.mkdtemp(path.join(os.tmpdir(),'dakar-housing-test-'));try{const {localHousingStore}=load('lib/housing-store.ts'),{HOME_ADDRESSES,mergedHomePlot}=load('lib/home-addresses.ts');const store=localHousingStore(dir);const claims=await Promise.all(Array.from({length:22},(_,i)=>store.claim('player-'+i,'test-world')));assert.equal(new Set(claims.map(c=>c.home.houseId)).size,22);for(let i=0;i<22;i++)assert.deepEqual((await localHousingStore(dir).claim('player-'+i,'test-world')).home,claims[i].home);await assert.rejects(()=>store.claim('overflow','test-world'),/full/);const same=await Promise.all(Array.from({length:5},()=>store.claim('player-0','test-world')));assert.ok(same.every(x=>x.home.houseId===claims[0].home.houseId));assert.equal((await store.claim('other','another-world')).occupied.length,1);const layout=load('lib/dakar-city-layout.ts');
const map=require('../public/maps/merged-editor.json');
layout.applyCityEditorDocument(map);
assert.equal(layout.getActiveCityEditorDocument().cityId,'merged');
assert.equal(layout.CITY_LAYOUT.roads.length,map.roads.length);
assert.ok(layout.cityWalkable(layout.CITY_LAYOUT.spawn,.4),'Spawn must be walkable');
const market=layout.CITY_LAYOUT.buildings.find(b=>b.id==='sandaga-market');
assert.ok(market && layout.cityPath(layout.CITY_LAYOUT.spawn,layout.cityEntrance(market))?.length,'Sandaga must be reachable');
const plots=HOME_ADDRESSES.map(a=>mergedHomePlot(a.id));
assert.equal(new Set(plots).size,HOME_ADDRESSES.length);
for(const id of plots){
  const home=layout.CITY_LAYOUT.buildings.find(b=>b.id===id && b.home);
  assert.ok(home,'Missing home '+id);
  assert.ok(layout.cityPath(layout.CITY_LAYOUT.spawn,layout.cityEntrance(home))?.length,'Unreachable home '+id);
}
console.log('PASS: 22 concurrent unique claims, persistent reloads, idempotent claims, full-server protection, world isolation, valid map plots');}finally{await fs.rm(dir,{recursive:true,force:true});}})().catch(e=>{console.error(e);process.exitCode=1;});
