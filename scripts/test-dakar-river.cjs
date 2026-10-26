const assert=require('node:assert/strict'),fs=require('node:fs'),load=require('./load-ts.cjs'),THREE=require('three');
const {applyDakarRiver,dakarRiverBlocked}=load('lib/dakar-river.ts'),{parseEditorDocument}=load('lib/dakar-editor-data.ts'),{createRiverAsset}=load('lib/dakar-river-art.ts'),layout=load('lib/dakar-city-layout.ts');
const doc=require('../public/maps/dakar-editor.json');
const before={...doc,riverVersion:undefined,objects:doc.objects.filter(o=>!o.sourceId.startsWith('prop:river-')),roads:[...doc.roads,{id:'downtown-boulevard-0',kind:'arterial',width:7.5,points:[{x:-104,z:76},{x:104,z:76}]}]};
assert.equal(doc.riverVersion,1);assert.ok(!doc.roads.some(r=>r.id==='downtown-boulevard-0'));
assert.deepEqual(parseEditorDocument(doc),doc,'river data survives saving');assert.equal(applyDakarRiver(doc),doc,'migration leaves later edits untouched');
const imported={...before,cityId:'topoexport'};assert.equal(applyDakarRiver(imported),imported);
assert.deepEqual(applyDakarRiver(before).objects.filter(o=>!o.sourceId.startsWith('prop:river-')),before.objects,'unrelated existing placements survive');
const oldLamp={id:'old-boulevard-lamp',sourceId:'prop:lamp',position:[0,0,71.6],rotation:[0,0,0],scale:[1,1,1]},upgraded=applyDakarRiver({...before,objects:[...before.objects,oldLamp]});assert.equal(upgraded.objects.find(o=>o.id===oldLamp.id).position[2],68.55,'former boulevard lamp relocates onto bank');
for(const o of doc.objects.filter(o=>o.sourceId==='prop:lamp'))assert.equal(dakarRiverBlocked(doc,o.position[0],o.position[2]),false,'no lamps stand in water');
assert.equal(dakarRiverBlocked(doc,0,76,.3),true);assert.equal(dakarRiverBlocked(doc,107.6,76,.3),true);
for(const x of [-36,36]){assert.equal(dakarRiverBlocked(doc,x,76,.3),false);assert.equal(dakarRiverBlocked(doc,x+7,76,.3),false);assert.equal(dakarRiverBlocked(doc,x+8.8,76,.3),true,'bridge rail blocks walking');}
const moved={...doc,objects:doc.objects.map(o=>o.id==='teranga-river-bridge'?{...o,position:[-60,0,76],rotation:[0,Math.PI,0],scale:[.7,1,1]}:o)};assert.equal(dakarRiverBlocked(moved,-36,76,.3),true);assert.equal(dakarRiverBlocked(moved,-60,76,.3),false);
const hidden={...doc,objects:doc.objects.map(o=>o.sourceId==='prop:river-bridge'?{...o,hidden:true}:o)};assert.equal(dakarRiverBlocked(hidden,36,76,.3),true);
const bridge=createRiverAsset('prop:river-bridge'),bounds=new THREE.Box3().setFromObject(bridge);assert.ok(bounds.min.z<=-9&&bounds.max.z>=9);assert.ok(bounds.max.y>1.3,'visible protective rails');assert.ok(bounds.max.y<1.6,'short bridge keeps neighborhood sightlines');
layout.applyCityEditorDocument({...before,riverVersion:1});const start=layout.CITY_LAYOUT.spawn;const baseline=layout.CITY_LAYOUT.buildings.filter(b=>layout.cityWalkable(layout.cityEntrance(b),.3)&&layout.cityPath(start,layout.cityEntrance(b))).map(b=>b.id);
layout.applyCityEditorDocument(doc);for(const id of baseline){const b=layout.CITY_LAYOUT.buildings.find(b=>b.id===id);assert.ok(layout.cityPath(start,layout.cityEntrance(b)),id+' retains access');}
for(const x of [-36,36]){const route=layout.cityPath({x,z:60},{x,z:92});assert.ok(route);for(let i=1;i<route.length;i++){const a=route[i-1],b=route[i],steps=Math.ceil(Math.hypot(b.x-a.x,b.z-a.z)/.2);for(let j=0;j<=steps;j++)assert.equal(dakarRiverBlocked(doc,a.x+(b.x-a.x)*j/steps,a.z+(b.z-a.z)*j/steps,.3),false,'path remains on dry land or deck');}}
const detour=layout.cityPath({x:0,z:64},{x:0,z:86});assert.ok(detour&&detour.some(p=>Math.abs(p.x)>20),'cross-river walking detours to a bridge');
console.log(JSON.stringify({passed:true,existingReachableDestinations:baseline.length,bridgeCrossings:2,saveRoundTrip:true,transformedBridgeCollision:true,preservedPlacements:before.objects.length}));
