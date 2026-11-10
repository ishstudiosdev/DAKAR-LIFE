import * as THREE from 'three';

/** Simple, varied houses informed by the supplied street references. */
export function createParcellesHouse(color:string,variant:number,detail=false){
 const root=new THREE.Group();
 const mats=new Map<string,THREE.MeshStandardMaterial>();
 const mat=(c:string)=>{let m=mats.get(c);if(!m){m=new THREE.MeshStandardMaterial({color:c,roughness:.95});mats.set(c,m);}return m;};
 const box=(x:number,y:number,z:number,w:number,h:number,d:number,c:string)=>{const m=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),mat(c));m.position.set(x,y,z);m.castShadow=m.receiveShadow=true;root.add(m);return m;};
 const floors=[1,2,3,1,2,3][variant%6],h=floors*3,wall=color;
 box(0,h/2,0,10,h,8,wall);
 box(0,h+.12,0,10.25,.24,8.25,'#a99b86');
 for(const x of [-4.9,4.9])box(x,h+.4,0,.18,.55,8,'#b4a794');
 box(0,1.2,4.04,1.5,2.4,.09,variant%2?'#536c68':'#705c4a');
 for(let f=0;f<floors;f++)for(const x of [-3.1,3.1]){
  const y=1.55+f*3;box(x,y,4.04,1.4,1.35,.08,'#655f56');
  for(let j=0;j<4;j++)box(x-.48+j*.32,y,4.1,.045,1.35,.04,'#c5b9a5');
  box(x,y-.72,4.1,1.55,.13,.18,'#c8b99f');
 }
 if(floors>1){box(1.4,3.12,4.55,5.2,.18,1.1,'#a99c8a');box(1.4,4.05,5.08,5.2,.08,.07,'#635d54');for(let j=0;j<7;j++)box(-.85+j*.75,3.62,5.08,.06,.85,.07,'#635d54');}
 if(variant===2||variant===4){
  // Sparse horizontal mortar lines suggest unfinished concrete blockwork.
  for(let y=.45;y<h;y+=.55)box(0,y,4.055,9.8,.025,.015,'#887f70');
  for(let y=.45;y<h;y+=1.1)for(let x=-4.3;x<5;x+=1.15)box(x,y+.27,4.06,.022,.5,.015,'#928779');
 }
 if(variant===1||variant===5){box(-3.7,h+.3,-2,1.4,.5,1.4,'#665c50');box(-3.7,h+.61,-2,1,.15,1,'#867767');}
 if(detail){
  // Façade details stay inside the existing building footprint.
  const paints=['#9b8165','#b9aaa0','#938d7e','#a68077','#b5aa97','#a69a8c'];
  box(-3.45,.24,4.06,2.6,.28,.025,paints[variant%6]);box(3.4,.18,4.06,2.35,.22,.025,paints[variant%6]);
  if(variant%3===0){ // Painted shutters and a shallow entrance step.
   for(const x of [-3.9,-2.3,2.3,3.9])box(x,1.55,4.11,.32,1.37,.06,variant===0?'#6c8d8d':'#9a8673');
   box(0,.08,4.15,1.7,.16,.25,'#aa9c89');
  }else if(variant%3===1){ // Recessed balcony screen and a drainpipe.
   box(4.65,h/2,4.12,.1,h,.1,'#a69a88');box(-4.7,2.1,4.12,.38,.55,.13,'#85786b');
   if(floors>1)for(let i=0;i<5;i++)box(-.25+i*.78,3.65,5.11,.45,.4,.035,'#a59d88');
  }else{ // Exposed blockwork with a few unfinished rooftop rods.
   for(const x of [-4.35,-2.8,3,4.35])box(x,h+.55,-3.8,.035,1,.035,'#776f65');
   box(-4.6,1.2,4.1,.23,2.35,.04,'#9c8e7a');
  }
  if(variant===3){box(2.9,2.85,4.12,1.4,.4,.12,'#c4b598');for(let i=0;i<5;i++)box(2.35+i*.28,2.85,4.2,.045,.3,.04,'#77756a');}
 }
 return root;
}
