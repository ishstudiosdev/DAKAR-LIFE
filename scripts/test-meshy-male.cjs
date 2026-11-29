const assert=require('node:assert/strict');
const fs=require('node:fs');
const crypto=require('node:crypto');
const THREE=require('three');
const load=require('./load-ts.cjs');

(async()=>{
  const {GLTFLoader}=await import('three/addons/loaders/GLTFLoader.js');
  const {maleClipInPlace,prepareMalePreviewMaterials}=load('lib/male-model.ts');
  const path='public/avatars/male/meshy-male-rigged-v1.glb',bytes=fs.readFileSync(path);
  const digest=crypto.createHash('sha256').update(bytes).digest('hex');
  assert.equal(digest,'1b4ff70bded5905949c26b8ddfc9b90f94e51a11a2611c521192f1aae957f8c6');
  const loader=new GLTFLoader();
  // No browser image decoder is needed for this geometry/animation-only audit.
  loader.register(()=>({name:'DakarAuditTextureStub',loadTexture:async()=>new THREE.Texture()}));
  const gltf=await loader.parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'');
  const model=gltf.scene;let body,hips;
  model.traverse(o=>{if(o.isSkinnedMesh)body=o;if(/^mixamorig:?Hips$/.test(o.name))hips=o;});
  assert.ok(body&&hips);assert.equal(body.skeleton.bones.length,23);
  assert.deepEqual(gltf.animations.map(a=>a.name).sort(),['Running','Walking']);
  assert.equal(body.geometry.index.count/3,30805);assert.equal(body.morphTargetInfluences?.length??0,0);
  model.updateMatrixWorld(true);const rest=new THREE.Box3().setFromObject(model);
  assert.ok(Math.abs(rest.max.y-rest.min.y-1.8)<.001,'source is 1.8m, not centimetres or a bone helper');
  const geometryInvariants=['position','uv','skinIndex','skinWeight'].map(name=>[name,body.geometry.getAttribute(name).array.slice()]);
  prepareMalePreviewMaterials(model);
  for(const [name,before] of geometryInvariants)assert.deepEqual(body.geometry.getAttribute(name).array,before,'normal smoothing never edits '+name);
  assert.ok(body.geometry.getAttribute('normal').array.every(Number.isFinite));
  for(const material of Array.isArray(body.material)?body.material:[body.material]){
    assert.equal(material.metalness,0);assert.equal(material.emissiveIntensity,0);assert.ok(material.map);
  }
  const mixer=new THREE.AnimationMixer(model),hipsRest=hips.position.clone(),root=new THREE.Vector3();
  let samples=0;
  for(const original of gltf.animations){
    const originalTracks=original.tracks.map(t=>t.values.slice());
    const clip=maleClipInPlace(original,hipsRest);
    mixer.stopAllAction();mixer.clipAction(clip).play();let initialRoot;
    for(const fraction of [.05,.25,.5,.75,.95]){
      mixer.setTime(clip.duration*fraction);model.updateMatrixWorld(true);body.skeleton.update();
      hips.getWorldPosition(root);initialRoot??=root.clone();
      assert.ok(Math.abs(root.x-initialRoot.x)<1e-5&&Math.abs(root.z-initialRoot.z)<1e-5,'horizontal root stays in place');
      for(let i=0;i<body.geometry.attributes.position.count;i+=13){
        const p=body.getVertexPosition(i,new THREE.Vector3()).applyMatrix4(body.matrixWorld);
        assert.ok(p.toArray().every(Number.isFinite));assert.ok(p.length()<3,'skin deformation stays within a plausible extent');samples++;
      }
    }
    original.tracks.forEach((t,i)=>assert.deepEqual(t.values,originalTracks[i],'source animation is not edited'));
  }
  mixer.stopAllAction();model.updateMatrixWorld(true);
  const after=new THREE.Box3().setFromObject(model);assert.ok(after.min.distanceTo(rest.min)<.001&&after.max.distanceTo(rest.max)<.001,'reference pose restores');
  const sourceAudit=JSON.parse(fs.readFileSync('art/characters/male-intake-review/audit.json'));
  for(const source of Object.values(sourceAudit.sources)){
    for(const prefix of ['C:/Users/ISH/Downloads/','art/characters/male-source/'])
      assert.equal(crypto.createHash('sha256').update(fs.readFileSync(prefix+source.file)).digest('hex'),source.sha256,'original and working source copy stay unchanged');
  }
  const report={triangles:30805,joints:23,clips:2,sampledFrames:10,sampledSkinnedVertices:samples,sourceHashesUnchanged:true,
    limitations:['No idle clip','No finger joints','No facial morphs','One combined material/mesh','Preview only; not player integration']};
  fs.writeFileSync('art/characters/male-intake-review/runtime-audit.json',JSON.stringify(report,null,2));console.log(JSON.stringify(report));
})().catch(error=>{console.error(error);process.exitCode=1;});
