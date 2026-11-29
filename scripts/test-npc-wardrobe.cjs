const assert=require('node:assert/strict');
const fs=require('node:fs');
const THREE=require('three');
const load=require('./load-ts.cjs');
global.window={URL:{createObjectURL:()=>''}};
global.document={createElementNS:()=>({addEventListener(){},removeEventListener(){},set src(v){}})};
global.fetch=async url=>({ok:true,json:async()=>JSON.parse(fs.readFileSync(`public${url.split('?')[0]}`))});
(async()=>{
  const {FBXLoader}=await import('three/addons/loaders/FBXLoader.js');
  const {clone}=await import('three/addons/utils/SkeletonUtils.js');
  const bytes=fs.readFileSync('public/avatars/Ch03_nonPBR.fbx');
  const source=new FBXLoader().parse(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'');
  const {NPC_CAST}=load('lib/npc-catalog.ts');
  const {preparePlayerCustomization,applyPlayerCustomization}=load('lib/player-customization.ts');
  const {prepareNpcWardrobe,styleNpcWardrobe}=load('lib/npc-wardrobe.ts');
  const original=source.getObjectByName('Ch03').geometry.attributes.position.array.slice();
  const results=[];
  const clips=['idle','walk','run','talk'].map(id=>{
    const clip=THREE.AnimationClip.parse(JSON.parse(fs.readFileSync(`public/avatars/animations/${id}.json`)));
    clip.tracks=clip.tracks.filter(t=>t.name!=='mixamorigHips.position');return clip;
  });
  for(const profile of NPC_CAST.filter(p=>p.gender==='female'&&!['marieme','fatou'].includes(p.id))){
    const model=clone(source);
    model.traverse(o=>{if(o.isMesh){o.geometry=o.geometry.clone();o.material=Array.isArray(o.material)?o.material.map(m=>m.clone()):o.material.clone();}});
    await preparePlayerCustomization(model);await prepareNpcWardrobe(model,profile);
    const a=profile.appearance;
    applyPlayerCustomization(model,a.hairStyle,a.accessory,a.skinTone,a.outfit,a.facialFeatures);styleNpcWardrobe(model,profile);
    const body=model.getObjectByName('Ch03');let layers=0;
    model.traverse(o=>{
      if(!o.userData.npcColorSlot)return;layers++;
      assert.ok(o.visible&&o.isSkinnedMesh);assert.equal(o.skeleton,body.skeleton);
      assert.ok(o.geometry.attributes.position.array.every(Number.isFinite));
      const skin=o.geometry.attributes.skinWeight;
      for(let i=0;i<skin.count;i++)assert.ok(Math.abs(skin.getX(i)+skin.getY(i)+skin.getZ(i)+skin.getW(i)-1)<1e-5);
    });
    assert.ok(layers>0,profile.id);
    assert.equal(model.getObjectByName('modular-dakar-pants').material.map,null);
    assert.equal(body.material[body.userData.coveredPantsMaterialIndex].visible,false);
    assert.ok(model.userData.playerSkinUniform.value.equals(new THREE.Color(a.skinTone)));
    // Stress the actual shared Mixamo rig, not merely its rest-pose weights.
    // This detects numerical explosions; rendered clipping still needs visual review.
    const mixer=new THREE.AnimationMixer(model);let sampledPoseVertices=0;
    for(const clip of clips){
      mixer.stopAllAction();mixer.clipAction(clip).reset().play();
      for(const fraction of [.1,.5,.9]){
        mixer.setTime(clip.duration*fraction);model.updateMatrixWorld(true);body.skeleton.update();
        model.traverse(o=>{
          if(!o.userData.npcColorSlot)return;
          const positions=o.geometry.attributes.position;
          for(let i=0;i<positions.count;i+=17){
            const p=o.applyBoneTransform(i,new THREE.Vector3().fromBufferAttribute(positions,i));
            assert.ok(p.toArray().every(Number.isFinite),`${profile.id}: ${clip.name} nonfinite skinning`);
            assert.ok(p.length()<350,`${profile.id}: ${clip.name} runaway skinning`);sampledPoseVertices++;
          }
        });
      }
    }
    assert.ok(sampledPoseVertices>0);mixer.stopAllAction();mixer.uncacheRoot(model);
    results.push({id:profile.id,role:profile.wardrobe,layers});
    model.traverse(o=>{if(o.isMesh){o.geometry.dispose();for(const m of Array.isArray(o.material)?o.material:[o.material])m.dispose();}});
  }
  assert.deepEqual(source.getObjectByName('Ch03').geometry.attributes.position.array,original);
  console.log(JSON.stringify({femaleVariants:results.length,roles:[...new Set(results.map(p=>p.role))],sourceUnchanged:true,variants:results}));
})().catch(e=>{console.error(e);process.exitCode=1;});
