const fs=require('node:fs'),assert=require('node:assert/strict'),THREE=require('three');
const load=require('./load-ts.cjs');
(async()=>{
 const {GLTFLoader}=await import('three/addons/loaders/GLTFLoader.js');
 const loader=new GLTFLoader();loader.register(()=>({name:'EXT_texture_webp',loadTexture:async()=>new THREE.Texture()}));
 const bytes=fs.readFileSync('public/avatars/male/v3/male-player-v3.glb');
 const {scene:model}=await loader.parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'');
 const {prepareMaleCustomization,applyMaleCustomization}=load('lib/male-customization.ts');
 const {DEFAULT_FACE,FACIAL_OPTIONS}=load('lib/facial-features.ts');
 prepareMaleCustomization(model);
 const crypto=require('node:crypto');
 assert.equal(crypto.createHash('sha256').update(fs.readFileSync('public/avatars/Ch03_nonPBR.fbx')).digest('hex'),'feb32e38fc1f264ab9b452ff99bb02064425b48eb19cbede5ccbd4266b587198','approved female source remains unchanged');
 const appearance={skinTone:'#89583c',hairStyle:'braids',outfit:'male-original|original|original',facialFeatures:{...DEFAULT_FACE}};
 const meshes=[];model.traverse(o=>{if(o.isMesh)meshes.push(o);});
 assert.equal(meshes.length,10);const body=model.getObjectByName('male-body');assert.ok(body.isSkinnedMesh);
 assert.equal(body.skeleton.bones.length,23);
 for(const mesh of meshes){
  if(!mesh.isSkinnedMesh)continue;
  const weights=mesh.geometry.attributes.skinWeight;
  for(let i=0;i<weights.count;i++){
   let sum=0;for(let j=0;j<4;j++)sum+=weights.getComponent(i,j);
   assert.ok(Math.abs(sum-1)<.0001,mesh.name+' has normalized weights on every vertex');
  }
 }
 let probeCount=0;
 for(const group of ['face','eyes','nose','mouth']){
  const signatures=[];
  for(const id of Object.keys(FACIAL_OPTIONS[group])){
   applyMaleCustomization(model,{...appearance,facialFeatures:{...DEFAULT_FACE,[group]:id}});
   model.updateMatrixWorld(true);const points=[];
   const head=model.getObjectByName('male-scalp');
   for(let i=0;i<head.geometry.attributes.position.count;i++){
    const p=head.getVertexPosition(i,new THREE.Vector3()).applyMatrix4(head.matrixWorld);
    if(p.y>1.49)points.push(...p.toArray());
   }
   for(const other of signatures){let max=0;for(let i=0;i<points.length;i++)max=Math.max(max,Math.abs(points[i]-other[i]));assert.ok(max>.001,group+' presets visibly change geometry by >1mm');}
   signatures.push(points);
  }
 }
 // Every independent part selector hides its original, and restores it exactly.
 applyMaleCustomization(model,{...appearance,outfit:'male-indigo|tapered|cream',hairStyle:'short'});
 for(const slot of ['top','pants','shoes']){assert.equal(model.getObjectByName('male-'+slot).visible,false);assert.equal(model.getObjectByName('male-'+slot+'-alternate').visible,true);}
 assert.equal(model.getObjectByName('male-hair').visible,false);assert.equal(model.getObjectByName('male-crop').visible,true);
 applyMaleCustomization(model,{...appearance,hairStyle:'bald'});assert.equal(model.getObjectByName('male-scalp').visible,true);assert.equal(model.getObjectByName('male-crop').visible,false);
 applyMaleCustomization(model,appearance);
 assert.equal(model.getObjectByName('male-scalp').visible,true,'the continuous face remains visible under braids');
 for(const mesh of meshes)for(const mat of Array.isArray(mesh.material)?mesh.material:[mesh.material]){
  assert.equal(mat.transparent,false);assert.equal(mat.opacity,1);
 }
 const {SKIN_TONES}=load('lib/skin-tones.ts');
 const tones=SKIN_TONES.map(t=>({tone:t.color})),heads=SKIN_TONES.map(t=>({headTone:t.color}));
 prepareMaleCustomization(model,tones,heads);
 const shirt=model.getObjectByName('male-top').material;
 const shirtColour=shirt.color.toArray();assert.equal(shirt.map,null,'shirt colour is independent of the skin atlas');
 for(let i=0;i<SKIN_TONES.length;i++){
  for(const hairStyle of ['braids','short','bald']){
   applyMaleCustomization(model,{...appearance,skinTone:SKIN_TONES[i].color,hairStyle});
   const head=model.getObjectByName('male-scalp');
   assert.equal(head.visible,true);assert.equal(head.material.map.image,heads[i]);
   assert.equal(head.material.color.getHex(),0xffffff,'do not multiply baked skin tone twice');
   assert.deepEqual(shirt.color.toArray(),shirtColour,'skin selections never recolour the garment');
  }
 }
 applyMaleCustomization(model,appearance);
 const topology=JSON.parse(fs.readFileSync('art/characters/male-repair-review/build.json'));
 assert.equal(topology.skullBoundaryEdges,0);assert.equal(topology.skullNonManifoldEdges,0);
 const out='art/characters/male-build-review';fs.mkdirSync(out,{recursive:true});
 function snapshot(name,tone='89583c'){
  const data={name,tone,meshes:[]};model.updateMatrixWorld(true);
  for(const mesh of meshes){if(!mesh.visible)continue;
   const positions=[];for(let i=0;i<mesh.geometry.attributes.position.count;i++)positions.push(...mesh.getVertexPosition(i,new THREE.Vector3()).applyMatrix4(mesh.matrixWorld).toArray());
   const mat=Array.isArray(mesh.material)?mesh.material[0]:mesh.material;
   data.meshes.push({name:mesh.name,position:positions,index:Array.from(mesh.geometry.index.array),uv:mesh.geometry.attributes.uv?Array.from(mesh.geometry.attributes.uv.array):null,atlas:mat.name.startsWith('male-atlas'),color:mat.color.toArray()});
  }
  fs.writeFileSync(out+'/'+name+'.json',JSON.stringify(data));
 }
 // Test all existing interaction clips against the real exported skin weights.
 const {AVATAR_ANIMATIONS}=load('lib/world-3d-animation-catalog.ts');
 const mixer=new THREE.AnimationMixer(model),review=new Set(['idle','walk','run','sitMale','sleep','talk','drink','wave']);
 for(const id of Object.keys(AVATAR_ANIMATIONS)){
  const clip=THREE.AnimationClip.parse(JSON.parse(fs.readFileSync('public/avatars/male/animations/'+id+'.json')));
  for(const track of clip.tracks)assert.ok(model.getObjectByName(track.name.split('.')[0]),'every track binds '+track.name);
  mixer.stopAllAction();mixer.clipAction(clip).play();
  for(const f of [.1,.5,.9]){
   mixer.setTime(clip.duration*f);model.updateMatrixWorld(true);
   for(const mesh of meshes){if(!mesh.visible||!mesh.isSkinnedMesh)continue;
    for(let i=0;i<mesh.geometry.attributes.position.count;i+=23){
     const p=mesh.getVertexPosition(i,new THREE.Vector3()).applyMatrix4(mesh.matrixWorld);
     assert.ok(p.toArray().every(Number.isFinite));assert.ok(p.length()<3,id+' poses remain within 3 metres');probeCount++;
    }
   }
   if(f===.5&&review.has(id))snapshot('pose-'+id);
  }
  if(id==='sleep'){
   const avatar=new THREE.Group();avatar.add(model);
   const {alignSleepingAvatar}=load('lib/bed-furniture.ts');
   for(const fraction of [.1,.3,.5,.7,.9]){
    mixer.setTime(clip.duration*fraction);alignSleepingAvatar(avatar,.92);avatar.updateMatrixWorld(true);
    let lowest=Infinity,count=0;
    for(const mesh of meshes){const flags=mesh.geometry.attributes.maleSleepSupport;if(!flags||!mesh.visible)continue;
     for(let i=0;i<flags.count;i++)if(flags.getX(i)>.5){lowest=Math.min(lowest,mesh.getVertexPosition(i,new THREE.Vector3()).applyMatrix4(mesh.matrixWorld).y);count++;}
    }
    assert.ok(count>50);assert.ok(Math.abs(lowest-.92)<.00001,'male back rests on mattress, not floor or above bed');
   }
   avatar.remove(model);model.updateMatrixWorld(true);
  }
 }
 mixer.stopAllAction();model.updateMatrixWorld(true);
 for(const group of ['face','eyes','nose','mouth'])for(const id of Object.keys(FACIAL_OPTIONS[group])){
  applyMaleCustomization(model,{...appearance,facialFeatures:{...DEFAULT_FACE,[group]:id}});snapshot(group+'-'+id);
 }
 applyMaleCustomization(model,{...appearance,hairStyle:'short'});snapshot('crop');
 applyMaleCustomization(model,{...appearance,hairStyle:'bald'});snapshot('bald');
 applyMaleCustomization(model,{...appearance,outfit:'male-indigo|tapered|cream'});snapshot('wardrobe');
 const report={parts:meshes.length,joints:23,facialGroups:4,presetsPerGroup:5,clips:Object.keys(AVATAR_ANIMATIONS).length,skinnedVertexProbes:probeCount,originalFemaleUnchanged:true};
 fs.writeFileSync(out+'/runtime.json',JSON.stringify(report,null,2));console.log(report);
})().catch(e=>{console.error(e);process.exitCode=1;});
