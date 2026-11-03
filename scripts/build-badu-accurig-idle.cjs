const fs = require('fs');
const THREE = require('three');
global.window = {URL: {createObjectURL: () => ''}};
global.document = {createElementNS: () => ({addEventListener(){}, removeEventListener(){}, set src(v){}})};
const bytes = p => {const b = fs.readFileSync(p); return b.buffer.slice(b.byteOffset, b.byteOffset + b.byteLength);};
(async () => {
  const {FBXLoader} = await import('three/addons/loaders/FBXLoader.js');
  const {GLTFLoader} = await import('three/addons/loaders/GLTFLoader.js');
  const source = new FBXLoader().parse(bytes('C:/Users/ISH/Downloads/DK LIFE/Idle/MCU_am_Stand_Idle_03_LookAround.FBX'), '');
  const loader = new GLTFLoader(); loader.register(() => ({name:'skip-textures', loadTexture: async () => new THREE.Texture()}));
  const {scene: target} = await loader.parseAsync(bytes('.local-data/meshy-npc/gran-badu-accurig-textured.glb'), '');
  source.updateMatrixWorld(true); target.updateMatrixWorld(true);
  const sources = new Map(), targets = new Map();
  source.traverse(o => {if(o.isBone) sources.set(o.name, o);});
  target.traverse(o => {if(o.isBone) targets.set(o.name, o);});
  const mapping = [['spine_01','CC_Base_Waist'],['spine_02','CC_Base_Spine01'],['spine_03','CC_Base_Spine02'],['neck_01','CC_Base_NeckTwist01'],['head','CC_Base_Head']];
  for (const [s,t] of [['l','L'],['r','R']]) {
    for (const [a,b] of [['clavicle','Clavicle'],['upperarm','Upperarm'],['lowerarm','Forearm'],['hand','Hand']]) mapping.push([`${a}_${s}`,`CC_Base_${t}_${b}`]);
    for (const [a,b] of [['thumb','Thumb'],['index','Index'],['middle','Mid'],['ring','Ring'],['pinky','Pinky']]) for(let i=1;i<=3;i++) mapping.push([`${a}_0${i}_${s}`,`CC_Base_${t}_${b}${i}`]);
  }
  const entries = mapping.map(([a,b]) => ({s:sources.get(a),t:targets.get(b)})).filter(e=>e.s&&e.t);
  if(entries.length < 35) throw Error(`Insufficient matching bones: ${entries.length}`);
  const depth = o => {let n=0; while(o.parent){n++;o=o.parent;} return n;}; entries.sort((a,b)=>depth(a.t)-depth(b.t));
  for(const e of entries){e.sRest=e.s.getWorldQuaternion(new THREE.Quaternion());e.tRest=e.t.getWorldQuaternion(new THREE.Quaternion());e.values=[];}
  const sourceClip = source.animations[0]; if(!sourceClip) throw Error('Missing idle clip');
  const mixer = new THREE.AnimationMixer(source); mixer.clipAction(sourceClip).play();
  const count=Math.ceil(sourceClip.duration*24), times=[];
  for(let f=0;f<=count;f++){
    const time=f*sourceClip.duration/count; times.push(time); mixer.setTime(Math.min(time,sourceClip.duration-1e-5)); source.updateMatrixWorld(true);
    for(const e of entries){const desired=e.s.getWorldQuaternion(new THREE.Quaternion()).multiply(e.sRest.clone().invert()).multiply(e.tRest); e.t.quaternion.copy(e.t.parent.getWorldQuaternion(new THREE.Quaternion()).invert().multiply(desired)); e.t.updateMatrixWorld(true); const q=e.t.quaternion.clone(), v=e.values; if(v.length&&new THREE.Quaternion().fromArray(v,v.length-4).dot(q)<0) q.set(-q.x,-q.y,-q.z,-q.w);v.push(...q.toArray());}
  }
  const clip=new THREE.AnimationClip('look-around',sourceClip.duration,entries.map(e=>new THREE.QuaternionKeyframeTrack(e.t.name+'.quaternion',times,e.values)));
  fs.writeFileSync('.local-data/meshy-npc/gran-badu-accurig-lookaround.json',JSON.stringify(THREE.AnimationClip.toJSON(clip)));
  console.log(`Created ${clip.name}: ${clip.duration.toFixed(2)}s, ${entries.length} bones`);
})().catch(e=>{console.error(e);process.exitCode=1;});
