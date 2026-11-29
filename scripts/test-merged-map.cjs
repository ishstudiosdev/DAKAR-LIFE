const fs=require('node:fs'),assert=require('node:assert/strict'),crypto=require('node:crypto'),load=require('./load-ts.cjs');
const root='.local-data/checkpoints/merged-map-20261111',read=f=>JSON.parse(fs.readFileSync(f,'utf8'));
const {parseEditorDocument,isOriginalDakarMap}=load('lib/dakar-editor-data.ts');
const {OPEN_CITY_PROFILES,parseCityKey}=load('lib/dakar-city-profiles.ts');
const doc=parseEditorDocument(fs.readFileSync('public/maps/merged-editor.json','utf8')),report=read('public/maps/merged-source.json');
assert.equal(doc.cityId,'merged');assert.equal(parseCityKey('merged'),'merged');assert.ok(isOriginalDakarMap('merged'));
assert.deepEqual(OPEN_CITY_PROFILES.map(p=>p.name),['Merged Map']);assert.deepEqual(report.conflicts,[]);
assert.deepEqual(doc,parseEditorDocument(fs.readFileSync('public/maps/merged-editor.default.json','utf8')));
const local=read(root+'/before/.local-data/editor-sync/partner.json').document;
for(const field of ['objects','roads','areas']){
 assert.equal(new Set(doc[field].map(o=>o.id)).size,doc[field].length,'Duplicate '+field);
 for(const item of local[field].filter(o=>o.id.startsWith('village-')||o.id==='land-mw2h1k4b-dqez')){
  const merged=doc[field].find(o=>o.id===item.id);assert.ok(merged,'Lost local '+field+':'+item.id);
  if(!/village-(fishing|beached)-boat-/.test(item.id))assert.deepEqual(merged,item,'Local village edit changed: '+item.id);
 }
}
for(const id of ['masalikul-jinaan','colobane-market','yoff-floating-boat-0','merged-neighborhood-environment'])assert.ok(doc.objects.some(o=>o.id===id),'Missing GitHub update '+id);
assert.ok(!doc.objects.some(o=>o.id==='partner-neighborhood-environment'),'Duplicate environment');
for(const o of doc.objects)if(o.assetUrl)assert.ok(fs.existsSync('public'+o.assetUrl),'Missing model '+o.assetUrl);
for(const city of ['dakar','dakar2','partner']){
 const f='public/maps/'+city+'-editor.json';assert.equal(fs.readFileSync(f,'utf8'),fs.readFileSync(root+'/before/'+f,'utf8'),'Source map was overwritten: '+city);
}
for(const a of report.assets)assert.equal(crypto.createHash('sha256').update(fs.readFileSync(a.file)).digest('hex'),a.sha256);
console.log(JSON.stringify({passed:true,objects:doc.objects.length,roads:doc.roads.length,villageObjects:report.mergedVillageObjects,conflicts:report.conflicts.length,archivedMapsPreserved:3}));
