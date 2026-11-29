import * as THREE from 'three';

/** Lightweight market blockout inspired by the reference, with local geometry and materials. */
export function createColobaneProp(kind:string,variant:number){
 const root=new THREE.Group(),materials=new Map<string,THREE.MeshStandardMaterial>();
 const mat=(color:string)=>{let m=materials.get(color);if(!m){m=new THREE.MeshStandardMaterial({color,roughness:.95});materials.set(color,m);}return m;};
 const box=(x:number,y:number,z:number,w:number,h:number,d:number,c:string)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat(c));m.position.set(x,y,z);m.castShadow=m.receiveShadow=true;root.add(m);return m;};
 if(kind==='market'){
  box(0,4.3,0,36,8.6,12,'#9f907c');
  box(0,8.7,0,36.4,.3,12.4,'#b3a692');
  for(let x=-16.2;x<=16.2;x+=5.4){
   box(x,9.5,0,3.4,1.5,11.8,'#b0a28b');
   box(x,9.5,6.02,2.8,.68,.08,'#6e6358');
   for(let n=0;n<4;n++)box(x-1.1+n*.73,9.5,6.08,.11,.68,.08,'#bfb09a');
   box(x,5.55,6.03,3.9,2.1,.09,'#4e4840');
   for(let n=0;n<6;n++)box(x-1.7+n*.68,5.55,6.1,.06,2,.06,'#897967');
   box(x,3.95,6.2,4.3,.15,.55,'#796b5a');
   box(x,1.45,6.05,3.7,2.7,.08,variant%2?'#62645b':'#596a67');
   for(let n=0;n<5;n++)box(x-1.45+n*.72,1.45,6.1,.035,2.6,.04,'#918675');
  }
  for(const x of [-18,18])box(x,5,0,.35,10,12.2,'#b7a993');
 }
 if(kind==='stall'){
  const colors=['#56665d','#7e644f','#775560','#3e6f73','#7c795e','#b38054','#575b61'];
  const awning=colors[variant%colors.length];
  box(0,.75,0,3.8,1.5,2.3,'#554b40');
  for(const x of [-1.9,1.9])box(x,1.55,1.25,.09,3.1,.09,'#6f5d4b');
  const canopy=box(0,2.75,.4,4.4,.14,3.2,awning);canopy.rotation.x=-.12;
  box(0,1,1.3,3.6,.12,.8,'#947b5e');
  for(let i=0;i<6;i++)box(-1.45+i*.57,1.2,1.3,.38,.3,.45,['#c39b54','#9b664d','#626e53','#d2b77b'][i%4]);
  for(let i=0;i<4;i++){const cloth=box(-1.35+i*.9,2.05,1.25,.65,.95,.04,['#b8655e','#d4ad69','#6a8793','#c4b79d'][(i+variant)%4]);cloth.rotation.z=(i%2?1:-1)*.04;}
 }
 return root;
}
