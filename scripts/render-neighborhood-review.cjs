// Offline geometry diagnostics, NOT a WebGL screenshot or interactive playtest.
const fs = require('node:fs/promises');
const THREE = require('three');
const sharp = require('sharp');
const load = require('./load-ts.cjs');

async function main() {
  const { NEIGHBORHOOD_LAYOUT: map } = load('lib/neighborhood-layout.ts');
  const { createNeighborhoodBlockout, disposeNeighborhoodObject } = load('lib/neighborhood-blockout.ts');
  const { batchStaticCityBoxes } = load('lib/world-3d-batching.ts');
  const color = value => '#' + value.toString(16).padStart(6, '0');
  const escape = text => text.replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' })[c]);
  const rect = (r, fill, extra = '') => `<rect x="${r.x}" y="${r.z}" width="${r.w}" height="${r.d}" fill="${fill}" ${extra}/>`;
  const label = (x, z, text, size = 2.3) => `<text x="${x}" y="${z}" font-size="${size}" fill="#19352c">${escape(text)}</text>`;
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="1440" height="1260" viewBox="-4 -10 200 175"><rect x="-4" y="-10" width="200" height="175" fill="#c8d5c9"/><g font-family="sans-serif">${label(0,-4,'Quartier des Alizés — eight-block layout',4)}${rect({x:0,z:0,w:12,d:160},'#4d8f9b')}${rect({x:12,z:0,w:180,d:160},'#c3b191')}${map.paths.map(p=>rect(p,p.id==='football-square'?'#819c76':'#e0caaa')).join('')}${map.roads.map(r=>rect(r,'#626760')).join('')}${map.paths.filter(p=>p.kind==='crossing').map(p=>rect(p,'#e8e0cb')).join('')}${map.props.map(p=>rect(p,color(p.color))).join('')}${map.buildings.map(b=>rect(b,color(b.color),'stroke="#405b4e" stroke-width=".25"')+label(b.x+.7,b.z+b.d/2,b.label,1.8)+`<line x1="${b.x+b.w/2}" y1="${b.z+b.d/2}" x2="${b.entrance.x}" y2="${b.entrance.z}" stroke="#506754" stroke-width=".2"/><circle cx="${b.entrance.x}" cy="${b.entrance.z}" r="${b.enterable?.8:.5}" fill="${b.enterable?'#a45221':'#405b4e'}"/>`).join('')}${map.blocks.map(b=>label(b.x,b.z+2.6,b.label,2.3)).join('')}<circle cx="${map.spawn.x}" cy="${map.spawn.z}" r="1" fill="white" stroke="#20362f" stroke-width=".3"/>${label(22,75,'Avenue des Alizés',2.8)}${label(22,163,'N ↑ · Brown doorway: enterable · White dot: spawn · 1 unit = 1 metre',2)}<path d="M160 162h20" stroke="#20362f" stroke-width=".5"/>${label(162,160,'20 m',2)}</g></svg>`;
  await fs.mkdir('output', {recursive:true});
  await fs.writeFile('output/neighborhood-layout.svg', svg);
  await sharp(Buffer.from(svg)).png().toFile('output/neighborhood-layout.png');

  const scene = new THREE.Scene(); scene.add(createNeighborhoodBlockout(map));
  const { FBXLoader } = await import('three/addons/loaders/FBXLoader.js');
  const manager = new THREE.LoadingManager();
  manager.addHandler(/png$/i, {setPath(){return this;},load(){return new THREE.Texture();}});
  const bytes = await fs.readFile('public/avatars/Ch03_nonPBR.fbx');
  const avatar = new FBXLoader(manager).parse(bytes.buffer.slice(bytes.byteOffset,bytes.byteOffset+bytes.length),'');
  avatar.updateMatrixWorld(true);
  const bounds = new THREE.Box3().setFromObject(avatar), height = bounds.max.y - bounds.min.y;
  const scale = 1.8 / height; avatar.scale.setScalar(scale);
  avatar.position.set(map.spawn.x-(bounds.min.x+bounds.max.x)*scale/2,-bounds.min.y*scale,map.spawn.z-(bounds.min.z+bounds.max.z)*scale/2);
  scene.add(avatar); scene.updateMatrixWorld(true);

  async function render(name, focus, span, offset) {
    const W=1280,H=900,camera=new THREE.OrthographicCamera(-span,span,span*H/W,-span*H/W,.1,1600);
    camera.position.copy(focus).add(offset); camera.lookAt(focus); camera.updateProjectionMatrix(); camera.updateMatrixWorld();
    const pixels=Buffer.alloc(W*H*3),depth=new Float32Array(W*H).fill(Infinity);
    for(let i=0;i<W*H;i++){pixels[i*3]=200;pixels[i*3+1]=217;pixels[i*3+2]=215;}
    const sun=new THREE.Vector3(-.4,.8,.3).normalize();
    scene.traverse(mesh=>{
      if(!mesh.isMesh)return;
      const g=mesh.geometry,pos=g.attributes.position,idx=g.index,count=idx?idx.count:pos.count;
      for(let n=0;n<count;n+=3){
        const ids=[0,1,2].map(k=>idx?idx.getX(n+k):n+k),v=ids.map(i=>{const p=new THREE.Vector3().fromBufferAttribute(pos,i);if(mesh.isSkinnedMesh)mesh.applyBoneTransform(i,p);return p.applyMatrix4(mesh.matrixWorld);});
        const normal=v[1].clone().sub(v[0]).cross(v[2].clone().sub(v[0])).normalize();
        const pp=v.map(p=>{const q=p.project(camera);return{x:(q.x+1)*W/2,y:(1-q.y)*H/2,z:q.z};});
        const [a,b,c]=pp,den=(b.y-c.y)*(a.x-c.x)+(c.x-b.x)*(a.y-c.y);if(Math.abs(den)<.001)continue;
        const minX=Math.max(0,Math.floor(Math.min(a.x,b.x,c.x))),maxX=Math.min(W-1,Math.ceil(Math.max(a.x,b.x,c.x))),minY=Math.max(0,Math.floor(Math.min(a.y,b.y,c.y))),maxY=Math.min(H-1,Math.ceil(Math.max(a.y,b.y,c.y)));
        const mat=Array.isArray(mesh.material)?mesh.material[0]:mesh.material;
        const hex=(mat.color?.clone()??new THREE.Color('#c3b191')).multiplyScalar(.55+.45*Math.max(0,normal.dot(sun))).getHex(),rgb=[hex>>16,(hex>>8)&255,hex&255];
        for(let y=minY;y<=maxY;y++)for(let x=minX;x<=maxX;x++){
          const u=((b.y-c.y)*(x-c.x)+(c.x-b.x)*(y-c.y))/den,v=((c.y-a.y)*(x-c.x)+(a.x-c.x)*(y-c.y))/den,t=1-u-v;if(u<0||v<0||t<0)continue;
          const z=u*a.z+v*b.z+t*c.z,at=y*W+x;if(z>=depth[at])continue;depth[at]=z;
          pixels[at*3]=rgb[0];pixels[at*3+1]=rgb[1];pixels[at*3+2]=rgb[2];
        }
      }
    });
    await sharp(pixels,{raw:{width:W,height:H,channels:3}}).png().toFile(`output/${name}.png`);
  }
  await render('neighborhood-blockout-overview',new THREE.Vector3(100,0,80),122,new THREE.Vector3(65,130,145));
  await render('neighborhood-character-scale',new THREE.Vector3(122,1.5,87),10,new THREE.Vector3(8,9,-18));
  const batching=batchStaticCityBoxes(scene);
  const metrics={kind:'offline geometry diagnostic, not browser evidence',avatarHeightMetres:1.8,blocks:map.blocks.length,buildings:map.buildings.length,enterable:map.buildings.filter(b=>b.enterable).length,staticBoxes:batching.boxes,staticBoxBatches:batching.batches};
  await fs.writeFile('output/neighborhood-geometry.json',JSON.stringify(metrics,null,2));
  disposeNeighborhoodObject(scene); console.log(JSON.stringify(metrics));
}
main().catch(error=>{console.error(error);process.exitCode=1;});
