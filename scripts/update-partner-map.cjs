const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict'),{execFileSync}=require('node:child_process');
const load=require('./load-ts.cjs');
const {parseEditorDocument}=load('lib/dakar-editor-data.ts');
const git=args=>execFileSync('git',['-c','safe.directory='+process.cwd().replaceAll('\\','/'),...args],{maxBuffer:200000000});
const hash=data=>crypto.createHash('sha256').update(data).digest('hex');
const commit=git(['rev-parse','origin/codex/partner-city-active']).toString().trim();
const snapshot='lib/partner-map-snapshot';
const names=['dakar-yoff','dakar-parcelles','dakar-grand-dakar','dakar-colobane','dakar-almadies','dakar-yoff-art','dakar-parcelles-art','dakar-colobane-art','dakar-editor-objects','dakar-city-art'];
function prepare(){
 fs.mkdirSync(snapshot,{recursive:true});const imported=[];
 for(const name of names){
  const file='lib/'+name+'.ts',data=git(['show',commit+':'+file]);let text=data.toString('utf8');
  text=text.replace(/from (['"])\.\/([^'"]+)\1/g,(all,quote,target)=>`from ${quote}${names.includes(target)?'./':'../'}${target}${quote}`);
  text=text.replace(/import\((['"])\.\/([^'"]+)\1\)/g,(all,quote,target)=>`import(${quote}${names.includes(target)?'./':'../'}${target}${quote})`);
  if(name==='dakar-city-art'){
   const start=text.indexOf('  const yoffCoast='),end=text.indexOf('  for(const r of CITY_LAYOUT.roads)',start);assert.ok(start>0&&end>start);
   const details=text.slice(start,end);
   text+='\n/** Materialized partner scene details, isolated from the other maps. */\nexport function createPartnerNeighborhoodEnvironment(document:import("../dakar-editor-data").EditorDocument,materials:DakarMaterialLibrary){\nconst kit=new CityKit(),root=new THREE.Group(),ground=root,streetProps=root,editableDocument=document,isOriginalDakar=true;\n'+details+'\napplyDakarMaterials(root,materials,"paving");return root;\n}\n';
  }
  if(name==='dakar-editor-objects'){
   text=text.replace('createEditorBuilding, createEditorStreetProp','createEditorBuilding, createEditorStreetProp, createPartnerNeighborhoodEnvironment');
   text=text.replace("if(item.sourceId==='prop:almadies-v-billboard')", "if(item.sourceId==='prop:partner-neighborhood-environment'){root.add(createPartnerNeighborhoodEnvironment({version:1,cityId:'dakar',objects:[{...item,id:'yoff-house-1'},{...item,id:'parcelles-house-1'},{...item,id:'grand-dakar-house-1'},{...item,id:'colobane-market'}]},materials));}\n  else if(item.sourceId==='prop:almadies-v-billboard')");
  }
  fs.writeFileSync(snapshot+'/'+name+'.ts',text);imported.push({file:snapshot+'/'+name+'.ts',source:file,sourceSha256:hash(data),sha256:hash(Buffer.from(text))});
 }
 const assets=git(['diff','--name-only','967f3fd',commit,'--','public/models/dakar-city']).toString().trim().split('\n').filter(Boolean);
 for(const file of assets){const data=git(['show',commit+':'+file]);if(fs.existsSync(file))assert.equal(hash(fs.readFileSync(file)),hash(data),'Existing asset differs: '+file);else fs.writeFileSync(file,data);imported.push({file,source:file,sha256:hash(data)});}
 fs.mkdirSync('output/partner-update',{recursive:true});fs.writeFileSync('output/partner-update/imported.json',JSON.stringify(imported,null,2));
 return imported;
}
function incoming(){
 const raw=git(['show',commit+':public/maps/dakar-editor.json']);let doc=parseEditorDocument(JSON.parse(raw));
 doc=load('lib/dakar-monument-park.ts').applyDakarMonumentPark(doc);
 for(const [name,fns] of [
  ['dakar-yoff',['applyDakarYoff']],['dakar-parcelles',['applyDakarParcelles']],['dakar-grand-dakar',['applyGrandDakar']],['dakar-colobane',['applyDakarColobane']],
  ['dakar-almadies',['applyDakarAlmadies','applyAlmadiesHouseRow','sizeAlmadiesCourtyardHouses','updateAlmadiesVillaRow','addAlmadiesFourthVilla','addAlmadiesCoastalVilla','addAlmadiesHotel','addAlmadiesSupermarket','addAlmadiesVHomes']]])for(const fn of fns)doc=load(snapshot+'/'+name+'.ts')[fn](doc);
 const previous=JSON.parse(fs.readFileSync('public/maps/partner-editor.default.json','utf8'));
 const hills=previous.objects.filter(o=>o.id.startsWith('partner-mamelles-hill-'));
 assert.equal(hills.length,2);
 doc.cityId='partner';doc.objects.push(...hills);
 return {doc:parseEditorDocument(doc),sourceHash:hash(raw)};
}
function merge(base,local,remote){
 const result={...remote},conflicts=[];
 for(const field of ['objects','roads','areas','districts','lots','prefabs']){
  const old=new Map((base[field]??[]).map(o=>[o.id,o])),ours=new Map((local[field]??[]).map(o=>[o.id,o])),theirs=new Map((remote[field]??[]).map(o=>[o.id,o]));
  const values=[];for(const item of remote[field]??[]){const before=old.get(item.id),current=ours.get(item.id);if(before&&JSON.stringify(before)===JSON.stringify(item)){if(current)values.push(current);}else{if(before&&current&&JSON.stringify(current)!==JSON.stringify(before)&&JSON.stringify(current)!==JSON.stringify(item))conflicts.push(field+':'+item.id);values.push(item);}}
  for(const item of local[field]??[])if(!old.has(item.id)&&!theirs.has(item.id))values.push(item);
  if(values.length||remote[field]!==undefined||local[field]!==undefined)result[field]=values;
 }
 return {document:parseEditorDocument(result),conflicts};
}
function adapt(doc){return parseEditorDocument({...doc,objects:[...doc.objects.map(o=>o.sourceId.startsWith('village:')||o.id.startsWith('partner-mamelles-hill-')?o:{...o,sourceId:'partner:'+o.sourceId}),{id:'partner-neighborhood-environment',sourceId:'partner:prop:partner-neighborhood-environment',position:[0,0,0],rotation:[0,0,0],scale:[1,1,1]}]});}
module.exports={merge,adapt,incoming};
if(require.main===module)(async()=>{
 if(JSON.parse(fs.readFileSync('public/maps/partner-source.json','utf8')).commit===commit){console.log(JSON.stringify({upToDate:true,commit}));return;}
 const imported=prepare(),{doc,sourceHash}=incoming(),base=JSON.parse(fs.readFileSync('public/maps/partner-editor.default.json','utf8'));
 const local=JSON.parse(fs.readFileSync('.local-data/editor-sync/partner.json','utf8')).document;
 const merged=merge(base,local,doc),document=adapt(merged.document),reset=adapt(doc);
 const preservation=Object.fromEntries(['public/maps/dakar-editor.json','public/maps/dakar2-editor.json','public/maps/dakar2-editor.default.json'].map(f=>[f,hash(fs.readFileSync(f,'utf8').replaceAll('\r\n','\n'))]));
 fs.writeFileSync('output/partner-update/proposed.json',JSON.stringify(document,null,2)+'\n');fs.writeFileSync('output/partner-update/reset.json',JSON.stringify(reset,null,2)+'\n');
 const oldSource=JSON.parse(fs.readFileSync('public/maps/partner-source.json','utf8'));
 const provenance={...oldSource,commit,sourceMapSha256:sourceHash,objects:reset.objects.length,roads:reset.roads.length,areas:reset.areas.length,imported:[...oldSource.imported,...imported],preserved:preservation,localAdditions:{village:document.objects.filter(o=>o.id.startsWith('village-')).length},conflicts:merged.conflicts,upstreamObjects:doc.objects.length};
 fs.writeFileSync('output/partner-update/provenance.json',JSON.stringify(provenance,null,2)+'\n');
 console.log(JSON.stringify({commit,upstreamObjects:doc.objects.length,objects:document.objects.length,roads:document.roads.length,areas:document.areas.length,village:provenance.localAdditions.village,conflicts:merged.conflicts,assets:imported.filter(x=>x.file.endsWith('.glb')).length,prepared:true}));
})().catch(error=>{console.error(error);process.exitCode=1;});
