const assert = require('node:assert/strict');
const fs = require('node:fs');
const THREE = require('three');
global.window = { URL: { createObjectURL: () => '' } };
global.document = { createElementNS: () => ({ addEventListener(){}, removeEventListener(){}, set src(v){} }) };
(async () => {
  const data = JSON.parse(fs.readFileSync('public/avatars/customization/cornrows-source.json'));
  const headData=JSON.parse(fs.readFileSync('public/avatars/customization/head-rebuild.json'));
  const topData=JSON.parse(fs.readFileSync('public/avatars/customization/indigo-top.json'));
  const pantsData=JSON.parse(fs.readFileSync('public/avatars/customization/dakar-pants.json'));
  const shoesData=JSON.parse(fs.readFileSync('public/avatars/customization/shoes.json'));
  global.fetch = async url => ({ok:true,json:async()=>url.includes('shoes') ? shoesData : url.includes('head-rebuild') ? headData : url.includes('dakar-pants') ? pantsData : url.includes('indigo-top') ? topData : data});
  const {FBXLoader} = await import('three/addons/loaders/FBXLoader.js');
  const bytes = fs.readFileSync('public/avatars/Ch03_nonPBR.fbx');
  const model = new FBXLoader().parse(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'');
  const mesh = model.getObjectByName('Ch03');
  const before = mesh.geometry.attributes.position.array.slice();
  const {preparePlayerCustomization,applyPlayerCustomization} = require('./load-ts.cjs')('lib/player-customization.ts');
  await preparePlayerCustomization(model);
  for (const glasses of ['none','glasses','none']) applyPlayerCustomization(model,'braids',glasses);
  assert.deepEqual(mesh.geometry.attributes.position.array,before,'face/body geometry remains original');
  assert.ok(mesh.userData.customizationCounts.glasses>0);
  assert.ok(mesh.userData.customizationCounts.hair>0);
  assert.equal(mesh.material[0].visible,true,'face and eyes stay visible');
  const hair=model.getObjectByName('reference-cornrows');
  const head=model.getObjectByName('mixamorigHead');
  assert.equal(hair.parent,head);
  for(const ear of headData.ears) assert.equal(model.getObjectByName(ear.name).parent,head,'ears follow the existing head rig');
  applyPlayerCustomization(model,'bald','none');
  assert.equal(hair.visible,false,'bald view hides cornrows');
  assert.equal(model.getObjectByName('reference-scalp').visible,true,'bald view retains the complete skull');
  const skull=model.getObjectByName('reference-scalp');
  assert.ok(skull.isSkinnedMesh,'skull blends with neck rather than rigidly separating');
  assert.equal(skull.skeleton,mesh.skeleton);
  const {SKIN_TONES}=require('./load-ts.cjs')('lib/skin-tones.ts');
  assert.equal(SKIN_TONES.length,5);
  const originalTexture=mesh.material[0].map;
  const shader={vertexShader:'#include <begin_vertex>',fragmentShader:'#include <map_fragment>\n#include <normal_fragment_maps>\n#include <lights_phong_fragment>',uniforms:{}};
  mesh.material[0].onBeforeCompile(shader,{});
  assert.equal(shader.uniforms.playerSkinTone,model.userData.playerSkinUniform);
  assert.ok(shader.fragmentShader.includes('skinCoverage'));
  const colors=[];
  for(const tone of SKIN_TONES) {
    applyPlayerCustomization(model,'braids','none',tone.color);
    const expected=new THREE.Color(tone.color);
    assert.ok(shader.uniforms.playerSkinTone.value.equals(expected),'skin shader updates without replacing the body');
    assert.ok(skull.material.color.equals(expected),'skull uses the same tone');
    for(const ear of headData.ears) assert.ok(model.getObjectByName(ear.name).material.color.equals(expected),'ears use the same tone');
    assert.equal(mesh.material[0].map,originalTexture,'clothes and eye atlas is preserved');
    colors.push(expected.r*.2126+expected.g*.7152+expected.b*.0722);
  }
  for(let i=1;i<colors.length;i++) assert.ok(colors[i]-colors[i-1]>.015,'five tones remain clearly separated');
  assert.ok(mesh.geometry.attributes.skinEligible.array.some(v=>v===1),'source-body eligibility mask is present');
  const border=headData.skull.border.flatMap((isBorder,i)=>isBorder ? [i] : []);
  const sourcePositions=mesh.geometry.attributes.position;
  const matches=border.map(i=>{
    const p=new THREE.Vector3().fromBufferAttribute(skull.geometry.attributes.position,i);
    let best=-1,distance=Infinity;
    for(let j=0;j<sourcePositions.count;j++) {
      const d=p.distanceToSquared(new THREE.Vector3().fromBufferAttribute(sourcePositions,j));
      if(d<distance) {distance=d;best=j;}
    }
    assert.ok(distance<1e-7,'border retains original source positions');
    return [i,best];
  });
  assert.ok(mesh.geometry.attributes.headCleanup.array.some(v=>v>0),'face cleanup is present');
  const relative=hair.matrix.clone();
  const neck=model.getObjectByName('mixamorigNeck');
  for(const [x,y,z] of [[0,0,0],[.35,0,0],[-.35,0,0],[0,.65,0],[0,-.65,0],[.2,.3,.35]]) {
    head.rotation.set(x,y,z);
    if(neck) neck.rotation.x=x*.4;
    model.updateMatrixWorld(true);
    const actual=head.matrixWorld.clone().invert().multiply(hair.matrixWorld);
    actual.elements.forEach((x,i)=>assert.ok(Math.abs(x-relative.elements[i])<1e-5,'hair attachment remains fixed through head poses'));
    mesh.skeleton.update();
    for(const [i,j] of matches) {
      const repaired=skull.applyBoneTransform(i,new THREE.Vector3().fromBufferAttribute(skull.geometry.attributes.position,i));
      const original=mesh.applyBoneTransform(j,new THREE.Vector3().fromBufferAttribute(sourcePositions,j));
      assert.ok(repaired.distanceTo(original)<.002,'animated skull border stays joined to original neck');
    }
  }
  assert.ok(data.position.every(Number.isFinite));
  assert.ok(data.scalpColor.every(c=>Number.isFinite(c)&&c>=0&&c<=1));
  assert.ok(data.position.length/9<35000);
  for(const influences of headData.skull.weights) {
    assert.ok(Object.keys(influences).length<=4);
    assert.ok(Math.abs(Object.values(influences).reduce((a,b)=>a+b,0)-1)<1e-5);
  }
  console.log('Five skin tones share body/skull/ear colour controls; original texture and geometry preserved; glasses isolated; skull seam stays closed through six head/neck poses; normalized weights and asset budget valid.');
})().catch(e=>{console.error(e);process.exitCode=1});
