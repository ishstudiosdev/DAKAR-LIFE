const assert=require('node:assert/strict'),fs=require('fs'),path=require('path'),Module=require('module'),ts=require('typescript'),T=require('three');
const filename=path.resolve('lib/vertex-outfit-rig.ts'),mod=new Module(filename,module);mod.filename=filename;mod.paths=module.paths;
mod._compile(ts.transpileModule(fs.readFileSync(filename,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}}).outputText,filename);
(async()=>{
 const {GLTFLoader}=await import('three/addons/loaders/GLTFLoader.js');const loader=new GLTFLoader();loader.register(()=>({name:'no-images',loadTexture:async()=>new T.Texture()}));
 async function load(f){const b=fs.readFileSync(`.local-data/vertex-pack/${f}`);return (await loader.parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'')).scene;}
 const model=await load('outfit-navy-morph-host.glb'),clothing=await load('outfit-navy-neckline-morph-study.glb');let body,garment,oldCount=0;
 model.traverse(o=>{if(o.isMesh){if(o.name.startsWith('NavyOutfitStudy')){o.visible=false;oldCount++}if(o.morphTargetDictionary?.['Large Hips']!==undefined)body=o}});
 clothing.traverse(o=>{if(o.isSkinnedMesh&&o.morphTargetDictionary?.['Large Hips']!==undefined)garment=o});
 assert.ok(body&&garment&&oldCount,'expected review meshes missing');
 mod.exports.attachOutfitToCharacter(model,garment);assert.equal(mod.exports.syncOutfitMorphs(body,garment),13);
 const index=garment.morphTargetDictionary['Large Hips'];let vertex=-1;
 const attr=garment.geometry.morphAttributes.position[index];for(let i=0;i<attr.count;i++){if(Math.abs(attr.getX(i))+Math.abs(attr.getY(i))+Math.abs(attr.getZ(i))>1e-5){vertex=i;break;}}assert.ok(vertex>=0,'shape must move at least one garment vertex');
 model.updateMatrixWorld(true);garment.skeleton.update();const before=garment.getVertexPosition(vertex,new T.Vector3());
 body.morphTargetInfluences[body.morphTargetDictionary['Large Hips']]=.5;mod.exports.syncOutfitMorphs(body,garment);
 const after=garment.getVertexPosition(vertex,new T.Vector3());assert.ok(before.distanceTo(after)>1e-6,'garment did not respond to body shape');
 for(const name of ['idle','walk','run','sit']){const clip=T.AnimationClip.parse(JSON.parse(fs.readFileSync(`.local-data/vertex-pack/${name}.json`)));const mixer=new T.AnimationMixer(model);mixer.clipAction(clip).play();mixer.setTime(clip.duration*.5);model.updateMatrixWorld(true);garment.skeleton.update();const p=garment.getVertexPosition(vertex,new T.Vector3()).applyMatrix4(garment.matrixWorld);assert.ok(p.toArray().every(Number.isFinite),`${name}: invalid vertex`);mixer.stopAllAction();}
 console.log('Navy review: rig attached, shape synchronized, and sampled animation vertices finite');
})().catch(error=>{console.error(error);process.exitCode=1});
