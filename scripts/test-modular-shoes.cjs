const assert=require('node:assert/strict');
const fs=require('node:fs');
const THREE=require('three');
global.window={URL:{createObjectURL:()=>''}};
global.document={createElementNS:()=>({addEventListener(){},removeEventListener(){},set src(v){}})};
(async()=>{
  const files={};
  for(const id of ['cornrows-source','head-rebuild','indigo-top','dakar-pants','shoes'])files[id]=JSON.parse(fs.readFileSync(`public/avatars/customization/${id}.json`));
  global.fetch=async url=>({ok:true,json:async()=>files[Object.keys(files).find(id=>url.includes(id))]});
  const {FBXLoader}=await import('three/addons/loaders/FBXLoader.js');
  const bytes=fs.readFileSync('public/avatars/Ch03_nonPBR.fbx');
  const model=new FBXLoader().parse(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'');
  const source=model.getObjectByName('Ch03'),before=source.geometry.attributes.position.array.slice();
  const {preparePlayerCustomization,applyPlayerCustomization}=require('./load-ts.cjs')('lib/player-customization.ts');
  const {SHOE_STYLES,outfitShoes,outfitPants,outfitTop,combineOutfit}=require('./load-ts.cjs')('lib/modular-top.ts');
  const {SKIN_TONES}=require('./load-ts.cjs')('lib/skin-tones.ts');
  const {syncWorld3DAvatar}=require('./load-ts.cjs')('lib/world-3d-avatar.ts');
  await preparePlayerCustomization(model);
  const shoes=[];model.traverse(o=>{if(o.userData.modularShoes)shoes.push(o);});
  assert.ok(shoes.length>0 && shoes.length<=8,'material batching limits footwear draw calls');
  assert.equal(source.userData.customizationCounts.modularShoes,files.shoes.expectedCoveredTriangles,'all original soles and uppers, no body triangles');
  const bodyIds=source.geometry.attributes.sourceBodyIndex,positions=source.geometry.attributes.position;
  let originalShoeVertices=0;
  for(const group of source.geometry.groups)if(group.materialIndex===source.userData.coveredShoesMaterialIndex)for(let i=group.start;i<group.start+group.count;i++) {
    const vertex=source.geometry.index ? source.geometry.index.getX(i) : i;
    assert.equal(bodyIds.getX(vertex),-1);assert.ok(positions.getY(vertex)<13);originalShoeVertices++;
  }
  assert.ok(originalShoeVertices>1000);
  for(const upper of ['streetwear','indigo-tank'])for(const lower of ['original','dakar-print'])for(const style of SHOE_STYLES) {
    const outfit=combineOutfit(upper,lower,style);
    assert.equal(outfitTop(outfit),upper);assert.equal(outfitPants(outfit),lower);assert.equal(outfitShoes(outfit),style);
    assert.equal(outfitShoes(JSON.parse(JSON.stringify({outfit})).outfit),style,'saved outfit round-trips');
    for(const tone of SKIN_TONES) {
      applyPlayerCustomization(model,'braids','none',tone.color,outfit);
      for(const shoe of shoes) {
        assert.equal(shoe.visible,shoe.userData.modularShoes===style);
        assert.equal(shoe.skeleton,source.skeleton);
        if(shoe.userData.shoeSkin)assert.ok(shoe.material.color.equals(model.userData.playerSkinUniform.value),'bare feet match all five body tones');
      }
      assert.equal(source.material[source.userData.coveredShoesMaterialIndex].visible,style==='original');
      assert.equal(model.getObjectByName('modular-indigo-top').visible,upper==='indigo-tank');
      assert.equal(model.getObjectByName('modular-dakar-pants').visible,lower==='dakar-print');
    }
    const world=new THREE.Group();world.userData.playerRig={model};syncWorld3DAvatar(world,{outfit,skinTone:'#89583c',hairStyle:'braids',accessory:'none',outfitColor:'#2d6a4f'});
    for(const shoe of shoes)assert.equal(shoe.visible,shoe.userData.modularShoes===style,'real world avatar path applies shoes');
  }
  for(const legacy of [undefined,'streetwear','indigo-tank','streetwear|dakar-print','unknown'])assert.equal(outfitShoes(legacy),'original');
  assert.equal(outfitShoes('streetwear|original|untrusted'),'original');
  assert.deepEqual(source.geometry.attributes.position.array,before,'source body and shoes are never destructively edited');
  const triangles={};
  for(const [variant,asset] of Object.entries(files.shoes.variants)) {
    triangles[variant]=asset.panels.reduce((sum,p)=>sum+p.position.length/9,0);assert.ok(triangles[variant]<8000);
    for(const panel of asset.panels)for(let i=0;i<panel.weights.length;i++) {
      const weights=panel.weights[i];assert.ok(Object.keys(weights).length<=4);assert.ok(Math.abs(Object.values(weights).reduce((a,b)=>a+b,0)-1)<1e-5);
      const x=panel.position[i*3];assert.ok(Object.keys(weights).every(name=>!name.includes(x>0 ? 'Right' : 'Left')),'no opposite-foot influence');
    }
  }
  const mixer=new THREE.AnimationMixer(model);let sampled=0;
  for(const id of ['walk','run','sit','sleep']) {
    const clip=THREE.AnimationClip.parse(JSON.parse(fs.readFileSync(`public/avatars/animations/${id}.json`)));
    clip.tracks=clip.tracks.filter(t=>t.name!=='mixamorigHips.position');mixer.stopAllAction();mixer.clipAction(clip).reset().play();
    for(const fraction of [.05,.25,.5,.75,.95]) {
      mixer.setTime(clip.duration*fraction);model.updateMatrixWorld(true);source.skeleton.update();sampled++;
      for(const shoe of shoes) {
        const p=shoe.geometry.attributes.position,w=shoe.geometry.attributes.skinWeight;
        for(let i=0;i<p.count;i++) {
          const posed=shoe.applyBoneTransform(i,new THREE.Vector3().fromBufferAttribute(p,i));assert.ok(posed.toArray().every(Number.isFinite));
          assert.ok(Math.abs(w.getX(i)+w.getY(i)+w.getZ(i)+w.getW(i)-1)<1e-5);
          assert.ok(posed.length()<250,`${id}: footwear explodes out of character bounds`);
        }
      }
    }
  }
  const report={outfitCombinations:12,skinTones:5,sampledFrames:sampled,originalShoeTriangles:files.shoes.expectedCoveredTriangles,triangles,sourcePreserved:true,footwearDrawCalls:shoes.length};
  fs.mkdirSync('art/characters/shoes-review',{recursive:true});fs.writeFileSync('art/characters/shoes-review/audit.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report));
})().catch(error=>{console.error(error);process.exitCode=1;});
