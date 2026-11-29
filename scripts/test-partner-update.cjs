const fs=require('node:fs'),assert=require('node:assert/strict'),load=require('./load-ts.cjs');
const {parseEditorDocument}=load('lib/dakar-editor-data.ts');
const {neighborhoodObstacles}=load('lib/dakar-neighborhood-props.ts');
const doc=parseEditorDocument(fs.readFileSync('public/maps/partner-editor.json','utf8'));
const reset=parseEditorDocument(fs.readFileSync('public/maps/partner-editor.default.json','utf8'));
const checkpoint=JSON.parse(fs.readFileSync('.local-data/checkpoints/partner-update-20261106-145537/partner-sync.json','utf8')).document;
const source=JSON.parse(fs.readFileSync('public/maps/partner-source.json','utf8'));
assert.equal(source.commit,'5764a3e2de011823a8fb78b6ce69b3f53aaa165b');
assert.deepEqual(source.conflicts,[]);
for(const field of ['objects','roads','areas']){
 const current=new Map(doc[field].map(o=>[o.id,o]));
 for(const item of reset[field])assert.deepEqual(current.get(item.id),item,'latest imported entity: '+item.id);
 for(const item of checkpoint[field].filter(o=>o.id.startsWith('village-')||o.id==='land-mw2h1k4b-dqez'))assert.deepEqual(current.get(item.id),item,'local village preserved: '+item.id);
}
for(const id of ['yoff-residential-block','parcelles-residential-block','grand-dakar-residential-block','colobane-market-block','almadies-neighborhood'])assert.ok(doc.areas.some(a=>a.id===id));
assert.equal(doc.objects.filter(o=>o.id.startsWith('village-')).length,168);
const compound=doc.objects.find(o=>o.sourceId==='partner:prop:garden-compound');
assert.ok(neighborhoodObstacles(compound).length);
assert.deepEqual(neighborhoodObstacles(compound),neighborhoodObstacles({...compound,sourceId:'prop:garden-compound'}),'renderer namespace preserves walking obstacles');
for(const o of doc.objects)if(o.assetUrl)assert.ok(fs.existsSync('public'+o.assetUrl),'model exists: '+o.assetUrl);
console.log('Partner update: five neighborhoods, latest import, complete village preservation, model references and walking obstacles pass.');
