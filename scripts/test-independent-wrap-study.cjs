const fs=require('fs'),assert=require('node:assert/strict'),T=require('three');
(async()=>{
 const {GLTFLoader}=await import('three/addons/loaders/GLTFLoader.js');
 const loader=new GLTFLoader();loader.register(()=>({name:'no-images',loadTexture:async()=>new T.Texture()}));
 const bytes=fs.readFileSync('.local-data/vertex-pack/npc-independent-wrap-study.glb');
 const root=(await loader.parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'')).scene;
 const wrap=[];root.traverse(o=>{if(o.isSkinnedMesh&&/^Fatou_(Headwrap|Wrap)/.test(o.name))wrap.push(o)});
 assert(wrap.length>=3,'expected three skinned wrap pieces');
 assert(root.getObjectByName('MariemeSalonTop'),'outfit must be present');
 const head=wrap[0].skeleton.bones.find(b=>b.name.replace(/[^a-zA-Z0-9]/g,'')==='DEFspine006');assert(head,'head bone must exist');
 for(const part of wrap){assert(part.skeleton.bones.includes(head),part.name+' must share head bone');assert('Wide Head' in (part.morphTargetDictionary||{}),part.name+' missing head morph');}
 const clip=T.AnimationClip.parse(JSON.parse(fs.readFileSync('.local-data/vertex-pack/walk.json')));
 const mixer=new T.AnimationMixer(root);mixer.clipAction(clip).play();
 for(const strength of [0,.5,1]){
  root.traverse(o=>{if(o.morphTargetDictionary&&o.morphTargetInfluences&&'Wide Head' in o.morphTargetDictionary)o.morphTargetInfluences[o.morphTargetDictionary['Wide Head']]=strength});
  for(let frame=0;frame<8;frame++){
   mixer.setTime(clip.duration*frame/8);root.updateMatrixWorld(true);
   const headPos=head.getWorldPosition(new T.Vector3()),bounds=new T.Box3();
   for(const part of wrap){part.skeleton.update();for(let i=0;i<part.geometry.attributes.position.count;i+=10){const p=part.getVertexPosition(i,new T.Vector3()).applyMatrix4(part.matrixWorld);assert(p.toArray().every(Number.isFinite));bounds.expandByPoint(p)}}
   assert(bounds.getSize(new T.Vector3()).length()<1,'wrap exploded');
   assert(bounds.getCenter(new T.Vector3()).distanceTo(headPos)<.6,'wrap detached from head');
  }
 }
 console.log('PASS independent wrap: shared rig, head morph, 3 strengths and 8 sampled walk frames');
})().catch(error=>{console.error(error);process.exitCode=1});
