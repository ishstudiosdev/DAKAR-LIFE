import * as THREE from 'three';
import type {DakarMaterialLibrary} from './dakar-materials';
import {bakeStudyGroup} from './city-study-kit';
export const NEIGHBORHOOD_PROPS=['garden-compound','coastal-tree','fan-palm','flower-planter','shade-pergola','market-kiosk','city-plaza','garden-path'];
/** Original commercial-use prop kit: coastal compounds, tropical planting and civic furniture. */
export function createNeighborhoodProp(id:string,library:DakarMaterialLibrary){
 const root=new THREE.Group();root.name=id;
 const mat=(color:string)=>library.neighborhoodMaterial('paint',color);
 const mesh=(g:THREE.BufferGeometry,x:number,y:number,z:number,color:string)=>{const m=new THREE.Mesh(g,mat(color));m.position.set(x,y,z);m.castShadow=m.receiveShadow=true;root.add(m);return m;};
 const box=(x:number,y:number,z:number,w:number,h:number,d:number,c:string)=>mesh(new THREE.BoxGeometry(w,h,d),x,y,z,c);
 const ball=(x:number,y:number,z:number,sx:number,sy:number,sz:number,c:string)=>{const m=mesh(new THREE.IcosahedronGeometry(1,1),x,y,z,c);m.scale.set(sx,sy,sz);return m;};
 const cylinder=(x:number,y:number,z:number,r:number,h:number,c:string)=>mesh(new THREE.CylinderGeometry(r*.82,r,h,8),x,y,z,c);
 const flowers=(x:number,z:number)=>{box(x,.3,z,2.4,.6,1.1,'#d08259');box(x,.62,z,2.15,.08,.85,'#644333');for(let i=0;i<7;i++){ball(x-.9+i*.3,.83,z,.38,.3,.35,'#537c46');ball(x-.8+i*.27,1.02,z+.15,.16,.12,.16,i%2?'#db6380':'#edb741');}};
 if(id==='garden-path')box(0,.026,0,2.2,.04,1,'#e0bd8a');
 if(id==='garden-compound'){
  box(0,.012,0,15.8,.02,15.8,'#91aa67');box(0,.034,6,2.2,.04,4,'#e0bd8a');
  for(const x of [-8,8]){box(x,.36,0,.24,.72,16,'#f0ddba');box(x,.75,0,.3,.08,16,'#ce845c');}
  box(0,.36,-8,16,.72,.24,'#f0ddba');box(0,.75,-8,16,.08,.3,'#ce845c');
  for(const side of [-1,1]){box(side*4.65,.36,8,6.7,.72,.24,'#f0ddba');box(side*4.65,.75,8,6.7,.08,.3,'#ce845c');box(side*1.4,.58,8,.38,1.16,.38,'#f0ddba');for(let n=0;n<4;n++)box(side*(2.2+n*1.6),1.06,8,.07,.6,.07,'#26777a');box(side*4.65,1.32,8,6.7,.07,.07,'#26777a');flowers(side*5.6,6.5);}
  // Open two-metre gate and front path keep door-to-street navigation clear.
 }
 if(id==='flower-planter')flowers(0,0);
 if(id==='coastal-tree'){
  cylinder(0,1.8,0,.24,3.6,'#806043');
  for(let i=0;i<7;i++){const a=i*2.4,x=Math.cos(a)*1.3,z=Math.sin(a)*1.3;const branch=cylinder(x*.42,3,z*.42,.1,2.4,'#806043');branch.rotation.z=-Math.cos(a)*.6;branch.rotation.x=Math.sin(a)*.6;ball(x,4.4+(i%3)*.42,z,1.55,1.15,1.5,['#4b8052','#65964c','#86a655'][i%3]);}
  ball(0,5.5,0,1.65,1.15,1.6,'#6c9b52');
 }
 if(id==='fan-palm'){
  for(let i=0;i<7;i++)cylinder(Math.sin(i*.17)*.35,i+ .5,0,.22-i*.012,1.05,i%2?'#98724c':'#b48a5a');
  for(let i=0;i<10;i++){const a=i*Math.PI/5,points:number[]=[];for(let j=0;j<4;j++){const t=j/4,tn=(j+1)/4;for(const v of [[t,-1],[tn,-1],[tn,1],[t,-1],[tn,1],[t,1]]){const r=v[0]*3.6,w=Math.sin(v[0]*Math.PI)*.55*v[1];points.push(.3+Math.cos(a)*r-Math.sin(a)*w,7+Math.sin(v[0]*Math.PI)*.8-v[0]*1.1,Math.sin(a)*r+Math.cos(a)*w);}}const g=new THREE.BufferGeometry();g.setAttribute('position',new THREE.Float32BufferAttribute(points,3));g.computeVertexNormals();const m=mesh(g,0,0,0,i%2?'#4b8052':'#65964c');m.material=library.neighborhoodMaterial('leaf',i%2?'#4b8052':'#65964c');}
 }
 if(id==='shade-pergola'){
  for(const x of [-2.2,2.2])for(const z of [-1.7,1.7])box(x,1.6,z,.16,3.2,.16,'#26777a');
  for(let z=-1.8;z<=1.8;z+=.3)box(0,3.28,z,4.8,.12,.17,'#ba8a54');
  for(const x of [-2.2,2.2])box(x,3.13,0,.2,.22,3.9,'#26777a');
  for(const z of [-1.35,1.35]){box(0,.5,z,3.3,.16,.55,'#ba8a54');for(const x of [-1.25,1.25])box(x,.23,z,.14,.46,.4,'#26777a');}
 }
 if(id==='market-kiosk'){
  box(0,1,0,3,2,2,'#26777a');box(0,1.15,1.04,2.8,.15,.7,'#ba8a54');
  for(const x of [-1.5,1.5])box(x,1.5,1,.12,3,.12,'#26777a');
  for(let i=0;i<8;i++){const m=box(-1.575+i*.45,2.65,.25,.45,.12,3.1,i%2?'#f0ddba':'#d87850');m.rotation.x=.12;}
  box(0,2.4,1.8,3.6,.35,.09,'#d87850');
  for(let i=0;i<9;i++)ball(-1.1+i*.27,1.39,1.1,.16,.13,.17,i%2?'#eebc47':'#ce6e46');
 }
 if(id==='city-plaza'){
  box(0,.024,0,40,.035,14,'#c7d0c3');
  for(const side of [-1,1])box(0,.046,side*6.5,40,.014,.35,'#26777a');
  for(let x=-18;x<=18;x+=3){const m=box(x,.049,0,1.2,.015,1.2,'#d87850');m.rotation.y=Math.PI/4;}
 }
 bakeStudyGroup(root,Infinity,false);return root;
}
