import { Container, Graphics } from 'pixi.js';
import { project, type Place, type Point } from '@/lib/isometric-world';
import { businessIdentity, type BusinessSymbol } from '@/lib/business-identity';

export type LandmarkTools={
  box:(parent:Container,x:number,y:number,w:number,d:number,h:number,colors:string[],base?:number)=>unknown;
  poly:(g:Graphics,points:Point[],color:string,alpha?:number)=>unknown;
};
const C={ink:'#213d57',cream:'#fff3d3',blue:'#49bfe3',coral:'#ff7969',yellow:'#ffcf55',green:'#42c58f'};

/** Sculptural signs with their own silhouettes, rather than identical icon badges. */
export function drawBusinessSymbol(g:Graphics,s:BusinessSymbol,color:string) {
  const line=(p:number[],width=5,ink=C.ink)=>g.poly(p,false).stroke({color:ink,width,cap:'round',join:'round'});
  const ellipse=(x:number,y:number,rx:number,ry:number,fill:string)=>g.ellipse(x,y,rx,ry).fill(fill);
  const rect=(x:number,y:number,w:number,h:number,fill:string,r=3)=>g.roundRect(x,y,w,h,r).fill(fill);
  const fish=(x:number,y:number,k=1)=>{
    g.poly([x+25*k,y-20*k,x+45*k,y-34*k,x+45*k,y-5*k]).fill(C.coral);
    ellipse(x,y-20*k,31*k,15*k,C.blue);ellipse(x-17*k,y-23*k,3*k,3*k,C.ink);
    line([x-2*k,y-31*k,x+7*k,y-20*k,x-2*k,y-8*k],2,C.cream);
  };
  const speaker=(x:number,y:number)=>{
    rect(x,y,31,60,C.ink);rect(x+4,y+4,23,52,'#345a77');
    ellipse(x+15.5,y+19,7,7,'#142f48');ellipse(x+15.5,y+42,10,10,'#142f48');
    ellipse(x+15.5,y+42,4,4,C.yellow);
  };
  switch(s){
    case 'coffee':
      ellipse(0,-2,43,13,'#dda85e');ellipse(0,-5,40,11,C.cream);
      g.roundRect(22,-50,27,31,12).stroke({color:C.cream,width:9});
      rect(-29,-56,59,48,'#e7d8b5',9);rect(-28,-56,49,44,C.cream,8);
      ellipse(0,-55,29,10,'#f9e8c1');ellipse(0,-55,23,7,'#6b3629');
      for(const x of [-12,8])g.moveTo(x,-72).quadraticCurveTo(x-10,-81,x,-91).stroke({color:'#fff6df',width:5,cap:'round'});
      break;
    case 'scissors':
      line([-20,-16,26,-86],11,'#24475b');line([20,-16,-26,-86],11,'#24475b');
      line([-20,-16,26,-86],7,'#d9eff2');line([20,-16,-26,-86],7,'#d9eff2');
      g.circle(-24,-12,15).stroke({color:C.coral,width:8});g.circle(24,-12,15).stroke({color:C.coral,width:8});
      ellipse(0,-46,5,5,C.yellow);break;
    case 'sofa':
      rect(-45,-49,90,47,'#224661',9);rect(-40,-54,80,32,C.coral,8);
      rect(-43,-30,86,29,'#df655c',7);rect(-34,-31,32,16,'#ffb596',5);rect(3,-31,32,16,'#ffb596',5);
      rect(-49,-33,15,31,C.coral,6);rect(35,-33,15,31,C.coral,6);
      rect(-35,0,8,8,C.ink,1);rect(28,0,8,8,C.ink,1);break;
    case 'transfer':
      rect(-27,-83,54,85,C.ink,9);rect(-21,-74,42,59,'#69d9f0',4);
      ellipse(0,-7,3,3,C.cream);line([-13,-55,13,-55,5,-63],5,C.cream);line([13,-38,-13,-38,-5,-30],5,C.ink);break;
    case 'gamepad':
      g.poly([-38,-57,38,-57,53,-17,42,-4,23,-16,-23,-16,-42,-4,-53,-17]).fill(C.ink);
      g.poly([-36,-61,36,-61,48,-22,39,-11,20,-22,-20,-22,-39,-11,-48,-22]).fill('#d8e1ff');
      rect(-34,-47,22,7,C.ink,1);rect(-27,-54,7,22,C.ink,1);
      ellipse(24,-47,5,5,C.coral);ellipse(35,-36,5,5,C.green);
      ellipse(0,-8,11,5,'#493a8a');line([0,-12,0,-29],5,C.ink);ellipse(0,-30,8,8,C.yellow);break;
    case 'book':
      g.poly([-46,-56,-9,-63,0,-56,9,-63,46,-56,46,-7,9,-14,0,-7,-9,-14,-46,-7]).fill('#b66b36');
      g.poly([-42,-61,-9,-67,0,-60,0,-12,-9,-19,-42,-13]).fill(C.cream);
      g.poly([0,-60,9,-67,42,-61,42,-13,9,-19,0,-12]).fill('#ffe3a0');
      for(const y of [-48,-37,-26]){line([-34,y,-13,y-4],2,'#aa9a78');line([13,y-4,34,y],2,'#aa9a78');}
      line([0,-60,0,-13],3,C.coral);break;
    case 'produce': case 'basket':
      g.poly([-43,-32,43,-32,35,3,-35,3]).fill('#d99c45');
      for(const y of [-21,-10])line([-38,y,38,y],3,'#ffe0a2');
      for(const x of [-24,0,24])line([x,-28,x,0],2,'#a96b34');
      if(s==='basket')g.moveTo(-28,-30).quadraticCurveTo(0,-83,28,-30).stroke({color:'#f0c576',width:7});
      if(s==='basket')fish(0,-27,.62);
      else for(const [x,y,k] of [[-25,-33,C.coral],[-8,-42,C.yellow],[13,-34,C.green],[30,-41,C.coral],[-5,-30,C.coral]] as const){ellipse(x,y,12,10,k);line([x,y-9,x+3,y-16],3,'#258761');}
      break;
    case 'fashion':
      line([-38,-23,0,-53,38,-23,-38,-23],5,C.cream);g.moveTo(0,-53).quadraticCurveTo(21,-72,4,-77).quadraticCurveTo(-5,-78,-7,-70).stroke({color:C.yellow,width:5});
      g.poly([-15,-40,15,-40,10,-21,28,5,-28,5,-10,-21]).fill(C.coral);
      for(const x of [-10,3])line([x,-34,x+4,-28,x,-22,x+4,-16],2,C.yellow);break;
    case 'record':
      ellipse(0,-40,39,39,C.ink);g.circle(0,-40,29).stroke({color:'#4a6b83',width:2});g.circle(0,-40,23).stroke({color:'#4a6b83',width:2});
      ellipse(0,-40,13,13,C.coral);ellipse(0,-40,4,4,C.cream);line([31,-72,48,-55,38,-19],5,C.yellow);break;
    case 'pot':
      rect(-34,-45,68,42,'#567d8c',9);rect(-29,-45,43,38,'#9fcbd0',8);
      rect(-45,-39,13,9,C.ink,3);rect(32,-39,13,9,C.ink,3);
      ellipse(0,-47,37,10,C.ink);ellipse(0,-49,34,8,C.coral);rect(-8,-61,16,8,C.ink,3);
      for(const x of [-18,13])g.moveTo(x,-67).quadraticCurveTo(x-9,-77,x,-90).stroke({color:C.cream,width:4});break;
    case 'parcel':
      g.poly([-44,-38,0,-58,44,-38,44,-3,0,17,-44,-3]).fill('#b77938');
      g.poly([-44,-38,0,-58,44,-38,0,-18]).fill('#f4c77b');g.poly([0,-18,44,-38,44,-3,0,17]).fill('#d9994c');
      g.poly([-9,-54,0,-58,44,-38,35,-34]).fill(C.cream);rect(13,-17,19,12,C.cream,1);break;
    case 'pottery':
      g.moveTo(-17,-60).lineTo(17,-60).lineTo(13,-44).quadraticCurveTo(49,-28,29,0).quadraticCurveTo(0,13,-29,0).quadraticCurveTo(-49,-28,-13,-44).closePath().fill('#e77e55');
      ellipse(0,-60,18,6,C.yellow);ellipse(0,-60,11,3,'#7c4536');line([-25,-22,25,-22],5,C.yellow);line([-24,-11,24,-11],3,C.cream);break;
    case 'radio':
      line([-27,6,0,-76,27,6],6,C.ink);line([-18,-18,18,-18,-10,-44,10,-44],3,C.cream);ellipse(0,-77,7,7,C.coral);
      for(const sign of [-1,1])for(const size of [20,34])g.moveTo(sign*size,-96).quadraticCurveTo(sign*(size+20),-77,sign*size,-58).stroke({color:C.yellow,width:5,cap:'round'});break;
    case 'juice':
      g.poly([-28,-65,28,-65,20,3,-20,3]).fill('#fff1d8');g.poly([-23,-56,23,-56,16,-2,-16,-2]).fill('#c8487c');
      line([7,-42,13,-84,29,-91],5,C.blue);ellipse(-24,-62,16,16,C.yellow);ellipse(-24,-62,10,10,'#ffe7a0');break;
    case 'briefcase':
      g.roundRect(-16,-63,32,17,5).stroke({color:C.yellow,width:6});rect(-43,-47,86,48,C.ink,6);rect(-43,-47,86,22,'#426985',6);
      rect(-6,-31,12,15,C.yellow,2);line([-35,-4,35,-4],2,'#6d91a5');break;
    case 'computer':
      rect(-44,-73,88,59,C.ink,6);rect(-37,-66,74,43,'#6dd3e7',2);rect(-5,-15,10,14,C.ink,1);rect(-26,-3,52,7,C.cream,2);
      line([-15,-54,-26,-44,-15,-34],4,C.cream);line([15,-54,26,-44,15,-34],4,C.cream);line([5,-57,-5,-31],4,C.yellow);break;
    case 'pencil':
      g.poly([-27,1,-8,-7,35,-65,17,-79,-26,-21]).fill(C.yellow);g.poly([-27,1,-8,-7,-26,-21]).fill(C.cream);
      g.poly([-27,1,-20,-2,-26,-9]).fill(C.ink);line([-20,-17,24,-73],4,'#f19a37');g.poly([17,-79,35,-65,43,-76,25,-90]).fill(C.coral);break;
    case 'flag':
      line([-30,6,-30,-89],5,C.cream);rect(-29,-88,21,40,'#2ab574',1);rect(-8,-88,21,40,C.yellow,1);rect(13,-88,21,40,C.coral,1);
      g.poly([2,-80,5,-72,13,-72,7,-67,9,-59,2,-64,-5,-59,-3,-67,-9,-72,-1,-72]).fill('#258a62');break;
    case 'plate':
      ellipse(0,-30,35,31,'#d0e5df');ellipse(0,-34,31,27,C.cream);ellipse(0,-34,23,20,'#efc77b');
      fish(0,-19,.57);line([-48,-4,-48,-68],4,C.cream);for(const x of [-56,-48,-40])line([x,-72,x,-50],3,C.cream);
      line([48,-4,48,-71,40,-57,40,-39,48,-39],4,C.cream);break;
    case 'surf':
      for(const [x,col] of [[-27,C.coral],[0,C.cream],[27,C.yellow]] as const){
        g.moveTo(x,-88).quadraticCurveTo(x+22,-62,x+10,-2).lineTo(x-10,-2).quadraticCurveTo(x-22,-62,x,-88).fill(col);
        line([x,-69,x,-10],3,col===C.cream?C.blue:C.cream);
      }
      g.moveTo(-48,5).quadraticCurveTo(-20,-15,0,5).quadraticCurveTo(20,25,48,5).stroke({color:C.blue,width:7});break;
    case 'speakers':
      speaker(-48,-62);speaker(17,-62);rect(-17,-37,34,28,'#f4c86d',3);ellipse(-6,-23,7,7,C.ink);ellipse(7,-23,7,7,C.ink);break;
    case 'camera':
      rect(-43,-54,86,50,C.ink,7);rect(-38,-49,76,40,'#83a4b5',4);rect(-24,-65,31,15,C.ink,3);
      ellipse(0,-28,25,25,'#17334d');ellipse(0,-28,18,18,C.blue);ellipse(-5,-33,7,7,'#c3f4ec');rect(26,-46,10,8,C.yellow,2);break;
    case 'fish': fish(0,-9,1.12);break;
    case 'boat':
      g.poly([-55,-28,-37,0,35,0,56,-28,0,-15]).fill(C.coral);line([-43,-18,38,-18],5,C.yellow);line([-31,-6,29,-6],3,C.green);
      line([-37,0,29,-60],5,C.cream);g.poly([18,-57,31,-70,40,-60,30,-46]).fill(C.blue);break;
    case 'weights':
      line([-42,-32,42,-32],9,'#afc9d2');for(const x of [-34,34]){rect(x-8,-55,16,46,C.ink,3);rect(x-15,-48,8,32,'#46748e',2);}
      break;
    case 'theatre':
      for(const [x,y,col,smile] of [[-25,-53,C.yellow,true],[23,-42,C.cream,false]] as const){
        g.moveTo(x-25,y-28).lineTo(x+25,y-28).lineTo(x+22,y+12).quadraticCurveTo(x,y+42,x-22,y+12).closePath().fill(col);
        ellipse(x-10,y-8,4,4,C.ink);ellipse(x+10,y-8,4,4,C.ink);
        g.moveTo(x-12,y+12).quadraticCurveTo(x,y+(smile?28:0),x+12,y+12).stroke({color:C.ink,width:4});
      }break;
    case 'grill':
      line([-29,-5,-37,17],5,C.ink);line([29,-5,37,17],5,C.ink);rect(-42,-30,84,27,C.ink,6);ellipse(0,-31,42,14,'#697a86');
      for(const x of [-23,0,23]){line([x-6,-53,x+7,-15],3,C.cream);for(const y of [-43,-32])rect(x-7,y,13,10,'#c97742',3);}
      for(const x of [-15,16])g.moveTo(x,-61).quadraticCurveTo(x-8,-70,x,-83).stroke({color:C.cream,width:4});break;
    case 'microphone':
      rect(-15,-85,30,48,'#c4e2e3',13);for(const y of [-73,-62,-51])line([-10,y,10,y],3,'#547986');
      g.moveTo(-23,-57).lineTo(-23,-40).quadraticCurveTo(0,-16,23,-40).lineTo(23,-57).stroke({color:C.yellow,width:5});
      line([0,-28,0,0,-22,0,22,0],5,C.ink);break;
    case 'drum':
      g.poly([-28,-58,28,-58,19,-17,29,4,-29,4,-19,-17]).fill('#bd7446');
      for(const x of [-18,0,18])line([x,-53,x*.65,-16,x,0],3,C.cream);
      ellipse(0,-58,31,11,C.ink);ellipse(0,-61,28,9,C.yellow);ellipse(0,3,29,7,'#965c3b');break;
    case 'film':
      rect(-43,-48,86,49,C.ink,4);rect(-39,-40,78,10,C.cream,1);for(let x=-34;x<38;x+=18)g.poly([x,-40,x+9,-40,x+19,-30,x+10,-30]).fill(C.ink);
      for(const x of [-22,22]){ellipse(x,-69,24,24,'#b3d4d6');ellipse(x,-69,5,5,C.ink);for(const [dx,dy] of [[-10,-10],[10,-10],[-10,10],[10,10]])ellipse(x+dx,-69+dy,5,5,C.ink);}
      break;
    case 'palette':
      g.moveTo(-38,-61).quadraticCurveTo(9,-95,42,-53).quadraticCurveTo(66,-14,12,5).quadraticCurveTo(-34,17,-46,-21).quadraticCurveTo(-48,-43,-38,-61).fill(C.cream);
      for(const [x,y,col] of [[-26,-47,C.coral],[-5,-60,C.blue],[19,-50,C.green],[29,-26,C.yellow]] as const)ellipse(x,y,8,8,col);
      ellipse(-15,-14,8,10,'#d7bc86');line([-10,3,30,-73],7,'#b57845');g.poly([25,-65,30,-85,40,-77,35,-61]).fill(C.coral);break;
    // These identities use purpose-built world-space equipment below.
    case 'car':case 'skate':case 'wrestling':case 'garden': break;
  }
}

/** All equipment stays inside the already-blocked lot; paths and doors stay clear. */
export function businessLandmark(c:Container,p:Place,h:number,angle:number,tools:LandmarkTools) {
  const identity=businessIdentity(p.id);if(!identity)return;
  const {box,poly}=tools;
  const base=h+(identity==='skate'||identity==='wrestling'?3:p.architecture==='market'?16:p.architecture==='pavilion'&&identity!=='car'&&identity!=='garden'?32:8);
  const q=project({x:p.x+p.w/2,y:p.y+p.d/2},angle);
  const shadow=new Graphics();c.addChild(shadow);
  shadow.ellipse(q.x+8,q.y-base+3,48,16).fill({color:'#234664',alpha:.15});
  if(identity==='car'){
    const x=p.x+.9,y=p.y+1.65,w=p.w-1.8,d=1.65;
    box(c,x,y,w,d,base+30,['#f9faf0','#d5e6e6','#edf5ec'],base+13);
    box(c,x+.85,y+.10,w-1.65,d-.2,base+49,['#66cbdc','#285e7e','#387c98'],base+30);
    box(c,x+1.0,y+.24,w-1.95,d-.48,base+52,['#ff6f61','#d95047','#f56c5a'],base+49);
    const detail=new Graphics();c.addChild(detail);
    for(const dx of [.7,w-.7])for(const dy of [0,d]){
      const a=project({x:x+dx,y:y+dy},angle);
      if(a.y<project({x:x+dx,y:y+d/2},angle).y)continue;
      detail.ellipse(a.x,a.y-base-10,9,11).fill('#223b50').ellipse(a.x,a.y-base-10,4,5).fill('#e0e8dd');
    }
    for(const dy of [.22,d-.45])box(c,x+w-.04,y+dy,.09,.3,base+25,['#fff2b8','#ffe59a','#fff8d6'],base+19);
    return;
  }
  if(identity==='skate'){
    const ramp=(x:number,y:number,reverse=false)=>{
      const w=1.25,d=p.d-1.1,edge=reverse?x:x+w;
      const a=project({x,y},angle),b=project({x:x+w,y},angle),e=project({x:x+w,y:y+d},angle),f=project({x,y:y+d},angle);
      const points=[a,b,e,f].map((v,i)=>({x:v.x,y:v.y-base-([x,x+w,x+w,x][i]===edge?21:0)}));
      poly(shadow,[a,b,e,f].map(v=>({x:v.x,y:v.y-base})), '#236a91');
      const g=new Graphics();c.addChild(g);poly(g,points,'#f7d393');
      g.poly(points.flatMap(v=>[v.x,v.y]),true).stroke({color:'#fff0c9',width:2});
    };
    ramp(p.x+.55,p.y+.55);ramp(p.x+p.w-1.8,p.y+.55,true);
    const rail=new Graphics();c.addChild(rail);
    const a=project({x:p.x+p.w*.43,y:p.y+.7},angle),b=project({x:p.x+p.w*.57,y:p.y+p.d-.7},angle);
    rail.moveTo(a.x,a.y-base).lineTo(a.x,a.y-base-12).lineTo(b.x,b.y-base-12).lineTo(b.x,b.y-base).stroke({color:'#2c4c66',width:4});return;
  }
  if(identity==='wrestling'){
    const ring=new Graphics();c.addChild(ring);ring.ellipse(q.x,q.y-base,57,28).fill('#ecc080').ellipse(q.x,q.y-base,39,20).stroke({color:'#fff4cf',width:3});
    const corners=[[p.x+.8,p.y+.8],[p.x+p.w-.8,p.y+.8],[p.x+p.w-.8,p.y+p.d-.8],[p.x+.8,p.y+p.d-.8]];
    for(const [x,y] of corners)box(c,x,y,.15,.15,base+25,[C.yellow,C.coral,'#cd5e4d'],base);
    for(const z of [10,20])ring.poly(corners.flatMap(([x,y])=>{const a=project({x,y},angle);return[a.x,a.y-base-z]}),true).stroke({color:C.cream,width:2});return;
  }
  if(identity==='garden'){
    for(const dx of [.6,p.w/2+.3])for(const dy of [.6,p.d/2+.3]){
      const w=p.w/2-.9,d=p.d/2-.9;
      box(c,p.x+dx,p.y+dy,w,d,base+12,['#815f40','#b88248','#e5ad68'],base);
      const a=project({x:p.x+dx+w/2,y:p.y+dy+d/2},angle),leaves=new Graphics();c.addChild(leaves);
      leaves.ellipse(a.x,a.y-base-18,20,10).fill('#2ca973').circle(a.x-7,a.y-base-23,10).fill('#66d484').circle(a.x+8,a.y-base-28,11).fill('#91e394');
    }return;
  }
  if(identity==='sofa'){
    const x=p.x+.6,y=p.y+p.d/2-.9,w=p.w-1.2,d=1.8;
    for(const dx of [.2,w-.4])for(const dy of [.15,d-.35])box(c,x+dx,y+dy,.2,.2,base+8,['#3d5363','#243d53','#345068'],base);
    box(c,x,y,w,d,base+21,['#ffb393','#b94c50','#e36b66'],base+8);
    box(c,x,y,w,.38,base+43,['#ffb7a0','#ca5759','#f18679'],base+17);
    for(const dx of [.36,w/2+.05])box(c,x+dx,y+.42,w/2-.43,d-.6,base+26,['#ffc1a3','#df7b72','#ffab8b'],base+21);
    for(const dx of [0,w-.36])box(c,x+dx,y,.36,d,base+34,['#ffb7a0','#ca5759','#f18679'],base+16);
    return;
  }
  if(identity==='coffee'||identity==='plate'||identity==='juice'){
    for(const [x,y] of [[p.x+.65,p.y+.65],[p.x+p.w-1.4,p.y+p.d-1.3]]){
      box(c,x+.3,y+.3,.16,.16,base+14,['#486875','#284b61','#36596d'],base);
      box(c,x,y,.75,.75,base+16,[C.cream,'#d5bc89','#f1d5a0'],base+13);
      for(const dx of [-.4,.9]){
        box(c,x+dx,y+.15,.3,.4,base+9,[p.color,'#35596b','#51798a'],base);
        box(c,x+dx,y+.15,.08,.4,base+20,[C.cream,'#35596b','#51798a'],base+8);
      }
    }
  }
  // A low plinth gives each sculptural sign weight and a cast shadow on the roof.
  box(c,p.x+p.w/2-.65,p.y+p.d/2-.5,1.3,1,base+6,['#fff2cf','#bda578','#dfc393'],base);
  const sculpture=new Container(),g=new Graphics();sculpture.position.set(q.x,q.y-base-7);sculpture.addChild(g);c.addChild(sculpture);
  drawBusinessSymbol(g,identity,p.color);
}

/** Projected storefronts show display windows, workshop bays or a stage curtain. */
export function businessFrontage(c:Container,p:Place,h:number,angle:number,tools:LandmarkTools) {
  const identity=businessIdentity(p.id);if(!identity)return;
  // An empty Graphics contributes the origin to Pixi bounds, causing unrelated
  // buildings to fade or remain visible across the entire map.
  if(!['car','theatre','film','sofa','fashion','fish','produce','basket','book','pottery','palette','parcel'].includes(identity))return;
  const g=new Graphics();c.addChild(g);
  const corners=[{x:p.x,y:p.y},{x:p.x+p.w,y:p.y},{x:p.x+p.w,y:p.y+p.d},{x:p.x,y:p.y+p.d}];
  const center=project({x:p.x+p.w/2,y:p.y+p.d/2},angle);
  for(let i=0;i<4;i++){
    const a=corners[i],b=corners[(i+1)%4],pa=project(a,angle),pb=project(b,angle);
    if((pa.y+pb.y)/2<center.y-.1)continue;
    const face=(u:number,v:number,z:number,top:number,color:string)=>{
      const x=project({x:a.x+(b.x-a.x)*u,y:a.y+(b.y-a.y)*u},angle),y=project({x:a.x+(b.x-a.x)*v,y:a.y+(b.y-a.y)*v},angle);
      tools.poly(g,[{x:x.x,y:x.y-z},{x:y.x,y:y.y-z},{x:y.x,y:y.y-top},{x:x.x,y:x.y-top}],color);
    };
    if(identity==='car'){
      for(const start of [.06,.53]){
        face(start,start+.40,8,61,'#fff0c9');face(start+.025,start+.375,8,57,'#203d55');
        face(start+.035,start+.365,39,55,'#6b91a6');
        for(const z of [43,48,53])face(start+.035,start+.365,z,z+1,'#c2dfe2');
        face(start+.055,start+.345,18,25,'#ecaa3f');face(start+.12,start+.28,25,33,'#62c9da');
      }
    }else if(identity==='theatre'||identity==='film'){
      face(.12,.88,8,Math.min(66,h-12),'#27374f');face(.13,.30,8,Math.min(66,h-12),'#d7547b');face(.70,.87,8,Math.min(66,h-12),'#d7547b');
      face(.08,.92,Math.min(66,h-12),Math.min(74,h-4),C.yellow);
      for(let j=0;j<9;j++)face(.12+j*.09,.145+j*.09,Math.min(68,h-10),Math.min(71,h-7),C.cream);
    }else if(['sofa','fashion','fish','produce','basket','book','pottery','palette','parcel'].includes(identity)){
      face(.07,.93,11,36,'#b9e8e3');face(.07,.93,10,13,C.cream);
      for(let j=0;j<4;j++){
        const u=.12+j*.20;
        face(u,u+.13,14,identity==='book'?30:25,[C.coral,C.yellow,C.green,C.blue][j]);
        if(identity==='fashion')face(u+.035,u+.095,25,32,C.cream);
      }
    }
  }
}
