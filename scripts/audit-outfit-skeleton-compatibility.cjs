const fs=require('fs'), T=require('three');
(async()=>{const {GLTFLoader}=await import('three/addons/loaders/GLTFLoader.js');const loader=new GLTFLoader();loader.register(()=>({name:'no-images',loadTexture:async()=>new T.Texture()}));
async function load(f){const b=fs.readFileSync('.local-data/vertex-pack/'+f);return (await loader.parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'')).scene;}
const body=await load('female-rigged.glb');const bones=new Map();let bodySkin;body.traverse(o=>{if(o.isBone)bones.set(o.name,o);if(o.isSkinnedMesh&&o.name.startsWith('MESH_-_Female_Basemesh'))bodySkin=o});const bodyInv=new Map(bodySkin.skeleton.bones.map((b,i)=>[b.name,bodySkin.skeleton.boneInverses[i]]));console.log('Character bones:',bones.size);
for(const id of ['wax','sunflower','beige','jumpsuit','burgundy','leopard','navy','jilbab','shopkeeper-a','shopkeeper-b']){
 const model=await load(`outfit-${id}-rigged.glb`);let garment;model.traverse(o=>{if(o.isSkinnedMesh)garment=o});const missing=garment.skeleton.bones.filter(b=>!bones.has(b.name)).map(b=>b.name);console.log(id, 'bones',garment.skeleton.bones.length,'missing',missing.length,missing.slice(0,5));
 let maxDelta=0;garment.skeleton.bones.forEach((b,i)=>{const ref=bodyInv.get(b.name);if(ref)ref.elements.forEach((v,j)=>maxDelta=Math.max(maxDelta,Math.abs(v-garment.skeleton.boneInverses[i].elements[j])))});console.log('inverse bind max difference',maxDelta);if(missing.length||maxDelta>1e-4)process.exitCode=1;
}})().catch(e=>{console.error(e);process.exitCode=1});


