import * as THREE from 'three';
import { cityBox,citySign } from './world-3d-dakar';
import { addWorldAssets,type AssetPlacement } from './world-3d-assets';
import type { BusinessInterior,InteriorFixture } from './business-interiors';

function cylinder(g:THREE.Object3D,r:number,h:number,x:number,y:number,z:number,color:THREE.ColorRepresentation){const m=new THREE.Mesh(new THREE.CylinderGeometry(r,r*.85,h,16),new THREE.MeshStandardMaterial({color,roughness:.8}));m.position.set(x,y,z);m.castShadow=true;g.add(m);return m;}
const models:Record<string,[string,number]>={table:['Table_RoundSmall',.78],chair:['Chair_3',.95],sofa:['Couch_Medium1',.95],bed:['Bed_King',1.05],shelf:['Bookshelf',2.1],basin:['Bathroom_Sink',.9],lamp:['Light_Floor1',1.8]};

/** Fixtures remain inside their authored collision rectangles and host aisles. */
export function addDakarInterior(scene:THREE.Scene,room:BusinessInterior){
 const placements:AssetPlacement[]=[];
 const box=(w:number,h:number,d:number,x:number,y:number,z:number,c:THREE.ColorRepresentation)=>cityBox(scene,w,h,d,x,y,z,c);
 const render=(f:InteriorFixture)=>{
  const x=f.x+f.w/2-room.width/2,z=f.y+f.d/2-room.depth/2,w=f.w*.86,d=f.d*.86;
  if(room.id==='book-cafe'&&f.kind==='shelf')return; // The custom wall bookcases replace these displays.
  if(['street-kitchen','juice-bar','dibiterie','garden-club','sandaga-market','record-shop','craft-house','fish-market'].includes(room.id)&&f.kind==='shelf')return;
  if(room.id==='fish-market'&&f.kind==='fish')return;
  if(room.id==='craft-house'&&f.kind==='pottery')return;
  if(room.id==='sandaga-market'&&f.kind==='produce')return;
  if(room.id==='garden-club'&&f.kind==='planter')return;
  if(room.id==='salon'&&f.kind==='chair')return;
  if(room.id==='cafe'&&f.kind==='table'){
   // Painted café furniture is authored locally so its contrast survives material remapping.
   const dark=new THREE.MeshStandardMaterial({color:0x234f58,roughness:.75});
   const cushion=new THREE.MeshStandardMaterial({color:0xb84f3c,roughness:.9});
   const piece=(geo:THREE.BufferGeometry,mat:THREE.Material,px:number,py:number,pz:number)=>{const m=new THREE.Mesh(geo,mat);m.position.set(px,py,pz);m.castShadow=true;m.receiveShadow=true;m.userData.dakarTextured=true;scene.add(m);};
   piece(new THREE.CylinderGeometry(.66,.66,.07,32),dark,x,.77,z);
   piece(new THREE.CylinderGeometry(.07,.1,.7,12),dark,x,.38,z);
   piece(new THREE.CylinderGeometry(.37,.37,.05,24),dark,x,.04,z);
   for(const side of [-1,1]){const cx=x+side*(f.w/2-.25);piece(new THREE.BoxGeometry(.42,.09,.42),cushion,cx,.48,z);piece(new THREE.BoxGeometry(.42,.52,.07),dark,cx,.76,z-.19);for(const dx of [-.16,.16])for(const dz of [-.15,.15])piece(new THREE.BoxGeometry(.05,.44,.05),dark,cx+dx,.22,z+dz);}
   return;
  }
  const common=models[f.kind];
  if(common){
   const count=f.kind==='chair'?Math.max(1,Math.floor(w/.75)):1;
   for(let i=0;i<count;i++)placements.push({name:common[0],x:x+(i-(count-1)/2)*.8,z,height:common[1],maxWidth:w/count-.05,maxDepth:d,rotation:f.kind==='chair'?Math.PI:0,tint:room.id==='cafe'&&f.kind==='table'?0x5c8583:undefined});
   if(f.kind==='table'){
    cylinder(scene,.18,.035,x,.8,z,0xe7d8bb);cylinder(scene,.06,.13,x+.3,.85,z+.1,0x8d4138);
    for(const side of [-1,1])placements.push({name:'Chair_1',x:x+side*(f.w/2-.25),z,height:.9,maxWidth:.45,maxDepth:d*.65,rotation:-side*Math.PI/2,tint:room.id==='cafe'?0x588681:undefined});
   }
   if(f.kind==='shelf')for(let row=0;row<4;row++)for(let i=0;i<6;i++)box(.09,.23,.14,x-.4+i*.15,.4+row*.4,z+.13,[0xb7654e,0x557c81,0xc2a14f,0xd2baa0][(i+row)%4]);
   return;
  }
  const color=f.color??room.accent;
  if(f.kind==='plant'||f.kind==='planter'){
   cylinder(scene,.25,.45,x,.225,z,0xb57d55);
   for(let i=0;i<7;i++){const leaf=new THREE.Mesh(new THREE.SphereGeometry(.28,8,6),new THREE.MeshStandardMaterial({color:i%2?0x497958:0x638d5c}));leaf.scale.set(.45,1.8,.7);leaf.rotation.z=(i-3)*.25;leaf.position.set(x+Math.sin(i)*.18,.85+(i%3)*.15,z+Math.cos(i)*.15);scene.add(leaf);}return;
  }
  if(f.kind==='counter'||f.kind==='desk'){
   box(w,.12,d,x,f.kind==='desk'?.76:1.02,z,0x78553e);
   for(const side of [-1,1])box(.12,f.kind==='desk'?.7:.94,d*.85,x+side*w*.43,(f.kind==='desk'?.7:.94)/2,z,room.trim);
   if(f.kind==='counter'){box(w,.7,.1,x,.5,z+d*.42,room.accent);for(let i=0;i<8;i++)box(.035,.6,.03,x-w*.45+i*w*.9/7,.5,z+d*.49,room.trim);box(.3,.25,.25,x+w*.3,1.2,z,0x344b50);}else{box(.65,.42,.06,x,.99,z-.15,0x263b43);box(.22,.1,.22,x,.81,z-.15,0x667c7d);}return;
  }
  if(f.kind==='screen'||f.kind==='mirror'||f.kind==='art'){
   const h=f.kind==='screen'?Math.min(2,w*.58):1.8;
   box(w,h,.12,x,1.5,z,room.trim);box(w-.12,h-.12,.04,x,1.5,z+.085,f.kind==='mirror'?0xa6c5c5:f.kind==='screen'?0x253847:room.wall);
   if(f.kind==='art'){for(let i=0;i<6;i++)box(w*.1,.4+(i%3)*.28,.025,x-w*.38+i*w*.15,1.4,z+.12,[0xba634b,0xd4af59,0x358681][i%3]);}
   if(f.kind==='screen')citySign(scene,room.id==='cinema'?'CINÉ DAKAR':room.id==='wave'?'SERVICES':room.id==='ocean-photo'?'STUDIO PHOTO':'DAKAR LIVE',w*.7,x,1.5,z+.12,'#233e50',.5);return;
  }
  if(f.kind==='rack'){
   for(const side of [-1,1])box(.07,1.8,.07,x+side*w*.43,.9,z,0x434e4e);
   box(w,.07,.07,x,1.8,z,0x434e4e);
   for(let i=0;i<6;i++){const px=x-w*.36+i*w*.72/5;box(w*.11,.9,.18,px,1.19,z,[0xb95649,0xd9ae4f,0x397c84,0xb58c9c][i%4]);box(w*.17,.18,.18,px,1.58,z,[0xb95649,0xd9ae4f,0x397c84,0xb58c9c][i%4]);}return;
  }
  if(f.kind==='stage'||f.kind==='ramp'){box(w,f.kind==='stage'?.4:.2,d,x,.2,z,0x9b7153);if(f.kind==='ramp'){const ramp=box(w,.2,d*.6,x,.5,z,0x879a9d);ramp.rotation.x=-.3;}else for(let i=0;i<Math.floor(w/.35);i++)box(.025,.012,d,x-w/2+i*.35,.407,z,0x654932);return;}
  if(f.kind==='drum'){for(let i=0;i<3;i++){cylinder(scene,.22,.65,x+(i-1)*.5,.4,z,0xa16640);cylinder(scene,.24,.04,x+(i-1)*.5,.75,z,0xe4ce9c);}return;}
  if(f.kind==='speaker'||f.kind==='arcade'){
   box(Math.min(w,.85),1.6,Math.min(d,.7),x,.8,z,0x29353c);
   if(f.kind==='arcade'){box(.65,.6,.05,x,1.15,z+.36,0x4fa99b);box(.7,.1,.3,x,.7,z+.4,0x9c526d);citySign(scene,'DAKAR 221',.65,x,1.5,z+.36,'#6a3958',.18);}else for(const y of [.45,1.1]){const cone=cylinder(scene,.23,.04,x,y,z+.37,0x111d25);cone.rotation.x=Math.PI/2;}return;
  }
  if(f.kind==='mic'||f.kind==='camera'){
   cylinder(scene,.25,.04,x,.03,z,0x39474a);cylinder(scene,.025,1.4,x,.73,z,0x485354);box(.25,.15,.25,x,1.5,z,0x27333a);return;
  }
  if(f.kind==='weights'){for(const side of [-1,1])box(.12,1.3,.4,x+side*w*.35,.65,z,0x566366);box(w,.07,.07,x,1.3,z,0xa6b0af);for(const side of [-1,1]){const weight=cylinder(scene,.3,.18,x+side*w*.35,1.3,z,0x303b40);weight.rotation.z=Math.PI/2;}box(w*.6,.15,d*.7,x,.5,z+.2,0x765747);return;}
  if(f.kind==='grill'){box(w,.85,d,x,.425,z,0x3a4648);for(let i=0;i<9;i++)box(.045,.04,d*.9,x-w*.45+i*w*.9/8,.87,z,0xb7aaa0);for(let i=0;i<5;i++)box(.16,.08,.3,x-w*.3+i*w*.15,.94,z,0x8a4e2f);return;}
  if(f.kind==='boat'||f.kind==='surf'){
   const hull=new THREE.Mesh(new THREE.SphereGeometry(1,16,10),new THREE.MeshStandardMaterial({color:0x338b9b}));hull.scale.set(w*.42,f.kind==='boat'?.35:.1,d*.48);hull.position.set(x,.4,z);scene.add(hull);box(w*.3,.07,d*.7,x,.7,z,0xe1bc70);return;
  }
  if(f.kind==='car'){box(w,.5,d,x,.55,z,0x567d8a);box(w*.65,.45,d*.6,x,.95,z,0xacc6c5);for(const side of [-1,1])for(const end of [-1,1]){const wheel=cylinder(scene,.25,.16,x+side*w*.43,.3,z+end*d*.33,0x26333a);wheel.rotation.z=Math.PI/2;}return;}
  // Fish, produce, ceramics and parcels have distinct contents on work-height displays.
  box(w,.12,d,x,.75,z,0x947049);for(const side of [-1,1])box(.1,.7,d*.8,x+side*w*.4,.35,z,0x72573f);
  for(let i=0;i<6;i++){const px=x-w*.35+(i%3)*w*.35,pz=z+(i<3?-.2:.2);
   if(f.kind==='pottery'){cylinder(scene,.17,.35+(i%2)*.2,px,1,pz,0xb2714f);}
   else if(f.kind==='fish'){const fish=new THREE.Mesh(new THREE.SphereGeometry(.15,8,6),new THREE.MeshStandardMaterial({color:0x88abb2,metalness:.2,roughness:.5}));fish.scale.set(.5,.5,2.3);fish.position.set(px,.87,pz);scene.add(fish);}
   else box(.27,.2,.3,px,.92,pz,f.kind==='parcel'?0xbd986b:[0xd7b34d,0x7e9b4d,0xb65942][i%3]);
  }
 };
 room.fixtures.forEach(render);
 // Continuous skirting and transom windows give every business a finished room.
 for(let x=-room.width/2+.6;x<room.width/2-.6;x+=2.1){box(1.35,.65,.07,x,2.1,-room.depth/2+.12,0x9abec0);box(1.5,.08,.15,x,1.72,-room.depth/2+.14,room.trim);}
 citySign(scene,room.title,Math.min(5,room.width*.6),0,2.45,-room.depth/2+.2,'#354f4e',.48);
 // Flat floor inlays avoid transparent stacking and do not obstruct navigation.
 for(let i=1;i<room.width;i++)box(.014,.006,room.depth-.3,i-room.width/2,-.02,0,room.trim);
 return addWorldAssets(scene,'/models/interiors/furniture.glb',placements);
}
