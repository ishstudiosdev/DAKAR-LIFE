const fs=require('fs'),T=require('three');
global.window={URL:{createObjectURL:()=>''}};global.document={createElementNS:()=>({addEventListener(){},removeEventListener(){},set src(v){}})};
const bytes=p=>{const b=fs.readFileSync(p);return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength)};
(async()=>{
 const {GLTFLoader}=await import('three/addons/loaders/GLTFLoader.js'),{FBXLoader}=await import('three/addons/loaders/FBXLoader.js');
 const loader=new GLTFLoader();loader.register(()=>({name:'no-images',loadTexture:async()=>new T.Texture()}));
 const source=new FBXLoader().parse(bytes('public/avatars/Ch03_nonPBR.fbx'),'');source.updateMatrixWorld(true);
 const key=name=>name.replace(/[^a-z0-9]/gi,'').toLowerCase().replace(/^mixamorig/,'');
 const targetKey=name=>{const k=key(name),spines={spine:'hips',spine001:'spine',spine002:'spine1',spine003:'spine2',spine004:'neck',spine005:'head'};if(spines[k])return spines[k];const match=k.match(/^(shoulder|upperarm|forearm|hand|thigh|shin|foot|toe)(l|r)$/);if(!match)return k;const limbs={shoulder:'shoulder',upperarm:'arm',forearm:'forearm',hand:'hand',thigh:'upleg',shin:'leg',foot:'foot',toe:'toebase'};return(match[2]==='l'?'left':'right')+limbs[match[1]];};
 const sourceBones=new Map();source.traverse(o=>{if(o.isBone)sourceBones.set(key(o.name),o)});
 const names=process.argv.slice(2);for(const name of names.length?names:['mamadou','aziz']){
  if(!/^[a-z][a-z0-9-]{0,39}$/.test(name))throw Error('Invalid NPC name: '+name);
  const gltf=await loader.parseAsync(bytes('.local-data/meshy-npc/'+name+'-rigged.glb'),'');const target=gltf.scene;target.updateMatrixWorld(true);
  const entries=[];target.traverse(b=>{if(b.isBone&&sourceBones.has(targetKey(b.name))){const s=sourceBones.get(targetKey(b.name));entries.push({b,s,name:targetKey(b.name),rest:b.getWorldQuaternion(new T.Quaternion()),sr:s.getWorldQuaternion(new T.Quaternion())});}});
  if(entries.length<18)throw Error(name+': insufficient matching bones '+entries.length);
  // Correct A-pose differences using measured limb directions in both rigs.
  for(const e of entries){let next;for(const side of ['left','right'])for(const [a,b] of [['arm','forearm'],['forearm','hand'],['upleg','leg'],['leg','foot']])if(e.name===side+a)next=side+b;
   if(!next)continue;const end=entries.find(x=>x.name===next),sc=sourceBones.get(next);if(end&&sc){const targetDir=end.b.getWorldPosition(new T.Vector3()).sub(e.b.getWorldPosition(new T.Vector3())).normalize();const sourceDir=sc.getWorldPosition(new T.Vector3()).sub(e.s.getWorldPosition(new T.Vector3())).normalize();e.rest.premultiply(new T.Quaternion().setFromUnitVectors(targetDir,sourceDir));}}
  for(const id of (process.env.MESHY_CLIP_ONLY?[process.env.MESHY_CLIP_ONLY]:['shopIdle','yawn'])){
   const clip=T.AnimationClip.parse(JSON.parse(fs.readFileSync('public/avatars/animations/'+id+'.json')));clip.tracks=clip.tracks.filter(t=>t.name.endsWith('.quaternion'));
   const mixer=new T.AnimationMixer(source);mixer.clipAction(clip).play();const count=Math.ceil(clip.duration*24),times=[],values=entries.map(()=>[]);
   for(let f=0;f<=count;f++){const time=f*clip.duration/count;times.push(time);mixer.setTime(Math.min(time,clip.duration-1e-6));source.updateMatrixWorld(true);
    entries.forEach((e,i)=>{const desired=e.s.getWorldQuaternion(new T.Quaternion()).multiply(e.sr.clone().invert()).multiply(e.rest);e.b.quaternion.copy(e.b.parent.getWorldQuaternion(new T.Quaternion()).invert().multiply(desired));e.b.updateMatrixWorld(true);const q=e.b.quaternion.clone(),v=values[i];if(v.length&&new T.Quaternion().fromArray(v,v.length-4).dot(q)<0)q.set(-q.x,-q.y,-q.z,-q.w);v.push(...q.toArray());});}
   let tracks=entries.map((e,i)=>new T.QuaternionKeyframeTrack(e.b.name+'.quaternion',times,values[i]));
   if(name==='gran-badu'&&id==='shopIdle'){
    // The breathing retarget pulled his wrists inward. Keep each arm near
    // its own rig's natural walking pose and retain breathing on the torso.
    const walk=gltf.animations.find(a=>a.name.toLowerCase()==='walking');if(!walk)throw Error('Gran Badou walking clip missing');
    for(const entry of entries.filter(e=>/^(left|right)(shoulder|arm|forearm|hand)$/.test(e.name))){
     const native=walk.tracks.find(t=>t.name===entry.b.name+'.quaternion');if(!native)continue;
     const sampler=native.createInterpolant(),reference=new T.Quaternion(),sum=new T.Vector4();
     for(let n=0;n<24;n++){const q=new T.Quaternion().fromArray(sampler.evaluate(walk.duration*n/24));if(n===0)reference.copy(q);if(q.dot(reference)<0)q.set(-q.x,-q.y,-q.z,-q.w);sum.add(new T.Vector4(q.x,q.y,q.z,q.w));}
     const q=new T.Quaternion(sum.x,sum.y,sum.z,sum.w).normalize(),values=[...q.toArray(),...q.toArray()];
     tracks=tracks.filter(t=>t.name!==entry.b.name+'.quaternion');tracks.push(new T.QuaternionKeyframeTrack(entry.b.name+'.quaternion',[0,clip.duration],values));
    }
   }
   const result=new T.AnimationClip(id,clip.duration,tracks);
   fs.writeFileSync('.local-data/meshy-npc/'+name+'-'+id+'.json',JSON.stringify(T.AnimationClip.toJSON(result)));mixer.stopAllAction();mixer.uncacheRoot(source);
  }
  console.log(name+': '+entries.length+' matched bones; NPC clips generated');
 }
})().catch(e=>{console.error(e);process.exitCode=1});
