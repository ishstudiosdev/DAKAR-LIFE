/* Retarget existing world interactions through rest-space world rotations.
 * The native Meshy walk/run remain authoritative. Missing finger joints are
 * omitted explicitly; never bind female-local quaternions directly to this rig.
 */
const fs=require('node:fs'),path=require('node:path'),THREE=require('three');
global.window={URL:{createObjectURL:()=>''}};
global.document={createElementNS:()=>({addEventListener(){},removeEventListener(){},set src(v){}})};
const bytes=name=>{const b=fs.readFileSync(name);return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength);};
const canonical=name=>name.replace(/[^a-z0-9]/gi,'');
(async()=>{
 const {GLTFLoader}=await import('three/addons/loaders/GLTFLoader.js');
 const {FBXLoader}=await import('three/addons/loaders/FBXLoader.js');
 const loader=new GLTFLoader();loader.register(()=>({name:'EXT_texture_webp',loadTexture:async()=>new THREE.Texture()}));
 const target=(await loader.parseAsync(bytes('public/avatars/male/male-player-v2.glb'),'' )).scene;
 const native=await loader.parseAsync(bytes('public/avatars/male/meshy-male-rigged-v1.glb'),'');
 const source=new FBXLoader().parse(bytes('public/avatars/Ch03_nonPBR.fbx'),'');
 const sourceBones=new Map(),targetBones=[];source.updateMatrixWorld(true);target.updateMatrixWorld(true);
 source.traverse(o=>{if(o.isBone)sourceBones.set(canonical(o.name),{bone:o,rest:o.getWorldQuaternion(new THREE.Quaternion())});});
 target.traverse(o=>{if(o.isBone)targetBones.push({bone:o,rest:o.getWorldQuaternion(new THREE.Quaternion()),source:sourceBones.get(canonical(o.name))});});
 // Meshy binds the arms in an A-pose; the FBX reference binds them in a T-pose.
 // Normalize that reference direction before applying animation deltas. Merely
 // multiplying rest quaternions preserves the extra A-pose bend and folds the
 // idle arms behind the back. Leaf hands inherit their forearm's alignment.
 for(const side of ['Left','Right']){
  let inherited=new THREE.Quaternion();
  for(const suffix of ['Arm','ForeArm','Hand']){
   const entry=targetBones.find(t=>canonical(t.bone.name)==='mixamorig'+side+suffix);
   if(!entry?.source)continue;
   const childSuffix=suffix==='Arm'?'ForeArm':suffix==='ForeArm'?'Hand':null;
   if(childSuffix){
    const child=targetBones.find(t=>canonical(t.bone.name)==='mixamorig'+side+childSuffix);
    const sourceChild=sourceBones.get('mixamorig'+side+childSuffix);
    const targetDirection=child.bone.getWorldPosition(new THREE.Vector3()).sub(entry.bone.getWorldPosition(new THREE.Vector3())).normalize();
    const sourceDirection=sourceChild.bone.getWorldPosition(new THREE.Vector3()).sub(entry.source.bone.getWorldPosition(new THREE.Vector3())).normalize();
    inherited=new THREE.Quaternion().setFromUnitVectors(targetDirection,sourceDirection);
   }
   entry.rest.premultiply(inherited);
  }
 }
 const out='public/avatars/male/animations';fs.mkdirSync(out,{recursive:true});
 const {AVATAR_ANIMATIONS}=require('./load-ts.cjs')('lib/world-3d-animation-catalog.ts');
 for(const id of Object.keys(AVATAR_ANIMATIONS)){
  let clip;
  if(id==='walk'||id==='run'){
   clip=native.animations.find(c=>c.name===(id==='walk'?'Walking':'Running')).clone();
   // Root translation is controlled by navigation / furniture, in metres.
   clip.tracks=clip.tracks.filter(t=>!t.name.endsWith('.position'));
   const names=new Map(targetBones.map(b=>[canonical(b.bone.name),b.bone.name]));
   clip.tracks=clip.tracks.map(t=>{t.name=names.get(canonical(t.name.split('.')[0]))+'.quaternion';return t;});
  }else{
   const input=THREE.AnimationClip.parse(JSON.parse(fs.readFileSync('public/avatars/animations/'+id+'.json')));
   input.tracks=input.tracks.filter(t=>t.name.endsWith('.quaternion'));
   const mixer=new THREE.AnimationMixer(source),action=mixer.clipAction(input);action.play();
   const count=Math.ceil(input.duration*30),times=Array.from({length:count+1},(_,i)=>i*input.duration/count);
   const tracks=new Map(targetBones.filter(t=>t.source).map(t=>[t.bone,[]]));
   for(const time of times){
    mixer.setTime(Math.min(time,input.duration-1e-6));source.updateMatrixWorld(true);
    // Parents precede children in the imported hierarchy. Convert desired
    // world orientations back through the animated target parent's basis.
    for(const targetBone of targetBones){
     if(!targetBone.source)continue;
     const desired=targetBone.source.bone.getWorldQuaternion(new THREE.Quaternion())
      .multiply(targetBone.source.rest.clone().invert()).multiply(targetBone.rest);
     const parent=targetBone.bone.parent.getWorldQuaternion(new THREE.Quaternion());
     targetBone.bone.quaternion.copy(parent.invert().multiply(desired)).normalize();
     targetBone.bone.updateMatrixWorld(true);
     const values=tracks.get(targetBone.bone),q=targetBone.bone.quaternion.clone();
     if(values.length){const prev=new THREE.Quaternion().fromArray(values,values.length-4);if(prev.dot(q)<0)q.set(-q.x,-q.y,-q.z,-q.w);}
     values.push(...q.toArray());
    }
   }
   clip=new THREE.AnimationClip('male-'+id,input.duration,[...tracks].map(([bone,values])=>new THREE.QuaternionKeyframeTrack(bone.name+'.quaternion',times,values)));
   mixer.stopAllAction();mixer.uncacheRoot(source);
  }
  fs.writeFileSync(path.join(out,id+'.json'),JSON.stringify(THREE.AnimationClip.toJSON(clip)));
 }
 console.log('Built '+Object.keys(AVATAR_ANIMATIONS).length+' male clips; native walking/running, rest-space retargeted interactions.');
})().catch(e=>{console.error(e);process.exitCode=1;});
