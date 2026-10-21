import fs from 'node:fs/promises';
import path from 'node:path';
import sharp from 'sharp';
import * as THREE from 'three';
import { FBXLoader } from 'three/addons/loaders/FBXLoader.js';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';

/** Preserve authored UVs; atlas variants share normalized geometry. */
export async function convertBuildingPack({root,modelDir,models,atlases,output,defaultAtlas}) {
 THREE.TextureLoader.prototype.load=()=>new THREE.Texture();
 globalThis.FileReader=class {readAsArrayBuffer(b){b.arrayBuffer().then(result=>{this.result=result;this.onloadend?.();});}};
 const scene=new THREE.Scene(),manifest=[],materials=new Map();
 for(const atlas of atlases)materials.set(atlas,new THREE.MeshStandardMaterial({name:atlas,color:0xffffff,roughness:.88}));
 for(const name of models){
  const bytes=await fs.readFile(path.join(root,modelDir,name+'.fbx'));
  const source=new FBXLoader().parse(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'');source.updateMatrixWorld(true);
  const bounds=new THREE.Box3().setFromObject(source,true),size=bounds.getSize(new THREE.Vector3()),center=bounds.getCenter(new THREE.Vector3());
  if(!Number.isFinite(size.y)||size.y<=0)throw new Error('Invalid bounds: '+name);
  const matrix=new THREE.Matrix4().makeScale(1/size.y,1/size.y,1/size.y).multiply(new THREE.Matrix4().makeTranslation(-center.x,-bounds.min.y,-center.z));
  const geometries=[];
  source.traverse(o=>{if(!o.isMesh)return;const g=o.geometry.clone().applyMatrix4(matrix.clone().multiply(o.matrixWorld));
   if(!g.attributes.uv)throw new Error('Missing authored UVs: '+name);
   for(const key of Object.keys(g.attributes))if(!['position','normal','uv'].includes(key))g.deleteAttribute(key);
   g.clearGroups();geometries.push(g);
  });
  for(const atlas of atlases){const group=new THREE.Group();group.name=atlas===defaultAtlas?name:name+'__'+atlas;
   for(const geometry of geometries)group.add(new THREE.Mesh(geometry,materials.get(atlas)));scene.add(group);
  }
  manifest.push({name,width:size.x/size.y,depth:size.z/size.y,height:1,atlases});
 }
 const exported=Buffer.from(await new GLTFExporter().parseAsync(scene,{binary:true}));
 const jl=exported.readUInt32LE(12),doc=JSON.parse(exported.subarray(20,20+jl).toString()),chunks=[exported.subarray(28+jl)];let offset=chunks[0].length;
 doc.images=[];doc.textures=[];doc.samplers=[{magFilter:9728,minFilter:9728,wrapS:33071,wrapT:33071}];
 for(const atlas of atlases){
  const image=await sharp(path.join(root,'Textures',atlas+'.png')).flip().resize(1024,1024,{fit:'inside',withoutEnlargement:true}).png().toBuffer();
  const padding=(4-offset%4)%4;chunks.push(Buffer.alloc(padding));offset+=padding;
  const view=doc.bufferViews.length;doc.bufferViews.push({buffer:0,byteOffset:offset,byteLength:image.length});chunks.push(image);offset+=image.length;
  const index=doc.images.length;doc.images.push({name:atlas,bufferView:view,mimeType:'image/png'});doc.textures.push({source:index,sampler:0});
  for(const material of doc.materials.filter(m=>m.name===atlas))material.pbrMetallicRoughness.baseColorTexture={index};
 }
 doc.buffers[0].byteLength=offset;
 const binary=Buffer.concat(chunks),json=Buffer.from(JSON.stringify(doc)),jp=Buffer.alloc((4-json.length%4)%4,32),bp=Buffer.alloc((4-binary.length%4)%4);
 const header=Buffer.alloc(12);header.writeUInt32LE(0x46546c67);header.writeUInt32LE(2,4);header.writeUInt32LE(28+json.length+jp.length+binary.length+bp.length,8);
 const jh=Buffer.alloc(8);jh.writeUInt32LE(json.length+jp.length);jh.writeUInt32LE(0x4e4f534a,4);const bh=Buffer.alloc(8);bh.writeUInt32LE(binary.length+bp.length);bh.writeUInt32LE(0x004e4942,4);
 await fs.mkdir(output,{recursive:true});const glb=Buffer.concat([header,jh,json,jp,bh,binary,bp]);
 await fs.writeFile(path.join(output,'buildings.glb'),glb);await fs.writeFile(path.join(output,'manifest.json'),JSON.stringify(manifest,null,2)+'\n');
 console.log(`${output}: ${models.length} shapes, ${atlases.length} original atlases, ${(glb.length/1048576).toFixed(2)} MB`);
}
