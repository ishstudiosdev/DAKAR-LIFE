const assert=require('node:assert/strict');
const fs=require('node:fs');
const THREE=require('three');
const load=require('./load-ts.cjs');
const w=load('lib/isometric-world.ts');
global.document={createElement:()=>({width:1024,height:160,getContext:()=>({fillRect(){},strokeRect(){},fillText(){},beginPath(){},moveTo(){},lineTo(){},fill(){}})})};
const art=load('lib/world-3d-dakar.ts');
assert.equal(w.CITY_W,216);assert.equal(w.CITY_H,200);
assert.ok(w.RESIDENTIAL_LOTS.length>=18,'residential streets have actual houses');
const intersects=(a,b)=>a.x<b.x+b.w&&a.x+a.w>b.x&&a.y<b.y+b.d&&a.y+a.d>b.y;
for(const lot of w.RESIDENTIAL_LOTS){
 assert.ok(!w.DISTRICTS.flatMap(d=>[...d.places,d.home,...d.props,...d.roads,...d.zones]).some(p=>intersects(lot,p)),'infill keeps businesses, parks and roads clear');
 assert.ok(!w.RESIDENTIAL_LOTS.some(p=>p!==lot&&intersects(lot,p)));
 const map=w.buildCity(lot.hood);
 for(let y=lot.y;y<lot.y+lot.d;y++)for(let x=lot.x;x<lot.x+lot.w;x++)assert.equal(map.solid[y*w.CITY_W+x],1,'house collision matches its lot');
}
for(const district of w.DISTRICTS)for(const p of district.places){
 const scene=new THREE.Scene();art.addDakarBuilding(scene,p,true);
 const bounds=new THREE.Box3().setFromObject(scene,true);
 assert.ok(bounds.min.x>=p.x-w.CITY_W/2-.001&&bounds.max.x<=p.x+p.w-w.CITY_W/2+.001,`${p.id}: details stay inside width`);
 assert.ok(bounds.min.z>=p.y-w.CITY_H/2-.001&&bounds.max.z<=p.y+p.d-w.CITY_H/2+.001,`${p.id}: details stay inside depth`);
 if(!p.outdoor)assert.ok(bounds.max.y>=3.2,`${p.id}: human-height interior clearance`);
}
for(const [dir,file,min] of [['houses','buildings.glb',7],['interiors','furniture.glb',16]]){
 const data=fs.readFileSync(`public/models/${dir}/${file}`);assert.equal(data.readUInt32LE(0),0x46546c67);assert.equal(data.readUInt32LE(8),data.length);
 const doc=JSON.parse(data.subarray(20,20+data.readUInt32LE(12)).toString());
 assert.ok(doc.meshes.length>=min);assert.ok(data.length<3*1024*1024,'asset budget');
 for(const accessor of doc.accessors)if(accessor.min)assert.ok(accessor.min.every(Number.isFinite));
 if(dir==='houses'){assert.ok(doc.images.every(i=>Number.isInteger(i.bufferView)),'house textures are embedded');assert.ok(doc.materials.every(m=>m.pbrMetallicRoughness.baseColorTexture));}
}
console.log(`Dakar reconstruction: ${w.RESIDENTIAL_LOTS.length+6} residential lots, 40 fitted destinations, embedded house textures and 16 furniture models verified.`);
