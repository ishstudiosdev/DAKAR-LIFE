const assert=require('node:assert/strict'),fs=require('node:fs');
const load=require('./load-ts.cjs');
const {build,distance}=require('./build-coastal-dakar.cjs');
const {parseEditorDocument,containsEditorArea}=load('lib/dakar-editor-data.ts');
const {CITY_BASE_BUILDINGS,applyCityEditorDocument,cityWalkable,cityPath}=load('lib/dakar-city-layout.ts');
const {document:doc,metadata}=build();
assert.deepEqual(doc,build().document,'Generation is deterministic');
assert.deepEqual(parseEditorDocument(JSON.stringify(doc)),doc,'Scene roundtrips');
assert.deepEqual(parseEditorDocument(fs.readFileSync('public/maps/dakar-editor.json','utf8')),doc,'Saved map matches generator');
const land=doc.areas[0];
for(const b of CITY_BASE_BUILDINGS)assert.ok(doc.objects.some(o=>o.id===b.id),'Original identity '+b.id);
for(const o of doc.objects)assert.ok(doc.districts.some(d=>d.id===o.districtId),'District '+o.id);
for(const a of metadata.footprints){for(const dx of [-a.rx,a.rx])for(const dz of [-a.rz,a.rz])assert.ok(containsEditorArea(land,a.x+dx,a.z+dz),'Land footprint '+a.id);for(const r of doc.roads)for(let i=1;i<r.points.length;i++)assert.ok(distance(a,r.points[i-1],r.points[i])>Math.hypot(a.rx,a.rz)+r.width/2,'Road footprint '+a.id);}
for(let i=0;i<metadata.footprints.length;i++)for(let j=i+1;j<metadata.footprints.length;j++){const a=metadata.footprints[i],b=metadata.footprints[j];assert.ok(Math.abs(a.x-b.x)>=a.rx+b.rx||Math.abs(a.z-b.z)>=a.rz+b.rz,'Footprint overlap '+a.id+' / '+b.id);}
const outside=[];for(const r of doc.roads)for(let i=1;i<r.points.length;i++){const a=r.points[i-1],b=r.points[i],n=Math.ceil(Math.hypot(b.x-a.x,b.z-a.z)/3);for(let j=0;j<=n;j++){const t=j/n,x=a.x+(b.x-a.x)*t,z=a.z+(b.z-a.z)*t;if(!containsEditorArea(land,x,z))outside.push(r.id);}}
assert.deepEqual([...new Set(outside)],[],'Road centre lines remain on land');
applyCityEditorDocument(doc);
const main=doc.roads.find(r=>r.id==='corniche-ouest');
for(const p of main.points)assert.ok(cityWalkable(p),'Coastal road walkable');
for(const id of ['route-de-ngor','route-des-almadies']){const p=doc.roads.find(r=>r.id===id).points.at(-1);assert.ok(cityPath(main.points[0],p),'Continuous travel Plateau to '+id);}
console.log(`Coastal Dakar passes: ${doc.objects.length} objects, ${doc.roads.length} roads, ${doc.lots.length} editable plots, geographic land, clear footprints, save/reload and continuous routes.`);
