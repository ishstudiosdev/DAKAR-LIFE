const assert=require('node:assert/strict');
const fs=require('node:fs');
const THREE=require('three');
const load=require('./load-ts.cjs');
global.window={URL:{createObjectURL:()=>''}};
global.document={createElementNS:()=>({addEventListener(){},removeEventListener(){},set src(v){}})};
global.fetch=async url=>({ok:true,json:async()=>JSON.parse(fs.readFileSync(`public${url.split('?')[0]}`))});
(async()=>{
  const {FBXLoader}=await import('three/addons/loaders/FBXLoader.js');
  const bytes=fs.readFileSync('public/avatars/Ch03_nonPBR.fbx');
  const parse=()=>new FBXLoader().parse(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'');
  const {preparePlayerCustomization,applyPlayerCustomization}=load('lib/player-customization.ts');
  const {FATOU_APPEARANCE:look,prepareFatouOutfit,styleFatou}=load('lib/fatou-character.ts');
  const player=parse(),fatou=parse();
  await Promise.all([preparePlayerCustomization(player),preparePlayerCustomization(fatou)]);
  const original=player.getObjectByName('Ch03').geometry.attributes.position.array.slice();
  await prepareFatouOutfit(fatou);
  applyPlayerCustomization(fatou,look.hairStyle,look.accessory,look.skinTone,look.outfit,look.facialFeatures);styleFatou(fatou);
  const body=fatou.getObjectByName('Ch03');
  const dress=fatou.getObjectByName('Fatou_FlaredDress');
  const wrap=fatou.getObjectByName('Fatou_Headwrap');
  assert.ok(dress.visible && dress.isSkinnedMesh && wrap.visible && wrap.isSkinnedMesh);
  assert.equal(dress.skeleton,body.skeleton);
  assert.equal(wrap.skeleton,body.skeleton);
  dress.geometry.computeBoundingBox();
  assert.ok(dress.geometry.boundingBox.max.x-dress.geometry.boundingBox.min.x>50,'dress has a flared silhouette, not narrow trousers');
  assert.ok(dress.geometry.boundingBox.min.y<23,'dress reaches the ankles');
  assert.equal(fatou.getObjectByName('modular-dakar-pants').visible,false);
  assert.equal(fatou.getObjectByName('modular-indigo-top').visible,false);
  assert.equal(body.material[body.userData.coveredPantsMaterialIndex].visible,false);
  assert.equal(body.material[body.userData.coveredTopMaterialIndex].visible,false);
  assert.equal(fatou.getObjectByName('reference-cornrows').visible,false);
  let count=0;
  fatou.traverse(part=>{
    if(!part.userData.fatouGarment)return;
    count++;
    const w=part.geometry.attributes.skinWeight,idx=part.geometry.attributes.skinIndex;
    for(let i=0;i<w.count;i++) {
      let sum=0;for(let k=0;k<4;k++){sum+=w.getComponent(i,k);assert.ok(idx.getComponent(i,k)<body.skeleton.bones.length);}
      assert.ok(Math.abs(sum-1)<1e-5);
    }
  });
  assert.ok(count>=9);
  const wrapWeights=wrap.geometry.attributes.skinWeight,wrapIds=wrap.geometry.attributes.skinIndex;
  for(let i=0;i<wrapWeights.count;i++) {
    assert.equal(wrapWeights.getX(i),1);
    assert.equal(body.skeleton.bones[wrapIds.getX(i)].name,'mixamorigHead');
  }
  const head=fatou.getObjectByName('mixamorigHead');
  const positions=wrap.geometry.attributes.position;
  let sample=0;for(let i=1;i<positions.count;i++)if(positions.getX(i)>positions.getX(sample))sample=i;
  fatou.updateMatrixWorld(true);body.skeleton.update();
  const rest=wrap.applyBoneTransform(sample,new THREE.Vector3().fromBufferAttribute(positions,sample));
  head.rotation.y=.6;fatou.updateMatrixWorld(true);body.skeleton.update();
  const moved=wrap.applyBoneTransform(sample,new THREE.Vector3().fromBufferAttribute(positions,sample));
  assert.ok(moved.distanceTo(rest)>.5,'cloth wrap follows head pose');
  assert.deepEqual(player.getObjectByName('Ch03').geometry.attributes.position.array,original,'player geometry preserved');
  assert.equal(player.getObjectByName('Fatou_FlaredDress'),undefined);
  console.log(`Fatou: ${count} weighted dress/headwrap panels, ankle-length flared silhouette, hidden source clothes, head-following wrap and isolated player verified.`);
})().catch(e=>{console.error(e);process.exitCode=1;});
