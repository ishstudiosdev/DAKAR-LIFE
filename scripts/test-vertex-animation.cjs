const fs=require('node:fs'),assert=require('node:assert/strict'),THREE=require('three');
const bytes=p=>{const b=fs.readFileSync(p);return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength);};
(async()=>{
 const {GLTFLoader}=await import('three/addons/loaders/GLTFLoader.js');const loader=new GLTFLoader();loader.register(()=>({name:'test-no-textures',loadTexture:async()=>new THREE.Texture()}));
 const results={};
 for(const sex of ['female']){
  const scene=(await loader.parseAsync(bytes('.local-data/vertex-pack/female-rigged.glb'),'')).scene;scene.updateMatrixWorld(true);
  const meshes=[];scene.traverse(o=>{if(o.isSkinnedMesh)meshes.push(o);});assert(meshes.length>=6);
  const find=name=>scene.getObjectByName(THREE.PropertyBinding.sanitizeNodeName(name));
  assert.equal(find('ORG-face').parent,find('DEF-spine.006'),'face must follow animated head');
  for(const side of ['L','R']){
   assert.equal(find(`ORG-breast.${side}`).parent,find('DEF-spine.003'),'chest follows upper spine');
   assert.equal(find(`ORG-pelvis.${side}`).parent,find('DEF-spine'),'pelvis follows hips');
  }
  for(const side of ['L','R'])for(let i=1;i<=4;i++){
   assert.equal(find(`DEF-palm.0${i}.${side}`).parent,find(`DEF-hand.${side}`),'weighted palms follow hands');
  }
  // Exercise real facial changes during every sampled animation frame.
  for(const m of meshes)for(const name of ['Big Eyes','Wide Mouth','Large Nose','Tall Head','Large Breasts','Large Butt','Large Hips','Large Torso']){
   const index=m.morphTargetDictionary?.[name];if(index!==undefined)m.morphTargetInfluences[index]=.5;
  }
  let probes=0,maxExtent=0,morphVertices=0;
  for(const m of meshes){const w=m.geometry.attributes.skinWeight;assert.equal(w.itemSize,4);for(let i=0;i<w.count;i++)assert(Math.abs(w.getX(i)+w.getY(i)+w.getZ(i)+w.getW(i)-1)<1e-4);
   for(const [name,index] of Object.entries(m.morphTargetDictionary||{})){if(name!=='Large Nose')continue;const a=m.geometry.morphAttributes.position[index],base=m.geometry.attributes.position;let moved=0;for(let i=0;i<a.count;i++){const d=scene.userData.none;const v=new THREE.Vector3().fromBufferAttribute(a,i);if(!m.geometry.morphTargetsRelative)v.sub(new THREE.Vector3().fromBufferAttribute(base,i));if(v.length()>1e-4)moved++;}morphVertices+=moved;}
  }assert(morphVertices>30,'face preset must visibly move geometry');
  for(const id of ['idle','walk']){const clip=THREE.AnimationClip.parse(JSON.parse(fs.readFileSync(`.local-data/vertex-pack/${id}.json`)));assert(clip.tracks.length>=30);const mixer=new THREE.AnimationMixer(scene);mixer.clipAction(clip).play();
   for(let f=0;f<24;f++){mixer.setTime(clip.duration*f/24);scene.updateMatrixWorld(true);const box=new THREE.Box3();for(const m of meshes){m.skeleton.update();for(let i=0;i<m.geometry.attributes.position.count;i++){const p=m.getVertexPosition(i,new THREE.Vector3()).applyMatrix4(m.matrixWorld);assert(p.toArray().every(Number.isFinite));box.expandByPoint(p);probes++;}}const size=box.getSize(new THREE.Vector3());maxExtent=Math.max(maxExtent,size.length());assert(size.y>1.4&&size.y<2.2,'standing actor height');assert(size.x<2.5&&size.z<2.5,'no exploding limb');}
   mixer.stopAllAction();mixer.uncacheRoot(scene);
  }
  results[sex]={meshes:meshes.length,probes,maxExtent,morphVertices};
 }
 fs.writeFileSync('.local-data/vertex-pack/animation-tests.json',JSON.stringify(results,null,2));console.log(results);
})().catch(e=>{console.error(e);process.exitCode=1;});
