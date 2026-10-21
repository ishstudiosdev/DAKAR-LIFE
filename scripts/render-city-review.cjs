// Offline geometry/material review, not a substitute for an interactive WebGL check.
const fs=require('node:fs/promises');
const THREE=require('three');
const sharp=require('sharp');
const load=require('./load-ts.cjs');
global.document={createElement:()=>({width:1024,height:160,getContext:()=>({fillRect(){},strokeRect(){},fillText(){},beginPath(){},moveTo(){},lineTo(){},fill(){}})})};
global.self=global;
global.ProgressEvent=class {constructor(type,props){Object.assign(this,props);}};
global.createImageBitmap=async blob=>{const {data,info}=await sharp(Buffer.from(await blob.arrayBuffer())).ensureAlpha().raw().toBuffer({resolveWithObject:true});return {data,width:info.width,height:info.height,close(){}};};
(async()=>{
 const {GLTFLoader}=await import('three/addons/loaders/GLTFLoader.js');
 GLTFLoader.prototype.loadAsync=async url=>{const b=await fs.readFile('public'+url);return new GLTFLoader().parseAsync(b.buffer.slice(b.byteOffset,b.byteOffset+b.length),'');};
 const world=load('lib/isometric-world.ts'),art=load('lib/world-3d-dakar.ts');
 const scene=new THREE.Scene();
 for(const d of world.DISTRICTS){art.cityBox(scene,d.bounds.w,.1,d.bounds.d,d.bounds.x+d.bounds.w/2-world.CITY_W/2,-.1,d.bounds.y+d.bounds.d/2-world.CITY_H/2,d.ground[0]);for(const r of d.roads)art.cityBox(scene,r.w,.04,r.d,r.x+r.w/2-world.CITY_W/2,0,r.y+r.d/2-world.CITY_H/2,d.road);for(const p of d.places)art.addDakarBuilding(scene,p);}
 await art.addDakarHomes(scene).ready;
 await art.addDakarCommercial(scene).ready;
 art.addDakarSuburbDetails(scene);
 const surfaces=load('lib/world-3d-foliage-layout.ts').world3DZoneTiles(world.buildCity('centre-ville')),patches=new Map();
 for(const tile of surfaces){if(!patches.has(tile.color))patches.set(tile.color,[]);const list=patches.get(tile.color);const x=tile.x-world.CITY_W/2,z=tile.y-world.CITY_H/2;list.push(x,-.014,z,x+1,-.014,z+1,x+1,-.014,z,x,-.014,z,x,-.014,z+1,x+1,-.014,z+1);}
 for(const [color,vertices]of patches){const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(vertices,3));geometry.computeVertexNormals();scene.add(new THREE.Mesh(geometry,new THREE.MeshStandardMaterial({color})));}

 scene.updateMatrixWorld(true);
 async function render(name,focus,span){
 const W=1600,H=1100,camera=new THREE.OrthographicCamera(-span,span,-span*H/W,span*H/W,.1,1000);
 camera.top=span*H/W;camera.bottom=-span*H/W;camera.position.copy(focus).add(new THREE.Vector3(70,85,100));camera.lookAt(focus);camera.updateProjectionMatrix();camera.updateMatrixWorld();
 const pixels=Buffer.alloc(W*H*3),depth=new Float32Array(W*H).fill(Infinity);for(let i=0;i<W*H;i++){pixels[i*3]=185;pixels[i*3+1]=214;pixels[i*3+2]=213;} const faces=[],sun=new THREE.Vector3(-.4,.8,.3).normalize();
 scene.traverse(mesh=>{if(!mesh.isMesh)return;const g=mesh.geometry,pos=g.attributes.position,uv=g.attributes.uv,idx=g.index;const count=idx?idx.count:pos.count;for(let n=0;n<count;n+=3){const ids=[0,1,2].map(k=>idx?idx.getX(n+k):n+k),v=ids.map(i=>new THREE.Vector3().fromBufferAttribute(pos,i).applyMatrix4(mesh.matrixWorld));const normal=v[1].clone().sub(v[0]).cross(v[2].clone().sub(v[0])).normalize();const projected=v.map(p=>p.clone().project(camera));if(projected.every(p=>Math.abs(p.x)>1.2)||projected.every(p=>Math.abs(p.y)>1.2))continue;const m=Array.isArray(mesh.material)?mesh.material[0]:mesh.material;let color=m.color?.clone()??new THREE.Color(0xdac7a5);const im=m.map?.image;if(im?.data&&uv){let u=ids.reduce((s,i)=>s+uv.getX(i),0)/3,vv=ids.reduce((s,i)=>s+uv.getY(i),0)/3;u=((u%1)+1)%1;vv=((vv%1)+1)%1;const at=(Math.min(im.height-1,Math.floor(vv*im.height))*im.width+Math.min(im.width-1,Math.floor(u*im.width)))*4;color.setRGB(im.data[at]/255,im.data[at+1]/255,im.data[at+2]/255,THREE.SRGBColorSpace);}
 color.multiplyScalar(.5+.5*Math.max(0,normal.dot(sun)));const hex=color.getHex(),rgb=[hex>>16,(hex>>8)&255,hex&255];
 const pp=projected.map(p=>({x:(p.x+1)*W/2,y:(1-p.y)*H/2,z:p.z}));
 const [a,b,c]=pp,den=(b.y-c.y)*(a.x-c.x)+(c.x-b.x)*(a.y-c.y);if(Math.abs(den)<.001)continue;
 const minX=Math.max(0,Math.floor(Math.min(a.x,b.x,c.x))),maxX=Math.min(W-1,Math.ceil(Math.max(a.x,b.x,c.x))),minY=Math.max(0,Math.floor(Math.min(a.y,b.y,c.y))),maxY=Math.min(H-1,Math.ceil(Math.max(a.y,b.y,c.y)));
 for(let y=minY;y<=maxY;y++)for(let x=minX;x<=maxX;x++){const u=((b.y-c.y)*(x-c.x)+(c.x-b.x)*(y-c.y))/den,v=((c.y-a.y)*(x-c.x)+(a.x-c.x)*(y-c.y))/den,t=1-u-v;if(u<0||v<0||t<0)continue;const z=u*a.z+v*b.z+t*c.z,at=y*W+x;if(z>=depth[at])continue;depth[at]=z;pixels[at*3]=rgb[0];pixels[at*3+1]=rgb[1];pixels[at*3+2]=rgb[2];}
 }});
 await sharp(pixels,{raw:{width:W,height:H,channels:3}}).png().toFile(`output/${name}.png`);
 }
 await fs.mkdir('output',{recursive:true});
 await render('city-reconstruction-overview',new THREE.Vector3(0,0,0),170);
 const p=world.DISTRICTS[0].places[0];await render('city-reconstruction-street',new THREE.Vector3(p.x+p.w/2-world.CITY_W/2,0,p.y+p.d/2-world.CITY_H/2),19);
 const suburb=world.SUBURBS[0];await render('city-suburbs',new THREE.Vector3(suburb.bounds.x+36-world.CITY_W/2,0,suburb.bounds.y+26-world.CITY_H/2),45);
 const furnitureBytes=await fs.readFile('public/models/interiors/furniture.glb');
 const furnitureAsset=await new GLTFLoader().parseAsync(furnitureBytes.buffer.slice(furnitureBytes.byteOffset,furnitureBytes.byteOffset+furnitureBytes.length),'');
 GLTFLoader.prototype.loadAsync=async()=>furnitureAsset;
 for(const id of ['cafe','recording-studio','cinema']){
  scene.clear();const room=load('lib/business-interiors.ts').businessInterior(id);
  art.cityBox(scene,room.width,.1,room.depth,0,-.1,0,room.floor);
  art.cityBox(scene,room.width,2.7,.15,0,1.35,-room.depth/2,room.wall);
  art.cityBox(scene,.15,2.7,room.depth,-room.width/2,1.35,0,room.wall);
  const furnished=load('lib/world-3d-interior-art.ts').addDakarInterior(scene,room);await furnished.ready;
  scene.updateMatrixWorld(true);await render('interior-'+id,new THREE.Vector3(0,0,0),11);
 }
 console.log('Offline geometry review rendered to output/city-reconstruction-*.png');
})();
