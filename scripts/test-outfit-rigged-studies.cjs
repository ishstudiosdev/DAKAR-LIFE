const fs=require('fs');const T=require('three');
(async()=>{const {GLTFLoader}=await import('three/addons/loaders/GLTFLoader.js');const loader=new GLTFLoader();loader.register(()=>({name:'no-images',loadTexture:async()=>new T.Texture()}));
for(const id of ['wax','sunflower','beige','jumpsuit','burgundy','leopard','navy','jilbab','shopkeeper-a','shopkeeper-b']){
 const path=`.local-data/vertex-pack/outfit-${id}-rigged.glb`, b=fs.readFileSync(path);const model=(await loader.parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'')).scene;let skins=[];model.traverse(o=>{if(o.isSkinnedMesh)skins.push(o)});
 if(skins.length!==1||!skins[0].skeleton.bones.length||!skins[0].geometry.attributes.skinWeight)throw Error(`${id}: invalid garment rig`);
 console.log(`${id}: ${skins[0].skeleton.bones.length} bones, ${b.length} bytes`);
}})().catch(e=>{console.error(e);process.exitCode=1});
