const fs=require('node:fs'),THREE=require('three');
global.window={URL:{createObjectURL:()=>''}};global.document={createElementNS:()=>({addEventListener(){},removeEventListener(){},set src(v){}})};
(async()=>{
 const {FBXLoader}=await import('three/addons/loaders/FBXLoader.js');const b=fs.readFileSync('public/avatars/Ch03_nonPBR.fbx');const source=new FBXLoader().parse(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'');
 source.updateMatrixWorld(true);const bounds=new THREE.Box3().setFromObject(source),scale=1.8/(bounds.max.y-bounds.min.y);source.scale.setScalar(scale);source.position.set(-(bounds.min.x+bounds.max.x)*scale/2,-bounds.min.y*scale,-(bounds.min.z+bounds.max.z)*scale/2);
 const actor=new THREE.Group();actor.add(source);actor.rotation.y=-Math.PI/2;
 const clip=THREE.AnimationClip.parse(JSON.parse(fs.readFileSync('public/avatars/animations/sleep.json')));clip.tracks=clip.tracks.filter(t=>t.name!=='mixamorigHips.position');const mixer=new THREE.AnimationMixer(source);mixer.clipAction(clip).play();
 const mesh=source.getObjectByName('Ch03'),pos=mesh.geometry.attributes.position;const results=[];
 for(const fraction of [0,.25,.5,.75,.99]){mixer.setTime(clip.duration*fraction);actor.updateMatrixWorld(true);mesh.skeleton.update();const box=new THREE.Box3();for(let i=0;i<pos.count;i++){const p=mesh.applyBoneTransform(i,new THREE.Vector3().fromBufferAttribute(pos,i)).applyMatrix4(mesh.matrixWorld);box.expandByPoint(p);}const head=new THREE.Vector3();source.getObjectByName('mixamorigHead').getWorldPosition(head);results.push({fraction,min:box.min.toArray(),max:box.max.toArray(),head:head.toArray()});}
 const skin=JSON.parse(fs.readFileSync('public/avatars/customization/head-rebuild.json')).skinBody;
 const key=p=>p.map(v=>Math.round(v*100)).join(',');const ids=new Map(skin.map((p,i)=>[key(p),i]));
 const candidates=[];for(let i=0;i<pos.count;i++){const p=[pos.getX(i),pos.getY(i),pos.getZ(i)],id=ids.get(key(p));if(id!==undefined&&p[1]<136&&Math.abs(p[0])<20)candidates.push({i,id});}
 const support=new Set();
 for(let frame=0;frame<128;frame++){mixer.setTime(clip.duration*frame/128);actor.updateMatrixWorld(true);mesh.skeleton.update();let lowest=Infinity,best;for(const c of candidates){const p=mesh.applyBoneTransform(c.i,new THREE.Vector3().fromBufferAttribute(pos,c.i)).applyMatrix4(mesh.matrixWorld);if(p.y<lowest){lowest=p.y;best=c.id;}}support.add(best);}
 fs.writeFileSync('assets/furniture/bed-sleep-support.json',JSON.stringify({bodyIds:[...support],samples:128}));
 console.log(JSON.stringify({scale,results,supportVertices:support.size},null,2));
})().catch(e=>{console.error(e);process.exitCode=1;});
