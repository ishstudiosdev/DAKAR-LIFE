const fs=require('fs'),T=require('three');
(async()=>{
 const {GLTFLoader}=await import('three/addons/loaders/GLTFLoader.js');const l=new GLTFLoader();l.register(()=>({name:'no-images',loadTexture:async()=>new T.Texture()}));
 const out=[];
 for(const sex of ['male','female'])for(const pose of ['idle','walk']){
 const b=fs.readFileSync(`public/avatars/casamance/${sex}.glb`),s=(await l.parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'')).scene;
 const mix=new T.AnimationMixer(s),c=T.AnimationClip.parse(JSON.parse(fs.readFileSync(`public/avatars/casamance/${sex}-${pose}.json`)));mix.clipAction(c).play();mix.setTime(pose==='idle'?0:.3);s.updateMatrixWorld(true);
 const meshes=[];s.traverse(m=>{if(!m.isSkinnedMesh||m.name==='HairCrop')return;m.skeleton.update();const g=m.geometry,vertices=[];for(let i=0;i<g.attributes.position.count;i++){const p=m.getVertexPosition(i,new T.Vector3()).applyMatrix4(m.matrixWorld);vertices.push([p.x,-p.z,p.y]);}const indices=g.index?Array.from(g.index.array):Array.from({length:vertices.length},(_,i)=>i);meshes.push({vertices,faces:Array.from({length:indices.length/3},(_,i)=>indices.slice(i*3,i*3+3))});});out.push({sex,pose,meshes});}
 fs.writeFileSync(`art/characters/casamance-intake/posture-${process.argv[2]||'after'}.json`,JSON.stringify(out));
})().catch(e=>{console.error(e);process.exitCode=1});
