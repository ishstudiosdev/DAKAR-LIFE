const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto'),assert=require('node:assert/strict'),{execFileSync}=require('node:child_process');
const root='.local-data/checkpoints/merged-map-20261111',source=root+'/github',snapshot='lib/merged-map-snapshot';
const git=args=>execFileSync('git',['-c','safe.directory='+process.cwd().replaceAll('\\','/'),...args],{maxBuffer:250000000});
const commit=fs.readFileSync(root+'/github-commit.txt','utf8').trim();
const write=(f,data)=>{fs.mkdirSync(path.dirname(f),{recursive:true});fs.writeFileSync(f,data);};
const json=(f,v)=>write(f,JSON.stringify(v,null,2)+'\n');
const read=f=>JSON.parse(fs.readFileSync(f,'utf8'));
const hash=b=>crypto.createHash('sha256').update(b).digest('hex');
const names=fs.readdirSync(source+'/lib').filter(f=>f.endsWith('.ts')&&!['dakar-city-layout.ts','gltf-texture-fallback.ts'].includes(f));
const internal=new Set(names.map(f=>f.slice(0,-3)).concat(['dakar-village-snapshot.json','dakar-yoff-source-profile.json']));
fs.mkdirSync(snapshot,{recursive:true});
for(const file of names){
 let text=fs.readFileSync(source+'/lib/'+file,'utf8');
 text=text.replace(/(from\s*|import\()(['"])\.\/([^'"]+)\2/g,(all,prefix,q,target)=>prefix+q+(internal.has(target)?'./':'../')+target+q);
 if(file==='dakar-city-art.ts'){
  const start=text.indexOf('  const yoffCoast='),end=text.indexOf('  for(const r of CITY_LAYOUT.roads)',start);assert.ok(start>0&&end>start);
  let details=text.slice(start,end);
  // Ocean and shoreline are scene-owned static editor geometry; the game animation loop is separate.
  details=details.replace('document.createElement','globalThis.document.createElement');
  text+='\n/** GitHub neighborhood details materialized for the merged editor map. */\nexport function createMergedNeighborhoodEnvironment(editableDocument:import("../dakar-editor-data").EditorDocument,materials:DakarMaterialLibrary){\nconst kit=new CityKit(),root=new THREE.Group(),ground=root,streetProps=root,isOriginalDakar=true,disposed=false;\n'+details+'\nconst water=createStylizedDakarWater();const sea=new THREE.Mesh(new THREE.PlaneGeometry(4000,4000),water.material);sea.rotation.x=-Math.PI/2;sea.position.y=-.23;sea.name="Merged Dakar ocean";root.add(sea);\napplyDakarMaterials(root,materials,"paving");root.traverse(o=>{if(o instanceof THREE.Mesh)o.userData.preventStaticBake=true;});return root;\n}\n';
 }
 if(file==='dakar-editor-objects.ts'){
  text=text.replace('createEditorBuilding, createEditorStreetProp','createEditorBuilding, createEditorStreetProp, createMergedNeighborhoodEnvironment');
  const marker="if(item.sourceId==='prop:almadies-v-billboard')";assert.ok(text.includes(marker));
  text=text.replace(marker,"if(item.sourceId==='prop:merged-neighborhood-environment'){root.add(createMergedNeighborhoodEnvironment({version:1,cityId:'merged',objects:[{...item,id:'yoff-house-1'},{...item,id:'parcelles-house-1'},{...item,id:'grand-dakar-house-1'},{...item,id:'colobane-market'},{...item,id:'masalikul-jinaan'}],areas:[{id:'dakar-fishing-village',name:'Village',minX:-128,maxX:120,minZ:-307,maxZ:-72}]},materials));}\n  else "+marker);
 }
 write(snapshot+'/'+file,text);
}
for(const file of ['dakar-village-snapshot.json','dakar-yoff-source-profile.json'])write(snapshot+'/'+file,fs.readFileSync(source+'/lib/'+file));
const load=require('./load-ts.cjs'),{parseEditorDocument}=load('lib/dakar-editor-data.ts');
const strip=d=>({...d,cityId:'dakar',objects:d.objects.filter(o=>o.id!=='partner-neighborhood-environment').map(o=>({...o,sourceId:o.sourceId.replace(/^partner:/,'')}))});
const base=strip(read('public/maps/partner-editor.default.json'));
const sync=read('.local-data/editor-sync/partner.json');
const local=strip(sync.document);
let remote=read(source+'/public/maps/dakar-editor.json');
for(const [name,fns] of [
 ['dakar-monument-park',['applyDakarMonumentPark']],['dakar-yoff',['applyDakarYoff']],['dakar-parcelles',['applyDakarParcelles']],['dakar-grand-dakar',['applyGrandDakar']],['dakar-colobane',['applyDakarColobane']],['dakar-almadies',['applyDakarAlmadies','applyAlmadiesHouseRow','sizeAlmadiesCourtyardHouses','updateAlmadiesVillaRow','addAlmadiesFourthVilla','addAlmadiesCoastalVilla','addAlmadiesHotel','addAlmadiesSupermarket','addAlmadiesVHomes']],['dakar-village',['addDakarVillage']],['dakar-masalikul',['addMasalikulJinaan']]
])for(const fn of fns)remote=load(snapshot+'/'+name+'.ts')[fn](remote);
// These hills were explicitly fitted when Partner Dakar was imported, and are retained.
for(const o of base.objects.filter(o=>o.id.startsWith('partner-mamelles-hill-')))if(!remote.objects.some(r=>r.id===o.id))remote.objects.push(o);
// The partner used the published village as the starting point for upgraded boats.
const village=read(source+'/lib/dakar-village-snapshot.json');
for(const field of ['objects','roads'])for(const item of village[field])if(!base[field].some(o=>o.id===item.id))base[field].push(item);
// Keep the user's authored village polygons/finishes rather than a second overlapping slab.
remote.areas=remote.areas.filter(a=>a.id!=='dakar-fishing-village');
const conflicts=[],changes=[],equal=(a,b)=>JSON.stringify(a)===JSON.stringify(b);
function mergeValue(b,l,r,key){
 if(equal(l,r))return l;
 if(equal(l,b))return r;
 if(equal(r,b))return l;
 if(l&&r&&typeof l==='object'&&typeof r==='object'&&!Array.isArray(l)&&!Array.isArray(r)){
  const result={};for(const k of new Set([...Object.keys(b||{}),...Object.keys(l),...Object.keys(r)])){const v=mergeValue(b?.[k],l[k],r[k],key+'.'+k);if(v!==undefined)result[k]=v;}return result;
 }
 conflicts.push({field:key,base:b,local:l,remote:r,resolution:'local'});return l;
}
const result={...local,cityId:'merged'};
for(const field of ['objects','roads','areas','districts','lots','prefabs']){
 const bm=new Map((base[field]||[]).map(o=>[o.id,o])),lm=new Map((local[field]||[]).map(o=>[o.id,o])),rm=new Map((remote[field]||[]).map(o=>[o.id,o]));
 const values=[];
 for(const id of new Set([...lm.keys(),...rm.keys(),...bm.keys()])){
  const b=bm.get(id),l=lm.get(id),r=rm.get(id);
  let value;
  if(b&&!r&&l&&equal(b,l))value=undefined;
  else if(b&&!r&&l&&!equal(b,l)){value=l;conflicts.push({field:field+':'+id,resolution:'local edit retained against upstream deletion'});}
  else if(b&&!l&&r){value=undefined;if(!equal(b,r))conflicts.push({field:field+':'+id,resolution:'local deletion retained'});}
  else value=mergeValue(b,l,r,field+':'+id);
  if(value)values.push(value);
  if(!equal(value,l))changes.push({field,id,action:!l?'added':!value?'removed':'updated'});
 }
 if(values.length||local[field]!==undefined||remote[field]!==undefined)result[field]=values;
}
result.objects=result.objects.map(o=>o.sourceId.startsWith('village:')||o.id.startsWith('partner-mamelles-hill-')?o:{...o,sourceId:'merged:'+o.sourceId});
result.objects.push({id:'merged-neighborhood-environment',sourceId:'merged:prop:merged-neighborhood-environment',position:[0,0,0],rotation:[0,0,0],scale:[1,1,1]});
const document=parseEditorDocument(result);
const refs=new Set();
for(const o of document.objects)if(o.assetUrl)refs.add(o.assetUrl);else if(o.sourceId==='merged:prop:yoff-mosque')refs.add('/models/dakar-city/yoff-mosque.glb');
for(const file of names){const text=fs.readFileSync(source+'/lib/'+file,'utf8');for(const m of text.matchAll(/['"](\/(?:models|materials)\/[a-zA-Z0-9_./-]+\.(?:glb|jpg|png))['"]/g))refs.add(m[1]);}
const assets=[];
for(const url of refs){
 const file='public'+url;
 // Existing assets keep their original loader compatibility. Fetch new assets from this exact commit.
 if(fs.existsSync(file))continue;
 try{const bytes=git(['show',commit+':'+file]);write(file,bytes);assets.push({file,sha256:hash(bytes)});}catch(error){throw Error('Missing required asset '+file+': '+error.message);}
}
json(root+'/proposed.json',document);json(root+'/upstream-materialized.json',remote);
const report={name:'Merged Map',commit,branch:'origin/codex/partner-city-active',foundation:'Partner Dakar',localRevision:sync.revision,objects:document.objects.length,roads:document.roads?.length,areas:document.areas?.length,localVillageObjects:local.objects.filter(o=>o.id.startsWith('village-')).length,mergedVillageObjects:document.objects.filter(o=>o.id.startsWith('village-')).length,conflicts,changes,assets,snapshotFiles:names};
json(root+'/merge-report.json',report);
console.log(JSON.stringify({...report,changes:changes.length,snapshotFiles:names.length}));
