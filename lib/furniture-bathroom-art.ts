import * as THREE from 'three';
import type { FurnitureBuilder } from './dakar-furniture-art';

// Independently authored forms. No source-package meshes, textures or artwork.
const porcelain = '#ede8dc', brass = '#a18a58', timber = '#96704e';
type V3 = [number, number, number];
function faucet(b:FurnitureBuilder, x:number,y:number,z:number, floor=false) {
 const m=b.mat('metal',brass,.3),h=floor?.95:.25;
 b.cylinder([x,y+.012,z],.045,.055,.025,m);
 b.curve([[x,y,z],[x,y+h-.08,z],[x,y+h,z+.035],[x,y+h,z+.16],[x,y+h-.055,z+.19]],.015,m,20);
 for(const dx of [-.11,.11]){b.cylinder([x+dx,y+.025,z],.025,.035,.05,m);b.rod([x+dx-.032,y+.06,z],[x+dx+.032,y+.06,z],.009,m);}
}
function vessel(b:FurnitureBuilder,y:number,width:number,depth:number) {
 const m=b.mat('ceramic',porcelain,.2);
 const o=b.lathe([[0,0],[.12,0],[.22,.035],[.30,.15],[.31,.18],[.295,.19],[.28,.17],[.205,.06],[.11,.025],[0,.025]],m,[0,y,0],32);
 o.scale.set(width/.62,1,depth/.62);
 b.cylinder([0,y+.027,0],.017,.017,.004,b.mat('metal',brass),16);
}
function bathtub(b:FurnitureBuilder,tint:string,classic:boolean) {
 const outer=b.mat('ceramic',tint,.3),inner=b.mat('ceramic',porcelain,.18);
 const shape:[[number,number],...Array<[number,number]>]=[[0,.12],[.2,.12],[.30,.18],[.37,.35],[.42,.56],[.425,.59],[.405,.605]];
 const shell=b.lathe(shape,outer,[0,0,0],40);shell.scale.x=2;
 const bowl=b.lathe([[.405,.605],[.385,.59],[.37,.54],[.31,.32],[.23,.205],[.1,.19],[0,.19]],inner,[0,0,0],40);bowl.scale.x=2;
 b.cylinder([.42,.194,0],.026,.026,.006,b.mat('metal',brass),16);
 if(classic){for(const x of [-.55,.55])for(const z of [-.23,.23]){const m=b.mat('metal',brass);b.ball([x,.09,z],[.065,.07,.055],m);b.rod([x,.06,z],[x*.9,.19,z*.85],.03,m);}faucet(b,-.7,0,-.42,true);}
 else {b.box([0,.075,0],[1.12,.15,.43],b.mat('paint','#716e5c'),.06);faucet(b,-.56,0,-.43,true);}
}
function vanity(b:FurnitureBuilder,tint:string,classic:boolean) {
 const wood=b.mat('wood',tint),dark=b.mat('wood','#73573f'),stone=b.mat('ceramic',porcelain,.27),metal=b.mat('metal',brass);
 const w=classic?1.24:.95;
 for(const x of [-w/2+.08,w/2-.08])for(const z of [-.20,.20]){
  if(classic)b.lathe([[.035,0],[.045,.035],[.026,.09],[.036,.16],[.026,.22]],wood,[x,0,z],12);
  else b.box([x,.13,z],[.045,.26,.045],dark,.005);
 }
 b.box([0,.46,0],[w,.53,.49],wood,.015);
 for(const x of [-w/4,w/4]){b.box([x,.47,.254],[w/2-.045,.43,.025],dark,.01);b.box([x,.47,.272],[w/2-.085,.375,.02],wood,.014);b.cylinder([x,.59,.294],.015,.015,.018,metal,12).rotation.x=Math.PI/2;}
 if(classic){b.box([0,.68,.277],[w-.04,.075,.03],wood,.01);for(const x of [-.36,0,.36])b.ball([x,.68,.305],[.017,.012,.012],metal);}
 else {b.box([0,.27,.269],[w-.05,.035,.02],dark,.004);}
 b.box([0,.75,0],[w+.06,.055,.55],stone,.018);
 vessel(b,.777,classic?.52:.48,.37);faucet(b,0,.78,-.22);
}
function lamp(b:FurnitureBuilder,tint:string,wall:boolean,classic:boolean) {
 const metal=b.mat('metal',brass),shade=b.mat('fabric',porcelain,.86),base=b.mat('ceramic',tint,.35);
 if(wall){b.cylinder([0,.24,-.08],.085,.085,.035,metal).rotation.x=Math.PI/2;b.curve([[0,.2,-.07],[0,.13,.02],[0,.18,.16],[0,.25,.16]],.014,metal,14);}
 else {b.cylinder([0,.015,0],.105,.115,.03,metal);b.lathe([[.08,.025],[.09,.06],[.065,.15],[.035,.2],[.025,.25]],base);}
 const z=wall?.16:0;
 if(classic||!wall){b.lathe([[.125,.24],[.075,.43],[.068,.43],[.118,.24],[.125,.24]],shade,[0,0,z],24);b.cylinder([0,.34,z],.006,.006,.18,metal);}
 else {b.ball([0,.29,z],[.09,.115,.09],b.mat('ceramic',porcelain,.25));b.cylinder([0,.19,z],.065,.045,.06,metal);}
 if(wall&&classic){b.rod([.025,.2,-.06],[.025,.005,-.06],.002,metal);b.ball([.025,.005,-.06],[.008,.014,.008],metal);}
}
function bottle(b:FurnitureBuilder,x:number,z:number,size:number,tint:string,pump:boolean) {
 const body=b.mat('ceramic',tint,.38),cap=b.mat('metal',brass),label=b.mat('paint','#e5d9c0');
 b.lathe([[0,0],[size*.37,0],[size*.4,.025],[size*.4,size*.65],[size*.25,size*.77],[size*.18,size*.79]],body,[x,0,z],16);
 b.cylinder([x,size*.82,z],size*.2,size*.2,size*.13,cap);
 b.box([x,size*.4,z+size*.39],[size*.48,size*.28,.003],label,.004);
 if(pump){b.cylinder([x,size*.94,z],.009,.009,size*.14,cap);b.box([x+.022,size*1.02,z],[.065,.012,.018],cap,.004);}
}
function toiletries(b:FurnitureBuilder,tint:string,kind:string) {
 if(kind==='soap'){bottle(b,0,0,.23,tint,true);return;}
 if(kind==='shampoo'){bottle(b,-.045,0,.25,tint,false);bottle(b,.075,.025,.19,'#c4b595',false);return;}
 const tray=b.mat('wood','#b59b75');b.box([0,.013,0],[.33,.026,.20],tray,.02);
 const start=b.root.children.length;bottle(b,-.075,-.025,.18,tint,true);bottle(b,.045,-.035,.14,'#b3a48a',false);
 b.lathe([[0,0],[.05,0],[.052,.055],[.05,.065],[0,.065]],b.mat('ceramic','#e1d7c3'),[.075,0,.06],20);
 b.cylinder([.075,.07,.06],.054,.054,.016,b.mat('metal',brass));
 b.root.children.slice(start).forEach(o=>o.position.y+=.03);
}
function mirror(b:FurnitureBuilder,tint:string) {
 const rim=b.mat('wood',tint),glass=b.mat('metal','#a7bbc0',.12);
 const ring=b.mesh(new THREE.TorusGeometry(.32,.022,8,48),rim,[0,.35,0]);
 ring.scale.set(1,1.12,1);
 const face=b.cylinder([0,.35,.008],.304,.304,.012,glass,48);face.rotation.x=Math.PI/2;face.scale.z=1.12;
 b.box([0,.045,-.025],[.21,.04,.05],rim,.01);
}
function tiles(b:FurnitureBuilder,tint:string){
 b.box([0,.005,0],[1.2,.01,1.2],b.mat('plaster','#b7ac96'),0);
 const pale=b.mat('ceramic','#e8deca'),ink=b.mat('ceramic',tint);
 for(let x=0;x<4;x++)for(let z=0;z<4;z++){
  const px=(x-1.5)*.3,pz=(z-1.5)*.3;b.box([px,.013,pz],[.293,.016,.293],pale,.002);
  b.box([px,.022,pz],[.12,.002,.12],ink,0,[0,Math.PI/4,0]);
 }
}
function toilet(b:FurnitureBuilder,tint:string){
 const m=b.mat('ceramic',tint,.22),seat=b.mat('paint',porcelain,.34),metal=b.mat('metal',brass);
 const foot=b.lathe([[0,0],[.14,0],[.16,.04],[.10,.19],[.14,.31]],m,[0,0,.05],24);foot.scale.z=1.25;
 const bowl=b.lathe([[.13,.27],[.21,.36],[.225,.41],[.22,.425],[.185,.425],[.17,.38],[.085,.31],[0,.31]],m,[0,0,.10],32);bowl.scale.z=1.35;
 const ring=b.mesh(new THREE.TorusGeometry(.203,.022,8,40),seat,[0,.44,.10],[Math.PI/2,0,0]);ring.scale.y=1.35;
 b.box([0,.57,-.21],[.38,.36,.17],m,.045);b.box([0,.76,-.21],[.40,.035,.19],seat,.016);
 b.rod([.16,.66,-.12],[.20,.66,-.12],.012,metal);
}
function stand(b:FurnitureBuilder,tint:string,towel:boolean){
 const m=b.mat('metal',tint,.4),linen=b.mat('fabric','#ded4be',.95);
 b.lathe([[0,0],[.17,0],[.17,.025],[.12,.045],[.055,.065],[.025,.12]],m,[0,0,0],24);
 const h=towel?1.1:.66;b.rod([0,.075,0],[0,h,0],.015,m);b.ball([0,h,0],[.025,.035,.025],m);
 if(towel){b.curve([[-.19,.85,0],[-.17,1,0],[0,1.07,0],[.17,1,0],[.19,.85,0]],.014,m,24);for(let i=0;i<9;i++){const x=(i-4)*.027;b.box([x,.56,.028+Math.sin(i*1.6)*.008],[.032,.59+(i%3)*.009,.045],linen,.014);}for(const y of [.30,.33])b.box([0,y,.056],[.24,.008,.005],b.mat('fabric','#b0a78f'),.001);}
 else {b.rod([0,h-.04,0],[.15,h-.04,0],.012,m);const roll=b.lathe([[.016,-.055],[.065,-.055],[.065,.055],[.016,.055],[.016,-.055]],linen,[.10,h-.04,0],24);roll.rotation.z=Math.PI/2;b.box([.10,h-.105,.06],[.09,.08,.003],linen,.002);}
}
function endTable(b:FurnitureBuilder,tint:string){
 const wood=b.mat('wood',tint),fabric=b.mat('fabric','#d8d0bc');
 for(const x of [-.17,.17])for(const z of [-.17,.17])b.lathe([[.025,0],[.028,.04],[.017,.1],[.025,.18],[.017,.28],[.023,.43]],wood,[x,0,z],12);
 b.box([0,.12,0],[.36,.025,.36],wood,.012);b.cylinder([0,.45,0],.26,.26,.035,wood,32);
 for(let i=0;i<3;i++)b.box([i%2*.025,.49+i*.035,0],[.30,.035,.19],fabric,.014);
}
export function buildBathroomFurniture(b:FurnitureBuilder,key:string,tint:string):boolean {
 switch(key){
  case 'coastal-oval-bathtub':bathtub(b,tint,false);break;
  case 'coastal-ceramic-table-lamp':lamp(b,tint,false,false);break;
  case 'coastal-soap-dispenser':toiletries(b,tint,'soap');break;
  case 'coastal-timber-mirror':mirror(b,tint);break;
  case 'coastal-globe-sconce':lamp(b,tint,true,false);break;
  case 'coastal-shampoo-pair':toiletries(b,tint,'shampoo');break;
  case 'coastal-basin-vanity':vanity(b,tint,false);break;
  case 'coastal-skincare-tray':toiletries(b,tint,'skincare');break;
  case 'coastal-patterned-tiles':tiles(b,tint);break;
  case 'heritage-towel-side-table':endTable(b,tint);break;
  case 'heritage-double-door-vanity':vanity(b,tint,true);break;
  case 'heritage-paper-stand':stand(b,tint,false);break;
  case 'heritage-ceramic-toilet':toilet(b,tint);break;
  case 'heritage-towel-stand':stand(b,tint,true);break;
  case 'heritage-footed-bathtub':bathtub(b,tint,true);break;
  case 'heritage-shaded-sconce':lamp(b,tint,true,true);break;
  default:return false;
 }
 return true;
}
