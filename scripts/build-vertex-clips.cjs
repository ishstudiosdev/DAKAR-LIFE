const fs=require('fs'),T=require('three');
global.window={URL:{createObjectURL:()=>''}};global.document={createElementNS:()=>({addEventListener(){},removeEventListener(){},set src(v){}})};
const dir='.local-data/vertex-pack/',bytes=p=>{const b=fs.readFileSync(p);return b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength)};
(async()=>{
 const {GLTFLoader}=await import('three/addons/loaders/GLTFLoader.js'),{FBXLoader}=await import('three/addons/loaders/FBXLoader.js');
 const loader=new GLTFLoader();loader.register(()=>({name:'no-images',loadTexture:async()=>new T.Texture()}));
 const target=(await loader.parseAsync(bytes(dir+'female-rigged.glb'),'')).scene,source=new FBXLoader().parse(bytes('public/avatars/Ch03_nonPBR.fbx'),'');
 source.updateMatrixWorld(true);target.updateMatrixWorld(true);const sb=new Map();source.traverse(o=>{if(o.isBone)sb.set(o.name.replace(/^mixamorig:?/,''),o)});
 const map={'DEF-spine':'Hips','DEF-spine.001':'Spine','DEF-spine.002':'Spine1','DEF-spine.003':'Spine2','DEF-spine.004':'Neck','DEF-spine.005':'Neck','DEF-spine.006':'Head','ORG-spine':'Hips'};
 for(const [side,prefix] of [['L','Left'],['R','Right']])for(const [base,name] of [['shoulder','Shoulder'],['upper_arm','Arm'],['forearm','ForeArm'],['hand','Hand'],['thigh','UpLeg'],['shin','Leg'],['foot','Foot'],['toe','ToeBase']]){
  map[`DEF-${base}.${side}`]=prefix+name;if(['upper_arm','forearm','thigh','shin'].includes(base))map[`DEF-${base}.${side}.001`]=prefix+name;if(base==='shoulder')map[`ORG-shoulder.${side}`]=prefix+name;
 }
 for(const [k,v] of Object.entries(map))map[T.PropertyBinding.sanitizeNodeName(k)]=v;
 const entries=[];target.traverse(b=>{if(b.isBone&&sb.has(map[b.name]))entries.push({b,s:sb.get(map[b.name]),rest:b.getWorldQuaternion(new T.Quaternion()),sr:sb.get(map[b.name]).getWorldQuaternion(new T.Quaternion())});});
 // Match limb directions to the animation source, without changing the bind mesh.
 for(const e of entries){const name=map[e.b.name];let childName;
  for(const side of ['Left','Right'])for(const [a,b] of [['Arm','ForeArm'],['ForeArm','Hand'],['UpLeg','Leg'],['Leg','Foot']])if(name===side+a)childName=side+b;
  if(!childName)continue;
  const end=entries.find(x=>map[x.b.name]===childName),start=entries.find(x=>map[x.b.name]===name),sc=sb.get(childName);
  if(end&&start&&sc)e.rest.premultiply(new T.Quaternion().setFromUnitVectors(end.b.getWorldPosition(new T.Vector3()).sub(start.b.getWorldPosition(new T.Vector3())).normalize(),sc.getWorldPosition(new T.Vector3()).sub(e.s.getWorldPosition(new T.Vector3())).normalize()));
 }
 for(const side of ['Left','Right']){const hand=entries.find(e=>map[e.b.name]===side+'Hand'),arm=entries.find(e=>map[e.b.name]===side+'ForeArm');if(hand&&arm){const original=arm.b.getWorldQuaternion(new T.Quaternion());hand.rest.premultiply(arm.rest.clone().multiply(original.invert()));}}
 for(const id of fs.readdirSync('public/avatars/animations').filter(f=>f.endsWith('.json')).map(f=>f.slice(0,-5)).filter(id=>!process.env.VERTEX_CLIP_ONLY||id===process.env.VERTEX_CLIP_ONLY)){
  const clip=T.AnimationClip.parse(JSON.parse(fs.readFileSync('public/avatars/animations/'+id+'.json')));
  const hipsTrack=clip.tracks.find(t=>t.name==='mixamorigHips.position');
  clip.tracks=clip.tracks.filter(t=>t.name.endsWith('.quaternion'));
  const mixer=new T.AnimationMixer(source);mixer.clipAction(clip).play();const count=Math.ceil(clip.duration*30),times=[],values=entries.map(()=>[]);
  const hip=entries.find(e=>map[e.b.name]==='Hips'&&e.b.name===T.PropertyBinding.sanitizeNodeName('DEF-spine'));
  const hipRest=hip.b.position.clone();const hipWorld=hip.b.getWorldPosition(new T.Vector3());
  const up=new T.Vector3(0,1,0).applyQuaternion(hip.b.parent.getWorldQuaternion(new T.Quaternion()).invert()).normalize();
  const positionValues=[],positionSampler=hipsTrack?.createInterpolant();
  const posture=['sleep','sit','sitFemale','sitMale','sitTalk','sitDrink','standUp'].includes(id);
  for(let f=0;f<=count;f++){const time=f*clip.duration/count;times.push(time);
   if(posture&&positionSampler){const height=positionSampler.evaluate(Math.min(time,clip.duration-1e-6))[1];const dy=(height-102.2129)*(hipWorld.y/102.2129);positionValues.push(...hipRest.clone().addScaledVector(up,dy).toArray());}
   mixer.setTime(Math.min(time,clip.duration-1e-6));source.updateMatrixWorld(true);
   entries.forEach((e,i)=>{const desired=e.s.getWorldQuaternion(new T.Quaternion()).multiply(e.sr.clone().invert()).multiply(e.rest);e.b.quaternion.copy(e.b.parent.getWorldQuaternion(new T.Quaternion()).invert().multiply(desired));e.b.updateMatrixWorld(true);const q=e.b.quaternion.clone(),v=values[i];if(v.length&&new T.Quaternion().fromArray(v,v.length-4).dot(q)<0)q.set(-q.x,-q.y,-q.z,-q.w);v.push(...q.toArray());});
  }
  fs.writeFileSync(dir+id+'.json',JSON.stringify(T.AnimationClip.toJSON(new T.AnimationClip(id,clip.duration,[...entries.map((e,i)=>new T.QuaternionKeyframeTrack(e.b.name+'.quaternion',times,values[i])),...(positionValues.length?[new T.VectorKeyframeTrack(hip.b.name+'.position',times,positionValues)]:[])]))));mixer.stopAllAction();mixer.uncacheRoot(source);
 }
 console.log('Retargeted bones:',entries.length);
})().catch(e=>{console.error(e);process.exitCode=1});


