const assert=require('node:assert/strict');
const fs=require('node:fs');
const load=require('./load-ts.cjs');
const {NPC_CAST,NPC_HOSTS,NPC_RESIDENTS,npcForPlace,npcForResident}=load('lib/npc-catalog.ts');
const {DISTRICTS,buildCity,pedestrianWalkable,isRoad}=load('lib/isometric-world.ts');
const {RESIDENT_NAMES}=load('lib/residents.ts');
const {VENUES,venuePath}=load('lib/venues.ts');
const {npcHostAnchor,npcOutdoorAnchor}=load('lib/npc-placement.ts');
const {vertexNpcDesign}=load('lib/vertex-npc-design.ts');
const places=DISTRICTS.flatMap(d=>d.places);
assert.equal(NPC_HOSTS.length,places.length);
assert.equal(new Set(NPC_CAST.map(p=>p.id)).size,NPC_CAST.length);
for(const p of places){assert.equal(npcForPlace(p.id).name,p.seller);}
assert.equal(NPC_RESIDENTS.length,RESIDENT_NAMES.length);
for(const name of RESIDENT_NAMES)assert.equal(npcForResident(name).name,name);
for(const p of NPC_CAST)if(p.gender==='male')assert.equal(p.assetStatus,'male-integration-pending');
const signatures=NPC_CAST.filter(p=>p.gender==='female').map(p=>JSON.stringify([p.appearance.skinTone,p.appearance.facialFeatures,p.colors,p.hair,p.wardrobe]));
assert.equal(new Set(signatures).size,signatures.length,'female designs have distinct complete look signatures');
for(const config of Object.values(VENUES)){
  const point=npcHostAnchor(config),stop=config.stops[config.sellerTarget];
  assert.ok(Math.hypot(point.x-stop.x,point.y-stop.y)<=1.2);
  assert.ok(venuePath(config,config.spawn,stop).length,'interaction path stays reachable');
  assert.ok(!config.obstacles.some(r=>point.x+.28>r.x&&point.x-.28<r.x+r.w&&point.y+.28>r.y&&point.y-.28<r.y+r.d),'host clears room furnishings');
}
for(const profile of NPC_HOSTS){
  if(vertexNpcDesign(profile)?.variant!=='fatou')continue;
  const config=Object.values(VENUES).find(v=>v.placeId===profile.placeId);
  if(!config)continue;
  const radius=.52,point=npcHostAnchor(config,radius);
  assert(!config.obstacles.some(r=>point.x+radius>r.x&&point.x-radius<r.x+r.w&&point.y+radius>r.y&&point.y-radius<r.y+r.d),profile.name+' dress needs clearance');
}
for(const district of DISTRICTS){
  const map=buildCity(district.id);
  for(const place of places.filter(p=>p.outdoor)){
    const point=npcOutdoorAnchor(map,place);assert.ok(point,'outdoor host has a safe tile');
    assert.ok(pedestrianWalkable(map,point.x,point.y)&&!isRoad(map,point.x,point.y));
  }
}
const variants=JSON.parse(fs.readFileSync('public/avatars/customization/npc-wardrobe.json')).variants;
for(const [role,panels] of Object.entries(variants)){
  assert.ok(panels.length);let tris=0;
  for(const p of panels){
    tris+=p.position.length/9;
    assert.equal(p.normal.length,p.position.length);assert.equal(p.weights.length*3,p.position.length);
    assert.ok(p.position.every(Number.isFinite));assert.ok(p.normal.every(Number.isFinite));
    for(const w of p.weights){assert.ok(Object.keys(w).length<=4);assert.ok(Math.abs(Object.values(w).reduce((a,b)=>a+b,0)-1)<1e-5);}
  }
  assert.ok(tris<8000,role+' layer budget');
}
console.log(`${NPC_HOSTS.length} hosts + ${NPC_RESIDENTS.length} residents + planned Gran Badu; unique IDs/design signatures; ${Object.keys(VENUES).length} clear reachable indoor anchors; seven normalized workwear families.`);
