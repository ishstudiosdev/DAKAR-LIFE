const fs=require('node:fs'),assert=require('node:assert/strict'),THREE=require('three');
const load=require('./load-ts.cjs');
global.window={URL:{createObjectURL:()=>''}};
global.document={createElementNS:()=>({addEventListener(){},removeEventListener(){},set src(v){}})};
(async()=>{
 const {GLTFLoader}=await import('three/addons/loaders/GLTFLoader.js');
 const bytes=fs.readFileSync('public/furniture/bed-teranga.glb');
 const bed=(await new GLTFLoader().parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'')).scene;
 const {BED_ASSET:spec,alignSleepingAvatar,createBedFurniture}=load('lib/bed-furniture.ts');
 let meshes=0,triangles=0;bed.traverse(o=>{if(o.isMesh){meshes++;triangles+=(o.geometry.index?.count??o.geometry.attributes.position.count)/3;}});
 assert.ok(meshes<=spec.drawCallBudget);assert.ok(triangles<=spec.triangleBudget);
 for(const compact of [false,true]){
  bed.scale.set(compact?spec.minimumWidth/spec.width:1,1,compact?spec.minimumDepth/spec.depth:1);
  const bounds=new THREE.Box3().setFromObject(bed),size=bounds.getSize(new THREE.Vector3());
  assert.ok(size.x<(compact?2:3)&&size.z<(compact?3:4),'bed stays within blocked floor tiles');
  assert.ok(Math.abs(bounds.min.y)<.00001);assert.ok(Math.abs(size.y-spec.height)<.00001,'horizontal resizing never scales mattress height');
 }
 bed.scale.set(1,1,1);
 const originalLoad=GLTFLoader.prototype.loadAsync;let resolveAsset;
 GLTFLoader.prototype.loadAsync=()=>new Promise(resolve=>{resolveAsset=resolve;});
 const picks=[[],[],[]];
 const instances=picks.map((list,i)=>createBedFurniture(`bed-${i}`,0,0,i===1,(added,removed)=>{for(const mesh of removed)list.splice(list.indexOf(mesh),1);list.push(...added);}));
 assert.ok(picks.every(list=>list.length===1),'clickable fallback exists during loading');
 instances[2].userData.disposed=true;
 for(let attempt=0;!resolveAsset&&attempt<20;attempt++)await new Promise(resolve=>setTimeout(resolve,5));
 assert.ok(resolveAsset);resolveAsset({scene:bed});await new Promise(resolve=>setTimeout(resolve,10));
 GLTFLoader.prototype.loadAsync=originalLoad;
 assert.equal(picks[0].length,6);assert.equal(picks[1].length,6);
 assert.ok(picks[0].every(mesh=>mesh.userData.homeObjectId==='bed-0'),'all visible parts open the bed interaction');
 assert.notEqual(picks[0][0].geometry,picks[1][0].geometry,'rooms own separate disposable geometry');
 assert.notEqual(picks[0][0].material,picks[1][0].material,'rooms own separate disposable materials');
 assert.equal(instances[2].children.length,1,'async load never mutates an unmounted room');
 const files={};for(const id of ['cornrows-source','head-rebuild','indigo-top','dakar-pants','shoes'])files[id]=JSON.parse(fs.readFileSync(`public/avatars/customization/${id}.json`));
 global.fetch=async url=>({ok:true,json:async()=>files[Object.keys(files).find(id=>url.includes(id))]});
 const {FBXLoader}=await import('three/addons/loaders/FBXLoader.js');
 const fbx=fs.readFileSync('public/avatars/Ch03_nonPBR.fbx');
 const model=new FBXLoader().parse(fbx.buffer.slice(fbx.byteOffset,fbx.byteOffset+fbx.byteLength),'');
 model.updateMatrixWorld(true);const bounds=new THREE.Box3().setFromObject(model),scale=1.8/(bounds.max.y-bounds.min.y);
 model.scale.setScalar(scale);model.position.set(-(bounds.min.x+bounds.max.x)*scale/2,-bounds.min.y*scale,-(bounds.min.z+bounds.max.z)*scale/2);
 await load('lib/player-customization.ts').preparePlayerCustomization(model);
 const actor=new THREE.Group();actor.add(model);actor.rotation.y=-Math.PI/2;
 const clip=THREE.AnimationClip.parse(JSON.parse(fs.readFileSync('public/avatars/animations/sleep.json')));clip.tracks=clip.tracks.filter(t=>t.name!=='mixamorigHips.position');
 const mixer=new THREE.AnimationMixer(model);mixer.clipAction(clip).play();
 const mesh=model.getObjectByName('Ch03'),pos=mesh.geometry.attributes.position,ids=mesh.geometry.attributes.sourceBodyIndex;
 const candidates=[];for(let i=0;i<pos.count;i++)if(ids.getX(i)>=0&&pos.getY(i)<136&&Math.abs(pos.getX(i))<20)candidates.push(i);
 let worstContact=0;const p=new THREE.Vector3();
 for(let frame=0;frame<128;frame++){
  mixer.setTime(clip.duration*frame/128);actor.position.y=.8;alignSleepingAvatar(actor);
  let lowest=Infinity;for(const i of candidates){p.fromBufferAttribute(pos,i);mesh.applyBoneTransform(i,p).applyMatrix4(mesh.matrixWorld);lowest=Math.min(lowest,p.y);}
  worstContact=Math.max(worstContact,Math.abs(lowest-spec.sleepSurface));
  assert.ok(Math.abs(lowest-spec.sleepSurface)<.005,'body rests on bedding throughout supplied sleep loop');
 }
 const {home3DPlan,home3DPath}=load('lib/home-3d-plan.ts');
 const {HOME_OBJECTS}=load('lib/home-objects.ts');
 for(const tier of ['Studio','Appartement','Villa']){
  const rooms=home3DPlan(tier),bed=HOME_OBJECTS.find(b=>b.id==='bed');
  assert.ok(home3DPath({x:5,y:8},bed.stand,rooms).length,'bed approach remains reachable');
 }
 console.log(`Passed: ${triangles} triangles, ${meshes} material draws, both footprints, 128 sleep frames (max contact error ${worstContact.toFixed(6)}m), bedroom access.`);
})().catch(e=>{console.error(e);process.exitCode=1;});

