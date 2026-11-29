const assert=require('node:assert/strict'),fs=require('fs'),path=require('path'),Module=require('module'),ts=require('typescript'),T=require('three');
const filename=path.resolve('lib/vertex-outfit-rig.ts');
const mod=new Module(filename,module);mod.filename=filename;mod.paths=module.paths;
mod._compile(ts.transpileModule(fs.readFileSync(filename,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}}).outputText,filename);
(async()=>{
 const {GLTFLoader}=await import('three/addons/loaders/GLTFLoader.js');
 const loader=new GLTFLoader();loader.register(()=>({name:'no-images',loadTexture:async()=>new T.Texture()}));
 async function load(name){const b=fs.readFileSync(`.local-data/vertex-pack/${name}`);return (await loader.parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'')).scene;}
 const root=await load('female-rigged.glb');let body;
 root.traverse(o=>{if(o.isMesh&&o.morphTargetDictionary&&o.morphTargetDictionary['Large Hips']!==undefined)body=o});
 assert.ok(body,'character morph mesh missing');
 for(const id of ['wax','sunflower','beige','jumpsuit','burgundy','leopard','navy','jilbab','shopkeeper-a','shopkeeper-b']){
  const asset=await load(`outfit-${id}-morph-study.glb`);let garment;
  asset.traverse(o=>{if(o.isMesh&&o.morphTargetDictionary&&o.morphTargetDictionary['Large Hips']!==undefined)garment=o});
  assert.ok(garment,`${id}: garment morphs missing`);
  for(const value of [0,.35,1,0]){
   body.morphTargetInfluences[body.morphTargetDictionary['Large Hips']]=value;
   assert.equal(mod.exports.syncOutfitMorphs(body,garment),13);
   assert.equal(garment.morphTargetInfluences[garment.morphTargetDictionary['Large Hips']],value);
  }
  console.log(`${id}: shared body controls synchronized`);
 }
})().catch(error=>{console.error(error);process.exitCode=1});
