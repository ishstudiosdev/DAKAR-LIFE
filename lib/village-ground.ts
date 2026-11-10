import * as THREE from 'three';
import type {EditorRoad} from './dakar-editor-data';

/** Seamless fine grit over broad, quiet patches of compacted sand. */
export function villageSandTexture(){
 const size=256,data=new Uint8Array(size*size*4);
 const hash=(x:number,z:number)=>{let h=(Math.imul(x+13,73856093)^Math.imul(z+71,19349663))>>>0;h=Math.imul(h^(h>>>16),0x7feb352d);h=Math.imul(h^(h>>>15),0x846ca68b);return (h^(h>>>16))>>>0;};
 const noise=(x:number,z:number,cells:number)=>{
  const u=x/size*cells,v=z/size*cells,ix=Math.floor(u),iz=Math.floor(v),fx=u-ix,fz=v-iz,sx=fx*fx*(3-2*fx),sz=fz*fz*(3-2*fz);
  const sample=(a:number,b:number)=>(hash(a%cells,b%cells)&65535)/65535-.5;
  return (sample(ix,iz)*(1-sx)+sample(ix+1,iz)*sx)*(1-sz)+(sample(ix,iz+1)*(1-sx)+sample(ix+1,iz+1)*sx)*sz;
 };
 for(let z=0;z<size;z++)for(let x=0;x<size;x++){
  const h=hash(x,z);
  const grit=((h&255)/255-.5)*38+(h%31===0?-24:0);
  const patch=noise(x,z,5)*18+noise(x,z,13)*9;
  const i=(z*size+x)*4;data.set([185+grit+patch,162+grit+patch,124+grit*.85+patch,255],i);
 }
 const map=new THREE.DataTexture(data,size,size);map.colorSpace=THREE.SRGBColorSpace;
 map.wrapS=map.wrapT=THREE.RepeatWrapping;map.magFilter=THREE.LinearFilter;
 map.minFilter=THREE.LinearMipmapLinearFilter;map.generateMipmaps=true;map.anisotropy=4;map.needsUpdate=true;
 return map;
}

/** One editable mesh per lane, with a broad transparent shoulder and round joins. */
export function villageDirtRoad(road:EditorRoad,map:THREE.Texture){
 const positions:number[]=[],colors:number[]=[],uv:number[]=[];
 const bands=[-1,-.82,-.58,-.32,0,.32,.58,.82,1],opacity=[0,.12,.48,.86,1,.86,.48,.12,0];
 const radius=road.width/2+1.4;
 type P=[number,number,number];
 const vertex=(p:P)=>{positions.push(p[0],.065,p[1]);colors.push(1,1,1,p[2]);uv.push(p[0]/4,-p[1]/4);};
 const triangle=(a:P,b:P,c:P)=>{vertex(a);vertex(b);vertex(c);};
 for(let n=1;n<road.points.length;n++){
  const a=road.points[n-1],b=road.points[n],dx=b.x-a.x,dz=b.z-a.z,len=Math.hypot(dx,dz);if(len<.01)continue;
  const steps=Math.ceil(len/1.5),nx=-dz/len,nz=dx/len;
  const point=(t:number,k:number):P=>{const x=a.x+dx*t,z=a.z+dz*t;
   const width=radius*(1+.045*Math.sin(x*.8+z*.51)+.025*Math.sin(z*1.7-x));
   return [x+nx*width*bands[k],z+nz*width*bands[k],opacity[k]];};
  for(let i=0;i<steps;i++)for(let k=0;k<bands.length-1;k++){
   const al=point(i/steps,k),ar=point(i/steps,k+1),bl=point((i+1)/steps,k),br=point((i+1)/steps,k+1);
   triangle(al,ar,bl);triangle(ar,br,bl);
  }
 }
 for(const p of road.points)for(let ring=4;ring<bands.length-1;ring++)for(let i=0;i<32;i++){
  const point=(k:number,angle:number):P=>[p.x+Math.cos(angle)*radius*bands[k],p.z+Math.sin(angle)*radius*bands[k],opacity[k]];
  const a=i*Math.PI/16,b=(i+1)*Math.PI/16;
  triangle(point(ring,a),point(ring,b),point(ring+1,a));triangle(point(ring,b),point(ring+1,b),point(ring+1,a));
 }
 const geometry=new THREE.BufferGeometry();geometry.setAttribute('position',new THREE.Float32BufferAttribute(positions,3));
 geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,4));geometry.setAttribute('uv',new THREE.Float32BufferAttribute(uv,2));geometry.computeVertexNormals();
 const material=new THREE.MeshStandardMaterial({map,color:'#cfb58d',vertexColors:true,transparent:true,depthWrite:false,roughness:1,side:THREE.DoubleSide});
 const mesh=new THREE.Mesh(geometry,material);mesh.receiveShadow=true;mesh.userData.dakarTextured=true;mesh.userData.preventStaticBake=true;
 return mesh;
}
