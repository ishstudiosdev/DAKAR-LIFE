const assert=require('node:assert/strict');
const fs=require('node:fs');
const THREE=require('three');
global.window={URL:{createObjectURL:()=>''}};
global.document={createElementNS:()=>({addEventListener(){},removeEventListener(){},set src(v){}})};
(async()=>{
  const files={};
  for(const id of ['cornrows-source','head-rebuild','indigo-top','dakar-pants','shoes']) files[id]=JSON.parse(fs.readFileSync(`public/avatars/customization/${id}.json`));
  global.fetch=async url=>({ok:true,json:async()=>files[Object.keys(files).find(id=>url.includes(id))]});
  const {FBXLoader}=await import('three/addons/loaders/FBXLoader.js');
  const bytes=fs.readFileSync('public/avatars/Ch03_nonPBR.fbx');
  const model=new FBXLoader().parse(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'');
  const source=model.getObjectByName('Ch03');
  const positions=source.geometry.attributes.position.array.slice();
  const {preparePlayerCustomization,applyPlayerCustomization}=require('./load-ts.cjs')('lib/player-customization.ts');
  await preparePlayerCustomization(model);
  const top=model.getObjectByName('modular-indigo-top'),trim=model.getObjectByName('modular-indigo-trim');
  const pants=model.getObjectByName('modular-dakar-pants');
  const pantsTrim=model.getObjectByName('modular-dakar-pants-trim');
  const {outfitTop,outfitPants,combineOutfit}=require('./load-ts.cjs')('lib/modular-top.ts');
  for(const upper of ['streetwear','indigo-tank'])for(const lower of ['original','dakar-print']) {
    const outfit=combineOutfit(upper,lower);
    assert.equal(outfitTop(outfit),upper);assert.equal(outfitPants(outfit),lower);
    applyPlayerCustomization(model,'braids','none','#89583c',outfit);
    assert.equal(top.visible,upper==='indigo-tank');assert.equal(pants.visible,lower==='dakar-print');
    assert.equal(pantsTrim.visible,pants.visible);
    assert.equal(source.material[source.userData.coveredPantsMaterialIndex].visible,!pants.visible);
    assert.equal(source.material[source.userData.coveredTopMaterialIndex].visible,!top.visible);
  }
  assert.equal(pants.skeleton,source.skeleton);
  assert.equal(source.userData.customizationCounts.modularPants,files['dakar-pants'].expectedCoveredTriangles);
  assert.equal(pants.geometry.attributes.uv.count,pants.geometry.attributes.position.count);
  assert.equal(pants.material.map.colorSpace,THREE.SRGBColorSpace);
  assert.equal(source.userData.customizationCounts.modularTop,files['indigo-top'].expectedCoveredTriangles);
  const covered=source.material[source.userData.coveredTopMaterialIndex];
  const {syncWorld3DAvatar}=require('./load-ts.cjs')('lib/world-3d-avatar.ts');
  const playerGroup=new THREE.Group();playerGroup.userData.playerRig={model};
  for(const outfit of ['streetwear','indigo-tank','streetwear']) {
    syncWorld3DAvatar(playerGroup,{skinTone:'#89583c',outfitColor:'#2d6a4f',hairStyle:'braids',accessory:'none',outfit});
    assert.equal(top.visible,outfit==='indigo-tank','saved outfit synchronizes through the real world-avatar path');
  }
  for(const outfit of ['streetwear','indigo-tank','streetwear','indigo-tank']) {
    applyPlayerCustomization(model,'braids','none','#89583c',outfit);
    assert.equal(top.visible,outfit==='indigo-tank');assert.equal(trim.visible,top.visible);
    assert.equal(covered.visible,!top.visible,'original covered panels are hidden only while new top is worn');
  }
  assert.deepEqual(source.geometry.attributes.position.array,positions,'source model is reversible and untouched');
  assert.equal(top.skeleton,source.skeleton);assert.equal(trim.skeleton,source.skeleton);
  const topColor=top.material.color.clone(),texture=source.material[0].map;
  const {SKIN_TONES}=require('./load-ts.cjs')('lib/skin-tones.ts');
  for(const tone of SKIN_TONES) {
    applyPlayerCustomization(model,'braids','none',tone.color,'indigo-tank');
    assert.ok(top.material.color.equals(topColor),'skin changes never recolour the garment');
    assert.equal(source.material[0].map,texture);
  }
  const shader={vertexShader:'#include <begin_vertex>',fragmentShader:'#include <map_fragment>',uniforms:{}};
  covered.onBeforeCompile(shader,{});
  assert.equal(shader.uniforms.playerSkinTone,model.userData.playerSkinUniform,'restoring the original top retains dynamic skin on the waist');
  const pantsMode=process.env.DAKAR_GARMENT==='pants';
  const garment=pantsMode ? pants : top;
  const asset=files[pantsMode ? 'dakar-pants' : 'indigo-top'];
  for(const panel of asset.panels)for(const weights of panel.weights) {
    assert.ok(Object.keys(weights).length<=4);
    assert.ok(Math.abs(Object.values(weights).reduce((a,b)=>a+b,0)-1)<1e-5);
  }
  // Match panel vertices to their source surface. After posing, the garment must
  // retain its small fitting allowance rather than floating away from the torso.
  const unique=new Map();
  const pa=garment.geometry.attributes.position,sp=source.geometry.attributes.position;
  for(let i=0;i<pa.count;i++) {
    const p=new THREE.Vector3().fromBufferAttribute(pa,i);const key=p.toArray().map(x=>x.toFixed(4)).join(',');
    if(unique.has(key))continue;
    let best=-1,distance=Infinity;
    const sourceVertex=pantsMode ? asset.panels[0].sourceVertex[i] : undefined;
    for(let j=0;j<sp.count;j++) {
      if(sourceVertex!==undefined && source.geometry.attributes.sourceBodyIndex.getX(j)!==sourceVertex)continue;
      const d=(p.x-sp.getX(j))**2+(p.y-sp.getY(j))**2+(p.z-sp.getZ(j))**2;
      if(d<distance){distance=d;best=j;}
    }
    assert.ok(distance<.26**2,'rest fit remains under 2.6mm');
    unique.set(key,[i,best]);
  }
  const mixer=new THREE.AnimationMixer(model),poses=[];let maxFitCm=0;
  for(const id of ['walk','run','sit','sleep']) {
    const clip=THREE.AnimationClip.parse(JSON.parse(fs.readFileSync(`public/avatars/animations/${id}.json`)));
    clip.tracks=clip.tracks.filter(track=>track.name!=='mixamorigHips.position');
    mixer.stopAllAction();const action=mixer.clipAction(clip);action.reset().play();
    for(const fraction of [.05,.25,.5,.75,.95]) {
      mixer.setTime(clip.duration*fraction);model.updateMatrixWorld(true);source.skeleton.update();
      for(const [i,j] of unique.values()) {
        const garmentPoint=garment.applyBoneTransform(i,new THREE.Vector3().fromBufferAttribute(pa,i));
        const body=source.applyBoneTransform(j,new THREE.Vector3().fromBufferAttribute(sp,j));
        assert.ok(garmentPoint.toArray().every(Number.isFinite));
        const fit=garmentPoint.distanceTo(body);maxFitCm=Math.max(maxFitCm,fit);
        assert.ok(fit<.5,`${id}: garment drift exceeds 5mm (${fit}cm)`);
      }
      if(fraction===.5) poses.push({id,bones:source.skeleton.bones.map((bone,i)=>({name:bone.name,matrix:bone.matrixWorld.clone().multiply(source.skeleton.boneInverses[i]).toArray()}))});
    }
  }
  const out=`art/characters/${pantsMode ? 'pants' : 'top'}-review`;fs.mkdirSync(out,{recursive:true});
  fs.writeFileSync(`${out}/animation-poses.json`,JSON.stringify(poses));
  const report={coveredTriangles:asset.expectedCoveredTriangles,garmentTriangles:asset.panels.reduce((n,p)=>n+p.position.length/9,0),sampledFrames:20,maxFitMillimeters:maxFitCm*10,sourcePreserved:true};
  fs.writeFileSync(`${out}/fit-audit.json`,JSON.stringify(report,null,2));
  console.log(JSON.stringify(report));
})().catch(error=>{console.error(error);process.exitCode=1;});
