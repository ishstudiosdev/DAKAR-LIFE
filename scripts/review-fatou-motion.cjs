const fs=require('fs'),T=require('three');
(async()=>{
 const {GLTFLoader}=await import('three/addons/loaders/GLTFLoader.js');const l=new GLTFLoader();l.register(()=>({name:'no-images',loadTexture:async()=>new T.Texture()}));
 const out=[];
 for(const sex of ['female'])for(const pose of ['idle','fatouWalk'])for(const fraction of [0,.25,.5,.75]){
 const b=fs.readFileSync('.local-data/vertex-pack/fatou-review.glb'),s=(await l.parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'')).scene;
 const mix=new T.AnimationMixer(s),c=T.AnimationClip.parse(JSON.parse(fs.readFileSync(`.local-data/vertex-pack/${pose}.json`)));mix.clipAction(c).play();mix.setTime(c.duration*fraction);s.updateMatrixWorld(true);
 s.traverse(m=>{if(m.morphTargetDictionary&&m.morphTargetInfluences)for(const name of ['Big Eyes','Wide Mouth','Large Nose','Tall Head','Large Breasts','Large Butt','Large Hips','Large Torso']){const i=m.morphTargetDictionary[name];if(i!==undefined)m.morphTargetInfluences[i]=.5;}});const meshes=[];s.traverse(m=>{if(!m.isSkinnedMesh||m.material?.name==='Fatou covered legs'||(m.name==='HairCrop'||m.name==='StarterAfro'||m.name==='MeshyCornrows'))return;m.skeleton.update();const g=m.geometry,vertices=[];for(let i=0;i<g.attributes.position.count;i++){const p=m.getVertexPosition(i,new T.Vector3()).applyMatrix4(m.matrixWorld);vertices.push([p.x,-p.z,p.y]);}const indices=g.index?Array.from(g.index.array):Array.from({length:vertices.length},(_,i)=>i);meshes.push({vertices,faces:Array.from({length:indices.length/3},(_,i)=>indices.slice(i*3,i*3+3))});});out.push({sex,pose:pose+' '+fraction,meshes});}
 fs.writeFileSync('.local-data/vertex-pack/poses.json',JSON.stringify(out));
})().catch(e=>{console.error(e);process.exitCode=1});



