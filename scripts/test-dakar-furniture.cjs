const assert = require('node:assert/strict');
const path = require('node:path');
const fs = require('node:fs');
const THREE = require('three');
const load = require('./load-ts.cjs');
const {createMaterialLibrary,measure,shapeSignature,dispose} = require('./export-dakar-furniture.cjs');
const root=path.resolve(__dirname,'..');
const {FURNITURE_CATALOG:catalog,getFurnitureDefinition}=load(path.join(root,'lib/furniture-catalog.ts'));
const {createDakarFurniture}=load(path.join(root,'lib/dakar-furniture-art.ts'));
assert.equal(catalog.length,94,'All furnishing briefs are present');
assert.equal(new Set(catalog.map(d=>d.id)).size,catalog.length,'Stable catalog IDs are unique');
let totalTriangles=0,maxTriangles=0,maxDraws=0;
const profiles=[];
for(const definition of catalog){
  assert.equal(getFurnitureDefinition('furniture:'+definition.id),definition);
  assert.ok(definition.dimensions.every(n=>Number.isFinite(n)&&n>0&&n<4));
  const model=createDakarFurniture(definition.id,createMaterialLibrary(),definition.defaultColor);
  const stats=measure(model);
  profiles.push({id:definition.id,category:definition.category,signature:shapeSignature(model)});
  assert.equal(stats.invalid,0,definition.id+' has finite position/normal/UV attributes');
  assert.equal(stats.missingUVs,0,definition.id+' has texture UVs');
  assert.ok(stats.triangles>0 && stats.draws>0,definition.id+' renders geometry');
  assert.ok(Math.abs(stats.bounds.min[1])<.015,definition.id+' rests at local floor pivot: '+stats.bounds.min[1]);
  for(let axis=0;axis<3;axis++){
    const actual=stats.bounds.size[axis],expected=definition.dimensions[axis];
    assert.ok(Math.abs(actual-expected)<.00001,`${definition.id} axis ${axis}: ${actual.toFixed(6)}m should match ${expected}m brief`);
  }
  assert.ok(stats.triangles<=40000,definition.id+' exceeds 40k single-prop triangle budget: '+stats.triangles);
  assert.ok(stats.draws<=18,definition.id+' exceeds 18-material budget: '+stats.draws);
  totalTriangles+=stats.triangles;maxTriangles=Math.max(maxTriangles,stats.triangles);maxDraws=Math.max(maxDraws,stats.draws);
  dispose(model);
}
// Rugs, beds, plants, lights and small props must not silently use a scaled table fallback.
const tableProfiles=new Set(profiles.filter(item=>item.category==='table').map(item=>item.signature));
for(const item of profiles.filter(item=>!['table','seating'].includes(item.category))){
  assert.ok(!tableProfiles.has(item.signature),`${item.id} has table geometry despite being ${item.category}`);
}
// Independent instances must remain safe for recoloring/deletion in the map editor.
assert.throws(()=>createDakarFurniture('missing-catalog-piece',createMaterialLibrary()),/Unknown Dakar furniture id/,'Unknown items must never silently render a table');
const a=createDakarFurniture(catalog[0].id,createMaterialLibrary()),b=createDakarFurniture(catalog[0].id,createMaterialLibrary());
const ma=[],mb=[];a.traverse(o=>{if(o.isMesh)ma.push(o);});b.traverse(o=>{if(o.isMesh)mb.push(o);});
assert.notEqual(ma[0].geometry,mb[0].geometry,'Editor copies own geometry');
assert.notEqual(ma[0].material,mb[0].material,'Editor copies own recolorable materials');
const previousColor=mb[0].material.color.getHex();ma[0].material.color.set('#ff0000');assert.equal(mb[0].material.color.getHex(),previousColor,'Recoloring one copy leaves the other untouched');
dispose(a);assert.ok(mb[0].geometry.getAttribute('position').count>0);dispose(b);
const manifestPath=path.join(root,'public/models/furniture/manifest.json');
if(fs.existsSync(manifestPath)){
  const manifest=JSON.parse(fs.readFileSync(manifestPath,'utf8'));assert.equal(manifest.items.length,catalog.length);
  for(const item of manifest.items){
    const binary=fs.readFileSync(path.join(root,'public',item.url));
    assert.equal(binary.toString('ascii',0,4),'glTF');assert.equal(binary.readUInt32LE(4),2);assert.equal(binary.readUInt32LE(8),binary.length);
    const jsonLength=binary.readUInt32LE(12),doc=JSON.parse(binary.subarray(20,20+jsonLength).toString());
    assert.ok(doc.meshes?.length>0);
    const current=createDakarFurniture(item.id,createMaterialLibrary());
    assert.equal(shapeSignature(current),item.shapeSignature,item.id+' exported model matches current authored geometry');dispose(current);
    for(const material of doc.materials??[]){
      if(['fabric','wood'].includes(material.extras?.materialRole)){
        assert.ok(material.pbrMetallicRoughness.baseColorTexture,item.id+' embeds original furniture albedo');
        assert.ok(material.normalTexture,item.id+' embeds original furniture normal map');
        assert.ok(material.pbrMetallicRoughness.metallicRoughnessTexture,item.id+' embeds furniture roughness');
      }
    }
    for(const image of doc.images??[]){const view=doc.bufferViews[image.bufferView];assert.equal(image.mimeType,'image/png');assert.ok(view.byteOffset+view.byteLength<=doc.buffers[0].byteLength,'Embedded image stays inside the GLB buffer');}
  }
}
console.log(JSON.stringify({passed:true,items:catalog.length,totalTriangles,maxTriangles,maxDraws,distinctShapeProfiles:new Set(profiles.map(item=>item.signature)).size,exportManifest:fs.existsSync(manifestPath)}));
