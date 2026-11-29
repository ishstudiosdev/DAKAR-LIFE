// Transfer world-space rotation deltas, then reconstruct each target local rotation.
const fs=require('node:fs'),THREE=require('three');
global.window={URL:{createObjectURL:()=>''}};
global.document={createElementNS:()=>({addEventListener(){},removeEventListener(){},set src(v){}})};
const bytes=p=>{const b=fs.readFileSync(p);return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength);};
const key=n=>n.replace(/^mixamorig:?/,'').replace(/[^a-z0-9]/gi,'');
(async()=>{
 const {GLTFLoader}=await import('three/addons/loaders/GLTFLoader.js');
 const {FBXLoader}=await import('three/addons/loaders/FBXLoader.js');
 const loader=new GLTFLoader();loader.register(()=>({name:'pilot-no-images',loadTexture:async()=>new THREE.Texture()}));
 const source=new FBXLoader().parse(bytes('public/avatars/Ch03_nonPBR.fbx'),'');source.updateMatrixWorld(true);
 const sb=new Map();source.traverse(o=>{if(o.isBone)sb.set(key(o.name),{bone:o,rest:o.getWorldQuaternion(new THREE.Quaternion())});});
 const audit={};
 for(const sex of ['male','female']){
  const target=(await loader.parseAsync(bytes(`public/avatars/casamance/${sex}.glb`),'')).scene;target.updateMatrixWorld(true);
  const bones=[];target.traverse(o=>{if(o.isBone)bones.push({bone:o,rest:o.getWorldQuaternion(new THREE.Quaternion()),source:sb.get(key(o.name))});});
  // Match the body-chain rest directions too: arm-only alignment retained the
  // imported pelvis/spine lean and knee bend under the source animation.
  for(const [name,childName] of [['Hips','Spine'],['Spine','Spine1'],['Spine1','Spine2'],['Spine2','Neck'],['Neck','Head'],...['Left','Right'].flatMap(s=>[[s+'UpLeg',s+'Leg'],[s+'Leg',s+'Foot']])]){
   const entry=bones.find(t=>key(t.bone.name)===name),child=bones.find(t=>key(t.bone.name)===childName),sc=sb.get(childName);
   if(!entry?.source||!child||!sc)continue;
   const targetDirection=child.bone.getWorldPosition(new THREE.Vector3()).sub(entry.bone.getWorldPosition(new THREE.Vector3())).normalize();
   const sourceDirection=sc.bone.getWorldPosition(new THREE.Vector3()).sub(entry.source.bone.getWorldPosition(new THREE.Vector3())).normalize();
   entry.rest.premultiply(new THREE.Quaternion().setFromUnitVectors(targetDirection,sourceDirection));
  }
  // Correct the source-to-target arm rest direction before transferring motion.
  for(const side of ['Left','Right']){
   let align=new THREE.Quaternion();
   for(const [name,childName] of [['Arm','ForeArm'],['ForeArm','Hand'],['Hand',null]]){
    const entry=bones.find(t=>key(t.bone.name)===side+name);if(!entry?.source)continue;
    if(childName){const child=bones.find(t=>key(t.bone.name)===side+childName),sc=sb.get(side+childName);
     align=new THREE.Quaternion().setFromUnitVectors(child.bone.getWorldPosition(new THREE.Vector3()).sub(entry.bone.getWorldPosition(new THREE.Vector3())).normalize(),sc.bone.getWorldPosition(new THREE.Vector3()).sub(entry.source.bone.getWorldPosition(new THREE.Vector3())).normalize());}
    entry.rest.premultiply(align);
   }
  }
  audit[sex]={matched:bones.filter(b=>b.source).length,bones:bones.length,clips:[]};
  for(const id of ['idle','walk']){
   const input=THREE.AnimationClip.parse(JSON.parse(fs.readFileSync(`public/avatars/animations/${id}.json`)));
   input.tracks=input.tracks.filter(t=>t.name.endsWith('.quaternion'));
   const mixer=new THREE.AnimationMixer(source);mixer.clipAction(input).play();
   const count=Math.ceil(input.duration*30),times=Array.from({length:count+1},(_,i)=>i*input.duration/count);
   const tracks=new Map(bones.filter(b=>b.source).map(b=>[b.bone,[]]));
   for(const time of times){
    mixer.setTime(Math.min(time,input.duration-1e-6));source.updateMatrixWorld(true);
    for(const b of bones){if(!b.source)continue;
     const delta=b.source.bone.getWorldQuaternion(new THREE.Quaternion()).multiply(b.source.rest.clone().invert());
     // A restrained neutral idle suits both bodies; preserve the full walk.
     if(id==='idle'&&/^(Hips|Spine\d*|Neck|Head|LeftUpLeg|RightUpLeg|LeftLeg|RightLeg)$/.test(key(b.bone.name)))delta.slerp(new THREE.Quaternion(),.7);
     const desired=delta.multiply(b.rest);
     b.bone.quaternion.copy(b.bone.parent.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(desired)).normalize();b.bone.updateMatrixWorld(true);
     const values=tracks.get(b.bone),q=b.bone.quaternion.clone();if(values.length&&new THREE.Quaternion().fromArray(values,values.length-4).dot(q)<0)q.set(-q.x,-q.y,-q.z,-q.w);values.push(...q.toArray());
    }
   }
   const clip=new THREE.AnimationClip(id,input.duration,[...tracks].map(([bone,values])=>new THREE.QuaternionKeyframeTrack(bone.name+'.quaternion',times,values)));
   fs.writeFileSync(`public/avatars/casamance/${sex}-${id}.json`,JSON.stringify(THREE.AnimationClip.toJSON(clip)));
   mixer.stopAllAction();mixer.uncacheRoot(source);audit[sex].clips.push({id,duration:clip.duration,tracks:clip.tracks.length});
  }
 }
 fs.writeFileSync('art/characters/casamance-intake/animation-pilot.json',JSON.stringify(audit,null,2));console.log(audit);
})().catch(e=>{console.error(e);process.exitCode=1;});
