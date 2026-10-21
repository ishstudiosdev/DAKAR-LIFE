// Static geometry derivatives of the user's indoor pack; original files are untouched.
import fs from 'node:fs/promises';
import path from 'node:path';
import * as THREE from 'three';
import { FBXLoader } from 'three/addons/loaders/FBXLoader.js';
import { GLTFExporter } from 'three/addons/exporters/GLTFExporter.js';
const root = process.argv[2];
if (!root) throw new Error('Pass the 3D env assets directory');
THREE.TextureLoader.prototype.load = () => new THREE.Texture();
globalThis.FileReader = class { readAsArrayBuffer(blob) { blob.arrayBuffer().then(value => { this.result = value; this.onloadend?.(); }); } };
const names = ['Chair_1','Chair_3','Stool','Table_RoundLarge','Table_RoundSmall','Bookshelf','Shelf_Large','Couch_Medium1','Bed_King','Bathroom_Sink','Bathroom_Shower1','Bathroom_Mirror1','Kitchen_Oven','Kitchen_Fridge','Kitchen_Cabinet1','Light_Floor1'];
const scene = new THREE.Scene();
const manifest = [];
const palette={Wood:0x98714d,Wood_Dark:0x604733,Cushin:0xc69a73,White:0xe2d7c3,Couch_Blue:0x517f83,Black:0x303a3e,DarkRed:0x874b43,Red:0xb66952,Grey:0x959b92,LightMetal:0xa3aba6,Metal:0x777d73,DarkMetal:0x475354,KitchenTop:0xcbbfa7,Kitchen:0x709b87,Mirror:0x9abdbf,Glass:0xaec8c7,Light:0xf4dfae};
for (const name of names) {
  const bytes = await fs.readFile(path.join(root,'FBX Indoor assets','FBX',name+'.fbx'));
  const source = new FBXLoader().parse(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'');
  source.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(source,true), size = box.getSize(new THREE.Vector3()), center = box.getCenter(new THREE.Vector3());
  if (!(size.y > 0)) throw new Error(name+' has invalid bounds');
  const matrix = new THREE.Matrix4().makeScale(1/size.y,1/size.y,1/size.y).multiply(new THREE.Matrix4().makeTranslation(-center.x,-box.min.y,-center.z));
  const group = new THREE.Group(); group.name = name;
  source.traverse(part => {
    if (!part.isMesh) return;
    const geometry = part.geometry.clone().applyMatrix4(matrix.clone().multiply(part.matrixWorld));
    for (const key of Object.keys(geometry.attributes)) if (!['position','normal','uv'].includes(key)) geometry.deleteAttribute(key);
    const materials = (Array.isArray(part.material)?part.material:[part.material]).map(m=>new THREE.MeshStandardMaterial({color:palette[m.name] ?? m.color ?? 0xd8c6a6,roughness:/Metal|Mirror|Glass/.test(m.name)?.3:.8,metalness:/Metal|Mirror/.test(m.name)?.5:0,transparent:m.name==='Glass',opacity:m.name==='Glass'?.35:1,name:m.name}));
    group.add(new THREE.Mesh(geometry,Array.isArray(part.material)?materials:materials[0]));
  });
  scene.add(group); manifest.push({name,width:size.x/size.y,depth:size.z/size.y,height:1});
}
await fs.mkdir('public/models/interiors',{recursive:true});
const glb = await new GLTFExporter().parseAsync(scene,{binary:true});
await fs.writeFile('public/models/interiors/furniture.glb',Buffer.from(glb));
await fs.writeFile('public/models/interiors/manifest.json',JSON.stringify(manifest,null,2)+'\n');
console.log(`${names.length} furniture models, ${(glb.byteLength/1048576).toFixed(2)} MB`);
