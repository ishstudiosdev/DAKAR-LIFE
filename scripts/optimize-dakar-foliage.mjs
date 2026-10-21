import fs from 'node:fs';
import {spawnSync} from 'node:child_process';
import * as THREE from 'three';
import ts from 'typescript';
import assert from 'node:assert/strict';
import {createRequire} from 'node:module';
const source='public/models/foliage/outdoor.glb',output='public/models/foliage/outdoor-browser.glb';
const read=file=>{const b=fs.readFileSync(file);if(b.readUInt32LE(0)!==0x46546c67||b.readUInt32LE(8)!==b.length)throw Error(`Invalid GLB: ${file}`);return {bytes:b.length,json:JSON.parse(b.subarray(20,20+b.readUInt32LE(12)).toString())};};
function inspect(file){const {bytes,json:j}=read(file);const models=[];for(const node of j.nodes){if(node.mesh===undefined)continue;const mesh=j.meshes[node.mesh];models.push({name:node.name,parts:mesh.primitives.length,triangles:mesh.primitives.reduce((sum,p)=>sum+(p.indices===undefined?j.accessors[p.attributes.POSITION].count:j.accessors[p.indices].count)/3,0),bounds:mesh.primitives.map(p=>({min:j.accessors[p.attributes.POSITION].min,max:j.accessors[p.attributes.POSITION].max}))});}return {bytes,triangles:models.reduce((sum,m)=>sum+m.triangles,0),models,images:j.images.length,materials:j.materials.length,names:j.nodes.map(n=>n.name).filter(Boolean)};}
const args=['-i',source,'-o',output,'-si','0.4','-se','0.01','-kn','-km','-noq'];
const proc=spawnSync(process.platform==='win32'?'gltfpack.cmd':'gltfpack',args,{encoding:'utf8',shell:process.platform==='win32'});
if(proc.status!==0)throw Error(proc.stderr||proc.stdout||'gltfpack failed');
const before=inspect(source),after=inspect(output),required=JSON.parse(fs.readFileSync('public/models/foliage/manifest.json','utf8')).models;
for(const name of required)if(!after.names.includes(name))throw Error(`Lost named model ${name}`);
if(after.images!==before.images)throw Error('Embedded textures were lost');
const bounds=after.models.flatMap(m=>m.bounds);
if(bounds.some(b=>!b.min||!b.max||b.min.some(v=>!Number.isFinite(v))||b.max.some(v=>!Number.isFinite(v))))throw Error('Invalid geometry bounds');
if(after.triangles>before.triangles)throw Error('Derivative unexpectedly increases triangles');
function modelBounds(file,name){const {json:j}=read(file),index=j.nodes.findIndex(n=>n.name===name),box=new THREE.Box3();
  const walk=(id,parent)=>{const n=j.nodes[id],matrix=n.matrix?new THREE.Matrix4().fromArray(n.matrix):new THREE.Matrix4().compose(new THREE.Vector3().fromArray(n.translation??[0,0,0]),new THREE.Quaternion().fromArray(n.rotation??[0,0,0,1]),new THREE.Vector3().fromArray(n.scale??[1,1,1]));matrix.premultiply(parent);if(n.mesh!==undefined)for(const p of j.meshes[n.mesh].primitives){const a=j.accessors[p.attributes.POSITION];box.union(new THREE.Box3(new THREE.Vector3().fromArray(a.min),new THREE.Vector3().fromArray(a.max)).applyMatrix4(matrix));}for(const child of n.children??[])walk(child,matrix);};walk(index,new THREE.Matrix4());return {min:box.min.toArray(),max:box.max.toArray(),height:box.max.y-box.min.y};}
const normalizedBounds=required.map(name=>({name,before:modelBounds(source,name),after:modelBounds(output,name)}));
for(const b of normalizedBounds){if(Math.abs(b.after.height-1)>.025||Math.abs(b.after.min[1])>.025)throw Error(`Normalization changed: ${b.name}`);}
const report={command:['gltfpack',...args].join(' '),source,output,simplifyRatio:.4,maxRelativeError:.01,retainedNamedModels:required,trianglesReduction:1-after.triangles/before.triangles,bytesReduction:1-after.bytes/before.bytes,before,after};
report.normalizedBounds=normalizedBounds;
// Exercise the real batching implementation with a deterministic loader fixture.
// This checks spatial visibility bounds and shared ownership without a GPU.
const fixture = new THREE.Group(),model = new THREE.Group();model.name='PalmTree_1';fixture.add(model);
const leafMaterial=new THREE.MeshStandardMaterial({color:0x99cc66,alphaTest:.5});leafMaterial.name='PalmTree_Leaves';
model.add(new THREE.Mesh(new THREE.BoxGeometry(.6,1,.6),leafMaterial));
let loadedUrl='';
class FixtureLoader {async loadAsync(url){loadedUrl=url;return {scene:fixture};}}
const code=ts.transpileModule(fs.readFileSync('lib/world-3d-foliage.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}}).outputText;
const module={exports:{}};
new Function('module','exports','require',code)(module,module.exports,name=>name==='three'?THREE:name.includes('GLTFLoader')?{GLTFLoader:FixtureLoader}:{});
const scene=new THREE.Scene();
const handle=module.exports.addWorld3DFoliage(scene,[-1,1,25].map(x=>({model:'PalmTree_1',x,y:0,height:2,rotation:0})),0,0,{url:'/models/foliage/outdoor-browser.glb',cellSize:24,castShadows:false});
await handle.ready;
assert.equal(loadedUrl,'/models/foliage/outdoor-browser.glb');assert.equal(handle.group.userData.status,'ready');assert.equal(handle.group.children.length,3);
assert.equal(new Set(handle.group.children.map(b=>b.geometry)).size,1,'cells share a single transformed source geometry');
for(const batch of handle.group.children){assert.equal(batch.castShadow,false);assert(batch.boundingSphere.radius<2,'cell batches retain tight bounds');assert.equal(batch.material.alphaToCoverage,true);assert.equal(batch.material.transparent,false);}
let disposedCount=0;handle.group.children[0].geometry.addEventListener('dispose',()=>disposedCount++);
handle.dispose();handle.dispose();assert.equal(disposedCount,1,'shared geometry disposes exactly once');
report.runtimeChecks={spatialCells:3,sharedGeometries:1,tightBoundingSpheres:true,alphaToCoverage:true,shadowOption:true,idempotentDisposal:true};
const load=createRequire(import.meta.url)('./load-ts.cjs'),layout=load('lib/dakar-city-layout.ts');
const art=fs.readFileSync('lib/dakar-city-art.ts','utf8'),start=art.indexOf('const foliage:FoliagePlacement[]=[];'),end=art.indexOf('// Cables, insulators',start);
if(start>=0&&end>start){
  const planting=ts.transpileModule(art.slice(start,end),{compilerOptions:{target:ts.ScriptTarget.ES2020}}).outputText;
  const placements=new Function('CITY_LAYOUT','cityWalkable','cityEntrance','THREE','lamp','kit','streetProps',planting+';return foliage;')(layout.CITY_LAYOUT,layout.cityWalkable,layout.cityEntrance,THREE,()=>{},null,null);
  const modelStats=(file,name)=>{const {json:j}=read(file),stats={triangles:0,parts:0};const walk=id=>{const n=j.nodes[id];if(n.mesh!==undefined)for(const p of j.meshes[n.mesh].primitives){stats.parts++;stats.triangles+=(p.indices===undefined?j.accessors[p.attributes.POSITION].count:j.accessors[p.indices].count)/3;}for(const child of n.children??[])walk(child);};walk(j.nodes.findIndex(n=>n.name===name));return stats;};
  const counts={};for(const p of placements)counts[p.model]=(counts[p.model]??0)+1;
  const cells=new Map();for(const p of placements){const key=`${p.model}:${Math.floor(p.x/24)}:${Math.floor(p.y/24)}`;cells.set(key,p.model);}
  report.cityEstimate={placements:placements.length,counts,sourceTriangles:0,browserTriangles:0,wholeCitySourceBatches:0,spatialBrowserBatches:0,spatialModelCells:cells.size};
  for(const [name,count]of Object.entries(counts)){const a=modelStats(source,name),b=modelStats(output,name);report.cityEstimate.sourceTriangles+=a.triangles*count;report.cityEstimate.browserTriangles+=b.triangles*count;report.cityEstimate.wholeCitySourceBatches+=a.parts;}
  for(const name of cells.values())report.cityEstimate.spatialBrowserBatches+=modelStats(output,name).parts;
}
fs.mkdirSync('artifacts/dakar-city',{recursive:true});fs.writeFileSync('artifacts/dakar-city/foliage-optimization.json',JSON.stringify(report,null,2)+'\n');
console.log(JSON.stringify({beforeTriangles:before.triangles,afterTriangles:after.triangles,beforeBytes:before.bytes,afterBytes:after.bytes,retainedModels:required.length},null,2));
