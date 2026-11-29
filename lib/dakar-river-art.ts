import * as THREE from 'three';
import {BRIDGE_LENGTH,BRIDGE_WIDTH,RIVER_WIDTH,RIVER_LENGTH,BRIDGE_SOURCE} from './dakar-river';
/** Original low-poly assets. Shared by the editor and live city, no external models. */
export function createRiverAsset(sourceId:string){
 const root=new THREE.Group();root.name=sourceId;
 const mats=new Map<string,THREE.MeshStandardMaterial>();
 const box=(x:number,y:number,z:number,w:number,h:number,d:number,color:string,roughness=.85)=>{
  let material=mats.get(color);if(!material){material=new THREE.MeshStandardMaterial({color,roughness});mats.set(color,material);}
  const mesh=new THREE.Mesh(new THREE.BoxGeometry(w,h,d),material);mesh.position.set(x,y,z);root.add(mesh);return mesh;
 };
 if(sourceId!==BRIDGE_SOURCE){
  box(0,.018,0,RIVER_LENGTH,.025,RIVER_WIDTH,'#397f86',.32).name='river-water';
  for(const side of [-1,1]){
   box(0,-.08,side*6.22,RIVER_LENGTH,.28,.45,'#89968c');
   box(0,.025,side*6.63,RIVER_LENGTH,.05,.4,'#c5c2a9');
   box(0,.009,side*7.45,RIVER_LENGTH,.03,1.25,'#b7b6a0');
  }
  // Sparse, deterministic ripples keep the water readable at every zoom without a shader pass.
  for(let i=0;i<64;i++){const x=-104+(i*37%208),z=-4.8+(i*17%96)/10;box(x,.034,z,1.4+(i%4)*.5,.003,.035,'#6ba6a1',.5).name='river-ripple';}
 }else{
  box(0,-.06,0,BRIDGE_WIDTH,.24,BRIDGE_LENGTH,'#88928b');
  for(const side of [-1,1]){
   // Flat decks meet existing street height; wide footways retain clear walking space.
   box(side*6.65,.083,0,4.55,.035,BRIDGE_LENGTH,'#cfccb7');
   for(const end of [-1,1])box(side*7,-.35,end*6.6,4.1,.6,1.25,'#929e93');
   for(let z=-8.5;z<=8.5;z+=1.7){box(side*9.05,.59,z,.27,1.12,.27,'#687e76');box(side*9.05,1.17,z,.38,.1,.38,'#c7c7af');}
   box(side*9.05,1.04,0,.12,.12,17.8,'#3e6663');box(side*9.05,.55,0,.09,.09,17.8,'#3e6663');
   for(const end of [-1,1]){box(side*9.05,.7,end*8.75,.64,1.28,.64,'#b5bca9');box(side*9.05,1.4,end*8.75,.76,.16,.76,'#ded3b3');}
  }
 }
 return root;
}
