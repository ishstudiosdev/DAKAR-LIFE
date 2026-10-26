const assert=require('node:assert/strict'),load=require('./load-ts.cjs'),doc=require('../public/maps/dakar-editor.json');
const {applyDakarGardenCity}=load('lib/dakar-garden-city.ts'),{parseEditorDocument}=load('lib/dakar-editor-data.ts'),{isFrontageBusiness}=load('lib/dakar-business-frontages.ts'),{neighborhoodObstacles}=load('lib/dakar-neighborhood-props.ts'),layout=load('lib/dakar-city-layout.ts');
assert.deepEqual(parseEditorDocument(doc),doc);assert.equal(applyDakarGardenCity(doc),doc);
const imported={...doc,cityId:'topoexport',gardenCityVersion:undefined};assert.equal(applyDakarGardenCity(imported),imported);
const businesses=doc.objects.filter(isFrontageBusiness);assert.equal(businesses.length,51);assert.ok(businesses.every(o=>o.position[2]>82));
const homes=doc.objects.filter(o=>o.sourceId.startsWith('home-'));assert.equal(homes.length,22);assert.ok(homes.every(o=>o.position[2]<70));
for(const id of ['wave','salon','sandaga-market','fashion','record-shop','furniture','delivery-hub','tech-campus','city-hall','boat-workshop','grand-theatre','dance-school'])assert.equal(doc.objects.find(o=>o.id===id).sourceId,id,'business identity preserved: '+id);
for(const id of ['grand-theatre','dance-school'])assert.ok(doc.objects.find(o=>o.id===id).position[0]>36,'arts venues belong in east district');
assert.ok(!doc.objects.some(o=>o.sourceId.startsWith('foliage:')));
for(const o of doc.objects.filter(o=>o.sourceId==='prop:garden-compound')){const x=o.position[0]+Math.sin(o.rotation[1])*8,z=o.position[2]+Math.cos(o.rotation[1])*8;assert.ok(neighborhoodObstacles(o).every(r=>x<r.x-.35||x>r.x+r.w+.35||z<r.z-.35||z>r.z+r.d+.35),'gate remains open');}
layout.applyCityEditorDocument(doc);let reached=0;for(const b of layout.CITY_LAYOUT.buildings){const p=layout.cityEntrance(b);assert.ok(layout.cityWalkable(p,.35),b.id+' entrance');assert.ok(layout.cityPath(layout.CITY_LAYOUT.spawn,p),b.id+' route');reached++;}
console.log(JSON.stringify({passed:true,businesses:businesses.length,homes:homes.length,reachable:reached,importedMapsPreserved:true}));
