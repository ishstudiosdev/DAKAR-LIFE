const fs=require('fs'),T=require('three');
(async()=>{
 const {GLTFLoader}=await import('three/addons/loaders/GLTFLoader.js');const loader=new GLTFLoader();loader.register(()=>({name:'no-images',loadTexture:async()=>new T.Texture()}));
 const asset=process.env.REVIEW_ASSET||'npc-independent-wrap-study.glb',clipName=process.env.REVIEW_CLIP||'walk',output=process.env.REVIEW_POSES||'independent-wrap-walk-poses.json';
 const b=fs.readFileSync('.local-data/vertex-pack/'+asset),root=(await loader.parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'')).scene;
 if(process.env.REVIEW_NAVY_SHAPES){
  const ts=require('typescript'),Module=require('module'),path=require('path');const filename=path.resolve('lib/vertex-outfit-rig.ts'),helper=new Module(filename,module);helper.filename=filename;helper.paths=module.paths;helper._compile(ts.transpileModule(fs.readFileSync(filename,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}}).outputText,filename);
  const bytes=fs.readFileSync('.local-data/vertex-pack/'+(process.env.REVIEW_NAVY_ASSET||'outfit-navy-neckline-morph-study.glb')),clothing=(await loader.parseAsync(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.byteLength),'')).scene;let body,garment;
  root.traverse(o=>{if(o.isMesh){if(o.name.startsWith('NavyOutfitStudy'))o.visible=false;if(o.morphTargetDictionary?.['Large Hips']!==undefined)body=o;for(const name of ['Large Hips','Large Torso','Large Legs']){const index=o.morphTargetDictionary?.[name];if(index!==undefined)o.morphTargetInfluences[index]=.35;}}});
  clothing.traverse(o=>{if(o.isSkinnedMesh&&o.morphTargetDictionary?.['Large Hips']!==undefined)garment=o});if(!body||!garment)throw Error('Shape review meshes missing');helper.exports.attachOutfitToCharacter(root,garment);helper.exports.syncOutfitMorphs(body,garment);
 }
 const clip=T.AnimationClip.parse(JSON.parse(fs.readFileSync('.local-data/vertex-pack/'+clipName+'.json'))),mixer=new T.AnimationMixer(root);mixer.clipAction(clip).play();let frames=[];
 for(const fraction of [0,.25,.5,.75]){
  mixer.setTime(clip.duration*fraction);root.updateMatrixWorld(true);let meshes=[];
  root.traverse(m=>{if(!m.visible||!m.isSkinnedMesh||/StarterAfro|MeshyCornrows|MariemeBun|MeshyShortAfroStudy|ShortAfroUnderlay/.test(m.name)||(!process.env.REVIEW_AFRO&&/NpcFullAfro/.test(m.name))||((process.env.REVIEW_AFRO||process.env.REVIEW_STRAIGHT_SWAY)&&/^Fatou_(Headwrap|Wrap)/.test(m.name))||(!process.env.REVIEW_HIJAB&&/FatouHijab/.test(m.name))||(process.env.REVIEW_HIJAB&&/^Fatou_(Headwrap|Wrap)/.test(m.name))||['Fatou covered legs','Study covered body','Outfit covered body'].includes(m.material?.name))return;m.skeleton.update();let vertices=[];for(let i=0;i<m.geometry.attributes.position.count;i++){let p=m.getVertexPosition(i,new T.Vector3());if(process.env.REVIEW_STRAIGHT_SWAY&&m.name==='MeshyStraightHairStudy'){const a=m.geometry.attributes.position,x=a.getX(i),y=a.getY(i);let t=Math.max(0,Math.min(1,(y-1.25)/.22));let loose=1-t*t*(3-2*t),weight=loose*loose,time=clip.duration*fraction;p.x+=Math.sin(time*3.6+x*4)*.009*weight;p.z+=Math.sin(time*3.6+1.1+x*4)*.006*weight;}p.applyMatrix4(m.matrixWorld);vertices.push([p.x,-p.z,p.y])}let ids=m.geometry.index?Array.from(m.geometry.index.array):Array.from({length:vertices.length},(_,i)=>i);meshes.push({name:m.name,material:m.material?.name,vertices,faces:Array.from({length:ids.length/3},(_,i)=>ids.slice(i*3,i*3+3))})});
  frames.push({fraction,meshes});
 }
 fs.writeFileSync('.local-data/vertex-pack/'+output,JSON.stringify(frames));
 console.log('Saved four walk poses for visual review');
})().catch(e=>{console.error(e);process.exitCode=1});
