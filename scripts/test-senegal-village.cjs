const assert=require('node:assert/strict'),fs=require('node:fs'),THREE=require('three');
const load=require('./load-ts.cjs');
const {buildVillage,LAND}=require('./build-senegal-village.cjs');
const {parseEditorDocument,containsEditorArea}=load('lib/dakar-editor-data.ts');
const {VILLAGE_ASSETS}=load('lib/senegal-village-catalog.ts');
const {createVillageAsset}=load('lib/senegal-village-art.ts');
const {canBatchEditorObject}=load('lib/dakar-editor-batch.ts');
const live=JSON.parse(fs.readFileSync('.local-data/editor-sync/partner.json','utf8')).document;
const baseline=JSON.parse(fs.readFileSync('public/maps/partner-editor.default.json','utf8'));
const originalLand=structuredClone(live.areas.find(a=>a.id===LAND));delete originalLand.districtId;
const original=live.objects.some(o=>o.id.startsWith('village-'))?{...baseline,areas:[...baseline.areas,originalLand]}:live;
const doc=buildVillage(original),land=doc.areas.find(a=>a.id===LAND);
assert.deepEqual(doc.objects.slice(0,original.objects.length),original.objects,'existing objects preserved');
assert.deepEqual(doc.roads.slice(0,original.roads.length),original.roads,'existing roads preserved');
assert.deepEqual(land.points,original.areas.find(a=>a.id===LAND).points,'user boundary preserved');
assert.deepEqual(parseEditorDocument(doc),doc,'all additions survive save/reload');
const bad=structuredClone(doc);bad.roads.at(-1).surface='lava';assert.throws(()=>parseEditorDocument(bad),/surface/);
const meshes=new Map(),budget={triangles:0,assets:[]};
assert.equal(canBatchEditorObject(createVillageAsset('village:hut-clay')),false,'preserve authored vertex colors through the legacy scene batcher');
for(const asset of VILLAGE_ASSETS){const root=createVillageAsset(asset.id);let count=0,triangles=0;root.traverse(m=>{if(!m.isMesh)return;count++;const a=m.geometry.getAttribute('position');assert.ok(Array.from(a.array).every(Number.isFinite));triangles+=(m.geometry.index?.count??a.count)/3;assert.ok(m.material.vertexColors);});assert.equal(count,1,'one draw call per asset');assert.ok(triangles<15000,asset.id+' exceeds budget');meshes.set(asset.id,root);budget.assets.push({id:asset.id,triangles});}
const additions=doc.objects.filter(o=>o.id.startsWith('village-'));
assert.equal(additions.filter(o=>o.id.startsWith('village-home-')).length,64);
assert.equal(additions.filter(o=>o.sourceId==='village:cow').length,8);
assert.equal(additions.filter(o=>o.sourceId==='village:bull').length,2);
assert.equal(additions.filter(o=>o.id.startsWith('village-fishing-boat-')).length,6);
const notes=[];
for(const o of additions){
 const root=meshes.get(o.sourceId);assert.ok(root,'asset exists: '+o.sourceId);root.position.fromArray(o.position);root.rotation.set(...o.rotation);root.scale.fromArray(o.scale);root.updateMatrixWorld(true);
 const b=new THREE.Box3().setFromObject(root);
 if(o.id.includes('fishing-boat'))assert.ok(!containsEditorArea(land,o.position[0],o.position[2]),'fishing boat must be offshore');
 else if(!o.id.includes('surf'))for(const x of [b.min.x,b.max.x])for(const z of [b.min.z,b.max.z])if(!containsEditorArea(land,x,z))notes.push('Boundary footprint: '+o.id);
 root.traverse(m=>{if(m.isMesh)budget.triangles+=(m.geometry.index?.count??m.geometry.getAttribute('position').count)/3;});
}
// Roof radius plus lane shoulder: every home must leave the public roads open.
const distance=(x,z,a,b)=>{const dx=b.x-a.x,dz=b.z-a.z,t=Math.max(0,Math.min(1,((x-a.x)*dx+(z-a.z)*dz)/(dx*dx+dz*dz)));return Math.hypot(x-a.x-t*dx,z-a.z-t*dz);};
for(const o of additions.filter(o=>o.id.startsWith('village-home-'))){for(const r of doc.roads)for(let i=1;i<r.points.length;i++){const d=distance(o.position[0],o.position[2],r.points[i-1],r.points[i]);if(d<2.7*o.scale[0]+r.width/2+.3)notes.push('Home / lane clearance: '+o.id+' / '+r.id);}}
assert.deepEqual([...new Set(notes)],[]);
assert.ok(budget.triangles<650000,'total village triangle budget');
fs.mkdirSync('output/village',{recursive:true});fs.writeFileSync('output/village/asset-report.json',JSON.stringify(budget,null,2));
console.log(JSON.stringify({pass:true,added:additions.length,homes:64,cattle:10,boats:10,triangles:budget.triangles,checks:'round-trip, old town preserved, boundary footprints, road clearance, offshore boats, geometry/draw-call budgets'}));
