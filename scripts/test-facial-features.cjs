const fs=require('node:fs'),assert=require('node:assert/strict'),THREE=require('three');
global.window={URL:{createObjectURL:()=>''}};
global.document={createElementNS:()=>({addEventListener(){},removeEventListener(){},set src(v){}})};
(async()=>{
  const load=require('./load-ts.cjs');const {DEFAULT_FACE,FACIAL_OPTIONS,faceKey,normalizeFace,encodeFace,decodeFace,deformFacePoint}=load('lib/facial-features.ts');
  for(const group of ['nose','mouth','eyes','face'])assert.equal(Object.keys(FACIAL_OPTIONS[group]).length,5);
  assert.deepEqual(normalizeFace({nose:'nope',eyes:3,face:null}),DEFAULT_FACE);
  assert.deepEqual(decodeFace('round'),DEFAULT_FACE);
  const parity=JSON.parse(fs.readFileSync('art/characters/face-forms-review/cage-parity.json'));
  for(const sample of parity){const actual=deformFacePoint(...sample.input,sample.features);assert.ok(actual.every((x,i)=>Math.abs(x-sample.output[i])<1e-10),'Blender/runtime cage parity');}
  let combinations=0,minDet=Infinity;const probes=[],fingerprints=new Set();
  for(const x of [0,.01,.02,.04,.065])for(const y of [-.095,-.065])for(const z of [1.36,1.396,1.414,1.43,1.452,1.475,1.50])probes.push([x,y,z]);
  function determinant(p,f){const h=1e-5,a=deformFacePoint(...p,f),col=[];for(let k=0;k<3;k++){const q=[...p];q[k]+=h;col.push(deformFacePoint(...q,f).map((v,i)=>(v-a[i])/h));}return col[0][0]*(col[1][1]*col[2][2]-col[2][1]*col[1][2])-col[1][0]*(col[0][1]*col[2][2]-col[2][1]*col[0][2])+col[2][0]*(col[0][1]*col[1][2]-col[1][1]*col[0][2]);}
  for(const nose in FACIAL_OPTIONS.nose)for(const mouth in FACIAL_OPTIONS.mouth)for(const eyes in FACIAL_OPTIONS.eyes)for(const face in FACIAL_OPTIONS.face){
    const f={nose,mouth,eyes,face};assert.deepEqual(decodeFace(encodeFace(f)),f);assert.deepEqual(normalizeFace(JSON.parse(JSON.stringify(f))),f);combinations++;
    fingerprints.add(probes.flatMap(p=>deformFacePoint(...p,f).map(x=>x.toFixed(5))).join(','));
    for(const p of probes){const det=determinant(p,f);minDet=Math.min(minDet,det);assert.ok(det>.03,`${faceKey(f)} folded cage at ${p}, det=${det}`);}
  }
  assert.equal(fingerprints.size,625,'all combined feature selections produce distinct cage geometry');
  const files={};for(const id of ['cornrows-source','head-rebuild','indigo-top','dakar-pants','shoes'])files[id]=JSON.parse(fs.readFileSync(`public/avatars/customization/${id}.json`));
  global.fetch=async url=>({ok:true,json:async()=>files[Object.keys(files).find(id=>url.includes(id))]});
  const {FBXLoader}=await import('three/addons/loaders/FBXLoader.js');const bytes=fs.readFileSync('public/avatars/Ch03_nonPBR.fbx');
  const model=new FBXLoader().parse(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'');
  const {preparePlayerCustomization,applyPlayerCustomization}=load('lib/player-customization.ts');await preparePlayerCustomization(model);
  const source=model.getObjectByName('Ch03'),basis=source.geometry.attributes.position.array.slice(),normal=source.geometry.attributes.normal.array.slice();
  const weights=source.geometry.attributes.skinWeight.array.slice(),indices=source.geometry.attributes.skinIndex.array.slice();
  const bounds=source.geometry.attributes.position,mask=[];for(let i=0;i<bounds.count;i++)if(bounds.getY(i)>=131)mask.push(i);
  const topology=source.geometry.index?.array.slice(),surfaces=model.userData.faceRig.surfaces;
  const skull=model.getObjectByName('reference-scalp'),border=files['head-rebuild'].skull.border.flatMap((b,i)=>b ? [i] : []);
  const matches=border.map(i=>{const p=new THREE.Vector3().fromBufferAttribute(skull.geometry.attributes.position,i);let best=-1,d=Infinity;for(let j=0;j<bounds.count;j++){const q=new THREE.Vector3().fromBufferAttribute(bounds,j),distance=p.distanceToSquared(q);if(distance<d){d=distance;best=j;}}assert.ok(d<1e-7);return [i,best];});
  assert.ok(surfaces.some(s=>s.mesh.name==='reference-scalp'));assert.ok(surfaces.some(s=>s.mesh.name==='reference-cornrows'));assert.equal(surfaces.filter(s=>s.mesh.name.startsWith('HeadReference_Ear_')).length,2);
  const differences={},choices=[],speed=[];
  for(const group of ['nose','mouth','eyes','face']){
    differences[group]={};const snapshots=[];
    for(const id in FACIAL_OPTIONS[group]){
      const f={...DEFAULT_FACE,[group]:id};choices.push(f);
      const at=performance.now();applyPlayerCustomization(model,'braids','glasses','#89583c','indigo-tank|dakar-print|leather-sandals',f);speed.push(performance.now()-at);
      const array=source.geometry.attributes.position.array;let max=0;
      for(let i=0;i<array.length;i++){const k=Math.floor(i/3)*3;if(basis[k+1]<131 || (Math.abs(basis[k])>15 && basis[k+1]<135.5))assert.ok(Math.abs(array[i]-basis[i])<.0001,'no body/hand deformation');if(Math.abs(basis[k])<10)max=Math.max(max,Math.abs(array[i]-basis[i]));assert.ok(Number.isFinite(array[i]));}
      assert.ok([...source.geometry.attributes.normal.array].every(Number.isFinite));differences[group][id]=max*10;
      if(id!==DEFAULT_FACE[group])assert.ok(max>.15,`${group}/${id}: invisible variation under 1.5mm`);
      for(const previous of snapshots){let d=0;for(const i of mask)for(let k=0;k<3;k++)d=Math.max(d,Math.abs(array[i*3+k]-previous[i*3+k]));assert.ok(d>.12,`${group}/${id}: duplicates another option`);}
      snapshots.push(array.slice());
      // Same selection is a strict no-op: no new arrays or per-frame updates.
      const version=source.geometry.attributes.position.version;applyPlayerCustomization(model,'braids','none','#503426','streetwear',f);assert.equal(source.geometry.attributes.position.version,version);
    }
  }
  const {syncWorld3DAvatar}=load('lib/world-3d-avatar.ts');const world=new THREE.Group();world.userData.playerRig={model};
  const selected={nose:'wide',mouth:'full',eyes:'round',face:'heart'};
  const {playerToRow,playerAppearancePatch}=load('lib/multiplayer.ts');
  assert.deepEqual(decodeFace(playerToRow('test-only',{facialFeatures:selected,username:'Face test',eyeShape:'round'}).eye_shape),selected,'database row preserves full face without a schema change');
  const patch=playerAppearancePatch({facialFeatures:selected,eyeShape:'round',balance:999999,energy:0});assert.deepEqual(decodeFace(patch.eye_shape),selected);assert.ok(!('balance' in patch) && !('cfa_balance' in patch) && !('energy' in patch),'appearance sync never writes economy/needs fields');
  syncWorld3DAvatar(world,{skinTone:'#89583c',outfitColor:'#2d6a4f',facialFeatures:selected});assert.equal(model.userData.faceRig.key,faceKey(selected));
  const {SKIN_TONES}=load('lib/skin-tones.ts');
  for(const tone of SKIN_TONES) {
    applyPlayerCustomization(model,'braids','none',tone.color,'streetwear',selected);
    assert.ok(skull.material.color.equals(new THREE.Color(tone.color)));
    for(const ear of files['head-rebuild'].ears)assert.ok(model.getObjectByName(ear.name).material.color.equals(skull.material.color));
  }
  const mixer=new THREE.AnimationMixer(model);let posedSamples=0;
  for(const id of ['walk','run','sit','sleep']){
    const clip=THREE.AnimationClip.parse(JSON.parse(fs.readFileSync(`public/avatars/animations/${id}.json`)));clip.tracks=clip.tracks.filter(t=>t.name!=='mixamorigHips.position');mixer.stopAllAction();mixer.clipAction(clip).reset().play();
    for(const t of [.1,.5,.9]){mixer.setTime(clip.duration*t);model.updateMatrixWorld(true);source.skeleton.update();for(const i of mask.filter((_,j)=>j%23===0)){const p=source.applyBoneTransform(i,new THREE.Vector3().fromBufferAttribute(source.geometry.attributes.position,i));assert.ok(p.toArray().every(Number.isFinite));}for(const [i,j] of matches){const a=skull.applyBoneTransform(i,new THREE.Vector3().fromBufferAttribute(skull.geometry.attributes.position,i)),b=source.applyBoneTransform(j,new THREE.Vector3().fromBufferAttribute(source.geometry.attributes.position,j));assert.ok(a.distanceTo(b)<.003,'morphed skull/face seam remains closed through actual game clips');}posedSamples++;}
  }
  applyPlayerCustomization(model,'braids','none','#89583c','streetwear',DEFAULT_FACE);
  assert.deepEqual(source.geometry.attributes.position.array,basis,'reset exactly recovers the approved geometry');assert.deepEqual(source.geometry.attributes.normal.array,normal,'reset exactly recovers split normals');
  assert.deepEqual(source.geometry.attributes.skinWeight.array,weights);assert.deepEqual(source.geometry.attributes.skinIndex.array,indices);assert.deepEqual(source.geometry.index?.array,topology,'no topology/rig changes');
  const report={groups:4,choicesPerGroup:5,combinedOptions:combinations,paritySamples:parity.length,cageProbes:combinations*probes.length,minDeterminant:minDet,actualGeometryOptions:choices.length,distinctMaximumDisplacementsMm:differences,posedSamples,maxMorphUpdateMs:Math.max(...speed),resetExact:true,sourceRigUnchanged:true};
  fs.writeFileSync('art/characters/face-forms-review/runtime-audit.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report));
})().catch(error=>{console.error(error);process.exitCode=1;});
