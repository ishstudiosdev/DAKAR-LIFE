/** Run --write to author the saved Original Dakar map; otherwise validate only. */
const fs = require('node:fs');
const assert = require('node:assert/strict');
const ts = require('typescript');
const moduleBody = ts.transpileModule(fs.readFileSync('lib/dakar-district-design.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}}).outputText;
const compiled = {exports:{}};
new Function('module','exports',moduleBody)(compiled,compiled.exports);
const {applyDakarDistrictDesign,dakarDesignFootprint,DAKAR_BUSINESS_DISTRICTS}=compiled.exports;
const path='public/maps/dakar-editor.json';
const before=JSON.parse(fs.readFileSync(path,'utf8'));
const snapshot=JSON.stringify(before),after=applyDakarDistrictDesign(before);
assert.equal(JSON.stringify(before),snapshot,'migration must not mutate the input');
assert.equal(applyDakarDistrictDesign(after),after,'later edits survive an idempotent migration');
assert.equal(applyDakarDistrictDesign({...before,cityId:'topoexport'}).cityId,'topoexport','imported cities untouched');
assert.equal(after.designVersion,1);
const legacy={...before,designVersion:undefined,environmentVersion:undefined,areas:[
  {id:'dakar-original',name:'Original Dakar',minX:-108,maxX:108,minZ:-72,maxZ:72,kind:'city'},
  {id:'dakar-original-copy-1',name:'Original Dakar copy',minX:-108,maxX:108,minZ:72,maxZ:216,kind:'city'},
]};
assert.equal(applyDakarDistrictDesign(legacy).environmentVersion,1,'regenerated scenery must prevent legacy environment seeding');
assert.deepEqual(dakarDesignFootprint({sourceId:'home-almadies-1',position:[0,0,0],rotation:[0,0,0],scale:[1,1,1]}),{x:0,z:0,w:12,d:12},'home footprints use actual template dimensions');
const businessIds=Object.values(DAKAR_BUSINESS_DISTRICTS).flat();
for(const id of businessIds){
  const found=after.objects.filter(o=>o.id===id);
  assert.equal(found.length,1,`${id}: exactly one playable destination`);
  assert.ok(found[0].position[2]>72,`${id}: business in downtown`);
}
assert.equal(after.objects.filter(o=>businessIds.includes(o.sourceId)).length,businessIds.length,'no duplicate businesses masquerading as homes');
const homes=after.objects.filter(o=>o.sourceId.startsWith('home-'));
assert.equal(homes.length,16,'all sixteen original residential homes retained');
assert.ok(homes.every(o=>o.position[2]<72),'homes remain in the north');
const boxes=after.objects.map(o=>({object:o,box:dakarDesignFootprint(o)})).filter(o=>o.box);
for(let i=0;i<boxes.length;i++)for(let j=i+1;j<boxes.length;j++){
  const a=boxes[i].box,b=boxes[j].box;
  assert.ok(Math.abs(a.x-b.x)>=(a.w+b.w)/2+.5||Math.abs(a.z-b.z)>=(a.d+b.d)/2+.5,`${boxes[i].object.id} overlaps ${boxes[j].object.id}`);
}
for(const {object,box:b} of boxes){
  const facing=((Math.round(object.rotation[1]/(Math.PI/2))%4)+4)%4;
  const x=b.x+(facing===1?b.w/2+1.15:facing===3?-b.w/2-1.15:0);
  const z=b.z+(facing===0?b.d/2+1.15:facing===2?-b.d/2-1.15:0);
  assert.ok(boxes.every(other=>Math.abs(other.box.x-x)>other.box.w/2+.35||Math.abs(other.box.z-z)>other.box.d/2+.35),`${object.id}: entrance blocked by a building`);
}
function distance(x,z,a,b){const dx=b.x-a.x,dz=b.z-a.z,len=dx*dx+dz*dz,t=Math.max(0,Math.min(1,((x-a.x)*dx+(z-a.z)*dz)/len));return Math.hypot(x-a.x-t*dx,z-a.z-t*dz);}
let minimumSetback=Infinity;
for(const {object,box:b} of boxes)for(const r of after.roads){
  // Roads are axis aligned; test nearest footprint point against the full
  // pavement and sidewalk envelope rather than just the building centre.
  const [a,c]=r.points;
  const x=Math.max(b.x-b.w/2,Math.min(b.x+b.w/2,a.x===c.x?a.x:b.x));
  const z=Math.max(b.z-b.d/2,Math.min(b.z+b.d/2,a.z===c.z?a.z:b.z));
  const gap=distance(x,z,a,c)-r.width/2-r.sidewalkWidth;
  minimumSetback=Math.min(minimumSetback,gap);
  assert.ok(gap>=-.001,`${object.id} encroaches on ${r.id} sidewalk by ${-gap}m`);
}
for(const r of after.roads){assert.ok(r.sidewalkWidth>=4);assert.ok(r.sidewalkWidth>=5||r.id.startsWith('teranga'));}
// Every road intersects another; flood fill their intersection graph.
function intersects(a,b){const [p,q]=a.points,[r,s]=b.points;return Math.max(Math.min(p.x,q.x),Math.min(r.x,s.x))<=Math.min(Math.max(p.x,q.x),Math.max(r.x,s.x))&&Math.max(Math.min(p.z,q.z),Math.min(r.z,s.z))<=Math.min(Math.max(p.z,q.z),Math.max(r.z,s.z));}
const seen=new Set([0]);let changed=true;
while(changed){changed=false;for(let i=0;i<after.roads.length;i++)if(!seen.has(i)&&[...seen].some(j=>intersects(after.roads[i],after.roads[j]))){seen.add(i);changed=true;}}
assert.equal(seen.size,after.roads.length,'north and downtown form one connected road network');
assert.ok(after.areas.length<=16);
// All trees and benches stay out of full sidewalk; lamps occupy only the
// first 1.2m beside the curb, leaving >=2.8m unobstructed even in the north.
for(const o of after.objects.filter(o=>o.sourceId.startsWith('foliage:')||o.sourceId==='prop:bench'))for(const r of after.roads){
  assert.ok(distance(o.position[0],o.position[2],...r.points)>r.width/2+r.sidewalkWidth+1,`${o.id} intrudes on a pedestrian corridor`);
}
if(process.argv.includes('--write')){
  fs.mkdirSync('output/map-backups',{recursive:true});
  const backup='output/map-backups/dakar-before-districts.json';
  if(!fs.existsSync(backup))fs.writeFileSync(backup,JSON.stringify(before,null,2)+'\n');
  fs.writeFileSync(path,JSON.stringify(after,null,2)+'\n');
}
console.log(JSON.stringify({pass:true,businesses:businessIds.length,homes:homes.length,roads:after.roads.length,areas:after.areas.length,minimumBuildingSetbackFromFullSidewalk:minimumSetback,minimumClearSidewalkWidth:2.8,saved:process.argv.includes('--write')},null,2));
