import * as THREE from 'three';

/** Lightweight market blockout inspired by the reference, with local geometry and materials. */
export function createColobaneProp(kind:string,variant:number,improved=false){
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
 if(kind==='stall'&&!improved){
  const colors=['#56665d','#7e644f','#775560','#3e6f73','#7c795e','#b38054','#575b61'];
  box(0,.75,0,3.8,1.5,2.3,'#554b40');for(const x of [-1.9,1.9])box(x,1.55,1.25,.09,3.1,.09,'#6f5d4b');
  const canopy=box(0,2.75,.4,4.4,.14,3.2,colors[variant%colors.length]);canopy.rotation.x=-.12;
  box(0,1,1.3,3.6,.12,.8,'#947b5e');for(let i=0;i<6;i++)box(-1.45+i*.57,1.2,1.3,.38,.3,.45,['#c39b54','#9b664d','#626e53','#d2b77b'][i%4]);
  for(let i=0;i<4;i++){const cloth=box(-1.35+i*.9,2.05,1.25,.65,.95,.04,['#b8655e','#d4ad69','#6a8793','#c4b79d'][(i+variant)%4]);cloth.rotation.z=(i%2?1:-1)*.04;}
 }
 if(kind==='stall'&&improved){
  const colors=['#506f61','#a15c48','#716078','#347d80','#9b784b','#bc8051','#576b86'];
  const awning=colors[variant%colors.length],type=variant%4;
  box(0,.75,0,3.8,1.5,2.3,type===2?'#675a48':'#554b40');
  for(const x of [-1.9,1.9])box(x,1.55,1.25,.09,3.1,.09,'#6f5d4b');
  const canopy=box(0,2.92,.4,4.4,.12,3.2,awning);canopy.rotation.x=variant%2?-.1:.08;
  if(variant%3===0)for(let i=0;i<4;i++){const stripe=box(-1.65+i*1.1,2.995,.4,.32,.025,3.15,'#e3d1a8');stripe.rotation.x=canopy.rotation.x;}
  box(0,1,1.3,3.6,.12,.8,'#947b5e');
  if(type===0){ // Folded and hanging textiles.
   for(let i=0;i<5;i++){box(-1.35+i*.67,1.12,1.28,.58,.16,.42,['#d69843','#a34f47','#3e8887','#d6c4a6','#785978'][i]);const cloth=box(-1.4+i*.7,2.05,.95,.57,1.05,.06,['#c26354','#e2b75e','#4a9295','#d5c8ac','#825c81'][(i+variant)%5]);cloth.rotation.z=(i%2?1:-1)*.05;}
  }else if(type===1){ // Crates of fruit and vegetables.
   for(let i=0;i<4;i++){const x=-1.24+i*.82;box(x,1.18,1.26,.7,.28,.52,'#a27a50');for(let n=0;n<3;n++){const fruit=new THREE.Mesh(new THREE.SphereGeometry(.12,8,6),mat(['#e4a343','#b85c46','#79984e','#dbb251'][i]));fruit.position.set(x-.2+n*.2,1.39,1.26);root.add(fruit);}}
  }else if(type===2){ // Shoes arranged on shelves.
   for(let row=0;row<2;row++){box(0,1.53+row*.53,.9,3.25,.07,.42,'#c0a37f');for(let i=0;i<4;i++){const shoe=box(-1.18+i*.78,1.66+row*.53,.94,.5,.16,.22,['#403c39','#e1caa1','#7d4f40','#535e60'][(i+row)%4]);shoe.rotation.y=(i%2?1:-1)*.15;}}
  }else{ // Household goods and baskets.
   for(let i=0;i<4;i++){const x=-1.2+i*.8;box(x,1.22,1.26,.58,.36,.48,'#b59261');for(let j=0;j<3;j++)box(x-.2+j*.2,1.43,1.25,.11,.28,.11,['#c75c43','#deb04b','#599b92'][j]);}
   for(let i=0;i<3;i++)box(-1.1+i*1.1,2.2,.85,.72,.5,.08,['#d3c2a0','#7d9a85','#b68768'][i]);
  }
 }
 return root;
}
