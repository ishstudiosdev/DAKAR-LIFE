/* Original procedural furniture only. No Sims package resources are loaded here. */
const fs = require('node:fs');
const path = require('node:path');
const THREE = require('three');
const load = require('./load-ts.cjs');
const crypto = require('node:crypto');
const root = path.resolve(__dirname, '..');
const catalog = require('../lib/furniture-catalog.json');

function createMaterialLibrary() {
  return {material(role, color = '#ffffff') {
    const metal = role === 'metal';
    const material = new THREE.MeshStandardMaterial({color, roughness: role === 'fabric' ? .93 : metal ? .48 : .78, metalness: metal ? .72 : 0});
    material.name = `Dakar ${role}`;
    material.userData.materialRole = role;
    return material;
  }};
}

function measure(group) {
  group.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(group);
  let triangles = 0, draws = 0, vertices = 0, invalid = 0, missingUVs = 0;
  const roles = new Set();
  group.traverse(object => {
    if (!object.isMesh) return;
    const geometry = object.geometry, position = geometry.getAttribute('position');
    draws += geometry.groups.length || 1;
    vertices += position.count;
    triangles += (geometry.index ? geometry.index.count : position.count) / 3;
    for (const name of ['position', 'normal', 'uv']) {
      const attribute = geometry.getAttribute(name);
      if (!attribute || attribute.count !== position.count) {if (name === 'uv') missingUVs++; else invalid++; continue;}
      for (const value of attribute.array) if (!Number.isFinite(value)) invalid++;
    }
    for (const material of Array.isArray(object.material) ? object.material : [object.material]) roles.add(material.userData.materialRole || 'plain');
  });
  return {bounds:{min:box.min.toArray(),max:box.max.toArray(),size:box.getSize(new THREE.Vector3()).toArray()},triangles,vertices,draws,invalid,missingUVs,materialRoles:[...roles]};
}

/** Scale-independent silhouette signature to expose accidental generic fallbacks. */
function shapeSignature(group) {
  group.updateMatrixWorld(true);
  const box=new THREE.Box3().setFromObject(group),size=box.getSize(new THREE.Vector3());
  const hash=crypto.createHash('sha256'),point=new THREE.Vector3();
  group.traverse(object=>{
    if(!object.isMesh)return;
    const positions=object.geometry.getAttribute('position'),values=new Int32Array(positions.count*3);
    for(let i=0;i<positions.count;i++){
      point.fromBufferAttribute(positions,i).applyMatrix4(object.matrixWorld).sub(box.min).divide(size);
      values[i*3]=Math.round(point.x*10000);values[i*3+1]=Math.round(point.y*10000);values[i*3+2]=Math.round(point.z*10000);
    }
    hash.update(Buffer.from(values.buffer));
  });
  return hash.digest('hex');
}

function dispose(group) {
  const geometries = new Set(), materials = new Set();
  group.traverse(object => {if (!object.isMesh) return; geometries.add(object.geometry); for (const material of Array.isArray(object.material) ? object.material : [object.material]) materials.add(material);});
  geometries.forEach(value => value.dispose()); materials.forEach(value => value.dispose());
}

// Embed the same original linen/timber channels used by the runtime preview.
// Repack the glTF buffers directly so Node needs no browser canvas image encoder.
function embedFurnitureTextures(binary) {
  const source=Buffer.from(binary),jsonBytes=source.readUInt32LE(12);
  const doc=JSON.parse(source.subarray(20,20+jsonBytes).toString());
  const binHeader=20+jsonBytes;
  const chunks=[source.subarray(binHeader+8,binHeader+8+source.readUInt32LE(binHeader))];
  let offset=chunks[0].length;
  doc.images??=[];doc.textures??=[];doc.samplers??=[];
  const sampler=doc.samplers.length;doc.samplers.push({magFilter:9729,minFilter:9987,wrapS:10497,wrapT:10497});
  const channels=new Map();
  for(const material of doc.materials??[]){
    const role=material.extras?.materialRole;
    if(!['fabric','wood'].includes(role))continue;
    function channel(kind){
      const key=role+'-'+kind;if(channels.has(key))return channels.get(key);
      const image=fs.readFileSync(path.join(root,'public/materials/furniture',key+'.png'));
      const view=doc.bufferViews.length;doc.bufferViews.push({buffer:0,byteOffset:offset,byteLength:image.length});
      chunks.push(image);offset+=image.length;
      const padding=(4-offset%4)%4;if(padding){chunks.push(Buffer.alloc(padding));offset+=padding;}
      const imageIndex=doc.images.length;doc.images.push({name:key,bufferView:view,mimeType:'image/png'});
      const texture=doc.textures.length;doc.textures.push({sampler,source:imageIndex});channels.set(key,texture);return texture;
    }
    material.pbrMetallicRoughness.baseColorTexture={index:channel('color')};
    material.pbrMetallicRoughness.metallicRoughnessTexture={index:channel('roughness')};
    material.normalTexture={index:channel('normal'),scale:role==='fabric'?.08:.16};
  }
  doc.buffers[0].byteLength=offset;
  const raw=Buffer.from(JSON.stringify(doc)),json=Buffer.alloc(Math.ceil(raw.length/4)*4,0x20);raw.copy(json);
  const header=Buffer.alloc(20);header.write('glTF');header.writeUInt32LE(2,4);header.writeUInt32LE(28+json.length+offset,8);header.writeUInt32LE(json.length,12);header.writeUInt32LE(0x4e4f534a,16);
  const bin=Buffer.alloc(8);bin.writeUInt32LE(offset);bin.writeUInt32LE(0x004e4942,4);
  return Buffer.concat([header,json,bin,...chunks]);
}

// GLTFExporter uses the browser FileReader API even when exporting a Blob in Node.
global.FileReader ??= class FileReader {
  async readAsArrayBuffer(blob) {try {this.result = await blob.arrayBuffer(); this.onloadend?.({target:this});} catch(error) {this.onerror?.(error);}}
  async readAsDataURL(blob) {try {this.result = `data:${blob.type || 'application/octet-stream'};base64,${Buffer.from(await blob.arrayBuffer()).toString('base64')}`;this.onloadend?.({target:this});} catch(error) {this.onerror?.(error);}}
};

async function main() {
  const {GLTFExporter} = await import('three/addons/exporters/GLTFExporter.js');
  const {createDakarFurniture} = load(path.join(root,'lib/dakar-furniture-art.ts'));
  const output = path.join(root,'public/models/furniture');
  fs.mkdirSync(output,{recursive:true});
  const exporter = new GLTFExporter(), items=[];
  for (const definition of catalog) {
    const model = createDakarFurniture(definition.id,createMaterialLibrary(),definition.defaultColor);
    model.userData = {...model.userData,provenance:'Original Dakar Life procedural geometry. No third-party CC meshes or material textures.',catalogId:definition.id};
    const stats = {...measure(model),shapeSignature:shapeSignature(model)};
    if(stats.invalid || stats.missingUVs) throw new Error(`Invalid export geometry: ${definition.id}`);
    const binary = embedFurnitureTextures(await exporter.parseAsync(model,{binary:true,onlyVisible:true}));
    const destination = path.join(output,definition.id+'.glb');
    fs.writeFileSync(destination,Buffer.from(binary));
    items.push({id:definition.id,sourceId:'furniture:'+definition.id,name:definition.name,category:definition.category,url:'/models/furniture/'+definition.id+'.glb',estimatedDimensions:definition.dimensions,...stats,bytes:binary.byteLength});
    dispose(model);
  }
  const manifest={version:2,authorship:'Original Dakar Life procedural geometry, palette and UV mapping. User-provided CC archives are private category references only; no CC model/texture resources are included.',textures:'Original linen and timber color/normal/roughness maps are embedded in each GLB and shared from /materials/furniture by the runtime factory. Other finishes use authored PBR colors.',items};
  fs.writeFileSync(path.join(output,'manifest.json'),JSON.stringify(manifest,null,2)+'\n');
  const report={...manifest,totals:{items:items.length,triangles:items.reduce((a,b)=>a+b.triangles,0),draws:items.reduce((a,b)=>a+b.draws,0),bytes:items.reduce((a,b)=>a+b.bytes,0)},maxTriangles:Math.max(...items.map(x=>x.triangles)),maxDraws:Math.max(...items.map(x=>x.draws))};
  fs.mkdirSync(path.join(root,'artifacts/furniture'),{recursive:true});
  fs.writeFileSync(path.join(root,'artifacts/furniture/export-report.json'),JSON.stringify(report,null,2)+'\n');
  console.log(JSON.stringify({totals:report.totals,maxTriangles:report.maxTriangles,maxDraws:report.maxDraws}));
}
module.exports={createMaterialLibrary,measure,shapeSignature,dispose};
if(require.main===module)main().catch(error=>{console.error(error);process.exitCode=1;});
