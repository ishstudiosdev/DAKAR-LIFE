const fs=require('fs'),T=require('three'),ts=require('typescript'),Module=require('module');
const compiled=ts.transpileModule(fs.readFileSync('lib/vertex-outfit-rig.ts','utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}}).outputText;const helper=new Module(require('path').resolve('lib/vertex-outfit-rig.ts'),module);helper.filename=require('path').resolve('lib/vertex-outfit-rig.ts');helper.paths=module.paths;helper._compile(compiled,helper.filename);const {attachOutfitToCharacter}=helper.exports;
(async()=>{const {GLTFLoader}=await import('three/addons/loaders/GLTFLoader.js');const loader=new GLTFLoader();loader.register(()=>({name:'no-images',loadTexture:async()=>new T.Texture()}));
async function load(f){let b=fs.readFileSync('.local-data/vertex-pack/'+f);return (await loader.parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'')).scene;}
const clips=['idle','walk','run','sit','standUp'].map(name=>({name,clip:T.AnimationClip.parse(JSON.parse(fs.readFileSync(`.local-data/vertex-pack/${name}.json`)))}));
for(const id of ['wax','sunflower','beige','jumpsuit','burgundy','leopard','navy','jilbab','shopkeeper-a','shopkeeper-b']){
 const body=await load('female-rigged.glb'), original=await load(`outfit-${id}-rigged.glb`), copy=await load(`outfit-${id}-rigged.glb`);
 let reference, garment; original.traverse(o=>{if(o.isSkinnedMesh)reference=o});copy.traverse(o=>{if(o.isSkinnedMesh)garment=o});
 original.updateMatrixWorld(true);copy.updateMatrixWorld(true);body.updateMatrixWorld(true);
 attachOutfitToCharacter(body,garment);
 let max=0;
 for(const scale of [.86,1,1.14]){body.scale.setScalar(scale);original.scale.setScalar(scale);
 for(const {name,clip} of clips){
 const mixers=[new T.AnimationMixer(body),new T.AnimationMixer(original)];for(const m of mixers)m.clipAction(clip).play();
 for(const t of [0,clip.duration*.25,clip.duration*.5,clip.duration*.75]){
  for(const m of mixers)m.setTime(t);body.updateMatrixWorld(true);original.updateMatrixWorld(true);garment.skeleton.update();reference.skeleton.update();
  for(let i=0;i<garment.geometry.attributes.position.count;i+=Math.max(1,Math.floor(garment.geometry.attributes.position.count/1000))){const p=garment.getVertexPosition(i,new T.Vector3()).applyMatrix4(garment.matrixWorld);const q=reference.getVertexPosition(i,new T.Vector3()).applyMatrix4(reference.matrixWorld);max=Math.max(max,p.distanceTo(q));}
 }
 for(const m of mixers)m.stopAllAction();
 }
 }
 console.log(id,'max position difference',max);if(max>.0001)process.exitCode=1;
}
})().catch(e=>{console.error(e);process.exitCode=1});


