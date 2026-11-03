const assert=require('node:assert/strict'),fs=require('fs'),T=require('three');
(async()=>{
 const [original,candidate]=process.argv.slice(2);if(!original||!candidate)throw Error('Supply original and candidate GLBs');
 const {GLTFLoader}=await import('three/addons/loaders/GLTFLoader.js');const loader=new GLTFLoader();loader.register(()=>({name:'no-images',loadTexture:async()=>new T.Texture()}));
 async function load(f){const b=fs.readFileSync(f);return (await loader.parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.byteLength),'')).scene;}
 const roots=[await load(original),await load(candidate)], meshes=roots.map(root=>{const m=new Map();root.traverse(o=>{if(o.isSkinnedMesh&&!['Outfit covered body','Study covered body'].includes(o.material?.name)){assert(!m.has(o.name),`duplicate ${o.name}`);m.set(o.name,o)}});return m});
 assert.deepEqual([...meshes[0].keys()].sort(),[...meshes[1].keys()].sort());
 roots.forEach(root=>root.updateMatrixWorld(true));
 const restPoint=(mesh,attr,i)=>new T.Vector3(attr.getX(i),attr.getY(i),attr.getZ(i)).applyMatrix4(mesh.matrixWorld);
 const cell=p=>p.toArray().map(n=>Math.floor(n*1000));
 const correspondences=new Map();
 for(const [key,a] of meshes[0]){const b=meshes[1].get(key),lookup=new Map(),position=b.geometry.attributes.position;
  for(let i=0;i<position.count;i++){const k=cell(restPoint(b,position,i)).join(','),ids=lookup.get(k)||[];ids.push(i);lookup.set(k,ids);}
  const source=a.geometry.attributes.position,pairs=[];for(let i=0;i<source.count;i+=Math.max(1,Math.floor(source.count/500))){const p=restPoint(a,source,i),c=cell(p),ids=[];for(let x=-1;x<=1;x++)for(let y=-1;y<=1;y++)for(let z=-1;z<=1;z++)for(const j of lookup.get([c[0]+x,c[1]+y,c[2]+z].join(','))||[])if(p.distanceTo(restPoint(b,position,j))<.0002)ids.push(j);assert.ok(ids.length,`${key}: unmatched rest position`);pairs.push([i,ids]);}correspondences.set(key,pairs);
 }
 let max=0;
 for(const name of ['idle','walk','run','sit']){
  const clip=T.AnimationClip.parse(JSON.parse(fs.readFileSync(`.local-data/vertex-pack/${name}.json`))),mixers=roots.map(root=>new T.AnimationMixer(root));mixers.forEach(m=>m.clipAction(clip).play());
  for(const fraction of [0,.25,.5,.75]){
   mixers.forEach(m=>m.setTime(clip.duration*fraction));roots.forEach(root=>root.updateMatrixWorld(true));
   for(const [key,a] of meshes[0]){const b=meshes[1].get(key);a.skeleton.update();b.skeleton.update();
    for(const [i,ids] of correspondences.get(key)){const p=a.getVertexPosition(i,new T.Vector3()).applyMatrix4(a.matrixWorld);let best=Infinity;for(const j of ids){const q=b.getVertexPosition(j,new T.Vector3()).applyMatrix4(b.matrixWorld);best=Math.min(best,p.distanceTo(q));}max=Math.max(max,best);}
   }
  }
  mixers.forEach(m=>m.stopAllAction());
 }
 console.log('Maximum sampled skinned position difference:',max);assert.ok(max<.0001,'export changed animation geometry');
})().catch(error=>{console.error(error);process.exitCode=1});
