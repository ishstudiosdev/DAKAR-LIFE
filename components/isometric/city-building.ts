import { Container, Graphics, Text } from 'pixi.js';
import { project, type Footprint, type Place, type Point } from '@/lib/isometric-world';
import { businessIdentity } from '@/lib/business-identity';
import { businessFrontage, businessLandmark } from './business-landmarks';
import { marketFootprints, palaisFootprints, theatreFootprints } from '@/lib/measured-landmarks';

type Tools = {
  box:(parent:Container,x:number,y:number,w:number,d:number,h:number,colors:string[],base?:number)=>unknown;
  poly:(g:Graphics,points:Point[],color:string,alpha?:number)=>unknown;
  glow:(g:Graphics)=>void;
};
const tint=(hex:string,f:number)=>'#'+[16,8,0].map(s=>Math.min(255,Math.round((parseInt(hex.slice(1),16)>>s&255)*f)).toString(16).padStart(2,'0')).join('');
const pastel=(hex:string)=>'#'+[16,8,0].map(s=>Math.round((parseInt(hex.slice(1),16)>>s&255)*.28+255*.72).toString(16).padStart(2,'0')).join('');

function measuredLandmark(c:Container,place:Place,angle:number,tools:Tools):number|undefined {
  const {box,poly}=tools;
  const q=(x:number,y:number,z=0)=>{const p=project({x,y},angle);return{x:p.x,y:p.y-z};};
  if(place.id==='grand-theatre') {
    const r=place,f=theatreFootprints(r),h=124;
    box(c,f.podium.x,f.podium.y,f.podium.w,f.podium.d,8,['#fff0d2','#bb9c9c','#ddbaa2']);
    box(c,f.hall.x,f.hall.y,f.hall.w,f.hall.d,98,['#f9dcbd','#b985a4','#d9a4ba'],8);
    box(c,f.auditorium.x,f.auditorium.y,f.auditorium.w,f.auditorium.d,h,['#b474b5','#794f95','#a265a5'],98);
    const roof=new Graphics();c.addChild(roof);
    const center=q(r.x+r.w*.53,r.y+r.d*.37,h+9);
    roof.ellipse(center.x,center.y,Math.min(r.w,r.d)*15,23).fill('#d292a5').stroke({color:'#ffe1aa',width:4});
    for(let i=1;i<6;i++){
      const x=f.auditorium.x+f.auditorium.w*i/6;
      const a=q(x,f.auditorium.y+.18,h+2),b=q(x,f.auditorium.y+f.auditorium.d-.18,h+2);
      roof.moveTo(a.x,a.y).lineTo(b.x,b.y).stroke({color:'#f5c878',width:2});
    }
    box(c,f.canopy.x,f.canopy.y,f.canopy.w,f.canopy.d,75,['#ffdfa8','#98729d','#cb91ac'],67);
    for(const column of f.columns)box(c,column.x,column.y,column.w,column.d,72,['#fff0ce','#b9949a','#d9b5ae'],8);
    const front=new Graphics();c.addChild(front);
    for(let i=0;i<6;i++){
      const xa=r.x+1.9+i*(r.w-3.8)/6;
      const a=q(xa,r.y+r.d-1.48),b=q(xa+.64,r.y+r.d-1.48);
      poly(front,[{x:a.x,y:a.y-11},{x:b.x,y:b.y-11},{x:b.x,y:b.y-59},{x:a.x,y:a.y-59}],'#356b80');
      front.moveTo(a.x,a.y-11).lineTo(a.x,a.y-59).lineTo(b.x,b.y-59).lineTo(b.x,b.y-11)
        .stroke({color:'#f8d698',width:3});
      const lamp=q(xa+.32,r.y+r.d-1.48,51);
      front.circle(lamp.x,lamp.y,2.5).fill('#ffe6ac');
    }
    box(c,f.steps.x,f.steps.y,f.steps.w,f.steps.d,3,['#fff0d7','#baa998','#ddc6b0']);
    businessLandmark(c,place,h,angle,tools);
    return h;
  }
  if(place.id==='sandaga-market') {
    const r=place,f=marketFootprints(r),h=88;
    box(c,f.plinth.x,f.plinth.y,f.plinth.w,f.plinth.d,7,['#fff0cc','#b98762','#e2b881']);
    box(c,f.hall.x,f.hall.y,f.hall.w,f.hall.d,h,['#ffdba1','#bd684d','#e27a50'],7);
    box(c,f.roof.x,f.roof.y,f.roof.w,f.roof.d,h+6,['#fff1cb','#ca8c59','#eeb76e'],h);
    for(let i=0;i<8;i++){
      const x=f.roof.x+i*f.roof.w/8;
      box(c,x,f.roof.y,f.roof.w/8,f.roof.d,h+8,[i%2?'#ffe29a':'#eea05a','#ac7154','#d9824d'],h+6);
    }
    box(c,f.arcade.x,f.arcade.y,f.arcade.w,f.arcade.d,46,['#ffc558','#9c544a','#d8784b'],39);
    const frontage=new Graphics();c.addChild(frontage);
    for(let i=0;i<6;i++){
      const x=r.x+.8+i*(r.w-1.6)/6,a=q(x,r.y+r.d-1.22),b=q(x+.65,r.y+r.d-1.22);
      poly(frontage,[{x:a.x,y:a.y-8},{x:b.x,y:b.y-8},{x:b.x,y:b.y-38},{x:a.x,y:a.y-38}],i%2?'#267d83':'#265d6a');
      frontage.moveTo(a.x,a.y-39).lineTo(b.x,b.y-39).stroke({color:'#ffe5aa',width:2});
    }
    for(const [i,stall] of f.stalls.entries()){
      const col=['#ff795b','#ffbc45','#20bda4','#a16ed6'][i];
      box(c,stall.x,stall.y,stall.w,stall.d,12,['#f9dfb3','#a5724e','#d49a61']);
      box(c,stall.x,stall.y,stall.w,stall.d,16,[col,tint(col,.68),tint(col,.83)],12);
    }
    businessLandmark(c,place,h,angle,tools);
    return h;
  }
  if(place.id==='city-hall') {
    const r=place,f=palaisFootprints(r),h=106;
    box(c,f.plinth.x,f.plinth.y,f.plinth.w,f.plinth.d,7,['#fff2d6','#b7a487','#e0caa7']);
    box(c,f.body.x,f.body.y,f.body.w,f.body.d,99,['#f9ebd2','#c7b69a','#e6d1ae'],7);
    box(c,f.roof.x,f.roof.y,f.roof.w,f.roof.d,h,['#d9c69b','#ad997c','#cbb389'],99);
    box(c,f.portico.x,f.portico.y,f.portico.w,f.portico.d,67,['#ffefd0','#bea982','#dfc49d'],57);
    for(const column of f.columns)box(c,column.x,column.y,column.w,column.d,65,['#fff6de','#baa888','#e1caa6'],7);
    const facade=new Graphics();c.addChild(facade);
    for(let row=0;row<2;row++)for(let i=0;i<5;i++){
      const xa=r.x+.8+i*(r.w-1.6)/5,a=q(xa,r.y+r.d-1.12),b=q(xa+.38,r.y+r.d-1.12);
      const z=24+row*34;
      poly(facade,[{x:a.x,y:a.y-z},{x:b.x,y:b.y-z},{x:b.x,y:b.y-z-22},{x:a.x,y:a.y-z-22}],'#377f91');
      facade.moveTo(a.x,a.y-z).lineTo(a.x,a.y-z-22).lineTo(b.x,b.y-z-22).lineTo(b.x,b.y-z)
        .stroke({color:'#fff0cd',width:2});
    }
    box(c,f.steps.x,f.steps.y,f.steps.w,f.steps.d,3,['#fff4de','#b8aa93','#e0ceb3']);
    businessLandmark(c,place,h,angle,tools);
    return h;
  }
}

/** Retained vector geometry: generated once per camera rotation, never per frame. */
export function cityBuilding(c:Container,r:Footprint,h:number,color:string,angle:number,tools:Tools,style:Place['architecture']='terrace') {
  const {box,poly}=tools;
  const place='id' in r?r as Place:undefined;
  if(place && measuredLandmark(c,place,angle,tools)!==undefined)return;
  const identity=place?businessIdentity(place.id):undefined;
  if(identity==='car'||identity==='garden')style='terrace';
  const roof=style==='market'?'#ffdf8b':pastel(color);
  const ink=new Graphics(); c.addChild(ink);
  const corners=[{x:r.x,y:r.y},{x:r.x+r.w,y:r.y},{x:r.x+r.w,y:r.y+r.d},{x:r.x,y:r.y+r.d}];
  const p=corners.map(v=>project(v,angle));
  poly(ink,p.map(v=>({x:v.x+16,y:v.y+10})), '#25476a',.16);
  box(c,r.x-.10,r.y-.10,r.w+.2,r.d+.2,7,['#fff1d1','#bca57c','#d6be92']);
  box(c,r.x,r.y,r.w,r.d,h,[roof,tint(color,.78),color],7);
  if(style==='arena') {
    // An open court, with tiered spectator stands instead of a solid roof.
    box(c,r.x+.22,r.y+.22,r.w-.44,r.d-.44,h+1,['#f5cc83','#dca667','#eab574'],h-4);
    box(c,r.x+.8,r.y+.8,r.w-1.6,r.d-1.6,h+2,[r.w<7?'#55b7d0':'#e5ae69',color,color],h+1);
    const court=new Graphics();c.addChild(court);
    for(const t of [.25,.5,.75]) {
      const a=project({x:r.x+.8,y:r.y+r.d*t},angle), b=project({x:r.x+r.w-.8,y:r.y+r.d*t},angle);
      court.moveTo(a.x,a.y-h-3).lineTo(b.x,b.y-h-3).stroke({color:'#fff0c5',width:2});
    }
    const q=project({x:r.x+r.w/2,y:r.y+r.d/2},angle);
    const lines=new Graphics();c.addChild(lines);
    lines.ellipse(q.x,q.y-h-4,18,9).stroke({color:'#fff2cc',width:2});
    if(place)businessLandmark(c,place,h,angle,tools);
    return;
  }
  const rows=identity==='car'||identity==='theatre'||identity==='film'?0:Math.max(1,Math.ceil((h-12)/37));
  const lit=new Graphics();tools.glow(lit);
  const detail=new Graphics();c.addChild(detail);
  const center=project({x:r.x+r.w/2,y:r.y+r.d/2},angle);
  for(let edge=0;edge<4;edge++) {
    const a=corners[edge],b=corners[(edge+1)%4],pa=p[edge],pb=p[(edge+1)%4];
    if((pa.y+pb.y)/2<center.y-.1)continue;
    const length=Math.abs(b.x-a.x)+Math.abs(b.y-a.y);
    const face=(u:number,v:number,z:number,z2:number,fill:string,g=detail)=> {
      const q=project({x:a.x+(b.x-a.x)*u,y:a.y+(b.y-a.y)*u},angle);
      const s=project({x:a.x+(b.x-a.x)*v,y:a.y+(b.y-a.y)*v},angle);
      poly(g,[{x:q.x,y:q.y-z},{x:s.x,y:s.y-z},{x:s.x,y:s.y-z2},{x:q.x,y:q.y-z2}],fill);
    };
    // Continuous plinth, cornice and floor bands give each wall real depth.
    face(0,1,8,13,tint(color,.67));
    for(let row=0;row<rows;row++) {
      const bottom=18+row*37,top=Math.min(h-10,bottom+24);
      if(top-bottom<10)continue;
      if(row)face(0,1,bottom-6,bottom-2,style==='glass'?'#d6f4ef':'#fff0ca');
      for(let i=0;i<Math.floor(length);i++) {
        const u=(i+.22)/length,v=(i+.78)/length;
        face(u-.025,v+.025,bottom-2,top+2,style==='glass'?'#d1eee9':'#fff1d3');
        face(u,v,bottom,top,style==='glass'?'#238da8':'#285a78');
        face(u,v-.1,bottom+3,top-2,style==='glass'?'#6bd7e3':'#69b7c5');
        face(u+.04,u+.12,bottom+5,top-3,'#b4edf0');
        if((i+row+r.x)%3!==0)face(u,v,bottom,top,'#ffd98a',lit);
        if(row&&style==='terrace') {
          face(u-.08,v+.08,bottom-6,bottom-3,'#fff1d2');
          face(u-.08,v+.08,bottom-3,bottom+5,tint(color,.62));
          if(i%2===0)face(u-.04,u+.23,bottom+4,bottom+10,'#38a678');
        }
      }
    }
    face(.39,.61,8,37,'#244a65');
    face(.42,.57,10,34,'#6bc7d2');
    face(0,1,h-7,h,'#fff0c8');
    // Shop fascia is part of the wall, not a floating billboard.
    if(style!=='glass') face(.05,.95,39,49,tint(color,.68));
  }
  if(style==='market') {
    // Sawtooth canopy strips evoke Dakar's covered markets.
    for(let i=0;i<r.w;i++)box(c,r.x+i,r.y-.12,1,r.d+.24,h+13,[i%2?'#fff0c5':color,tint(color,.75),color],h);
  } else {
    box(c,r.x-.16,r.y-.16,r.w+.32,r.d+.32,h+5,[roof,tint(color,.66),tint(color,.83)],h);
    // Recessed terraces, rooftop planters, pergolas, and solar panels.
    box(c,r.x+.35,r.y+.35,r.w-.7,r.d-.7,h+7,[tint(roof,.90),roof,roof],h+5);
    if(style==='glass'&&!identity) {
      box(c,r.x+.7,r.y+.6,r.w*.48,r.d*.5,h+26,['#d1f0e7',tint(color,.75),color],h+7);
      for(let i=0;i<3;i++)box(c,r.x+.6+i*.65,r.y+r.d-1.3,.5,.7,h+11,['#316b9a','#244b72','#548ec1'],h+7);
    } else if(style==='civic') {
      if(!identity)box(c,r.x+r.w*.25,r.y+r.d*.23,r.w*.5,r.d*.45,h+22,['#ffe5a0',tint(color,.8),color],h+7);
      for(let i=0;i<Math.floor(r.w);i+=2)box(c,r.x+i+.12,r.y+r.d-.2,.22,.22,h-5,['#fff3cc','#e7cfa9','#fff0cd'],7);
    } else if(style==='pavilion') {
      // A raised ridge and two roof planes break the flat-roof silhouette.
      const cap=new Graphics();c.addChild(cap);
      const v=(x:number,y:number,z:number)=>{const p=project({x,y},angle);return {x:p.x,y:p.y-z};};
      const a=v(r.x-.15,r.y-.15,h+8),b=v(r.x+r.w+.15,r.y-.15,h+8),
        e=v(r.x-.15,r.y+r.d+.15,h+8),f=v(r.x+r.w+.15,r.y+r.d+.15,h+8),
        ridgeA=v(r.x-.15,r.y+r.d/2,h+30),ridgeB=v(r.x+r.w+.15,r.y+r.d/2,h+30);
      const planes=[{points:[a,b,ridgeB,ridgeA],fill:tint(color,1.12)},
        {points:[ridgeA,ridgeB,f,e],fill:tint(color,.87)},
        {points:[a,ridgeA,e],fill:roof},{points:[b,f,ridgeB],fill:roof}];
      planes.sort((a,b)=>a.points.reduce((s,p)=>s+p.y,0)/a.points.length-b.points.reduce((s,p)=>s+p.y,0)/b.points.length);
      for(const face of planes)poly(cap,face.points,face.fill);
      cap.moveTo(ridgeA.x,ridgeA.y).lineTo(ridgeB.x,ridgeB.y).stroke({color:roof,width:3});
    } else if(!identity) {
      for(const [x,y] of [[r.x+.6,r.y+.55],[r.x+r.w-1.7,r.y+r.d-1.2]]){
        box(c,x,y,1.1,.65,h+15,['#38b77b','#bd8959','#ebbe84'],h+7);
        const q=project({x:x+.55,y:y+.32},angle),leaves=new Graphics();c.addChild(leaves);
        leaves.circle(q.x-7,q.y-h-17,7).fill('#27a977').circle(q.x+5,q.y-h-19,8).fill('#53c985').circle(q.x,q.y-h-23,6).fill('#85df9d');
      }
      if(style==='terrace') {
        const x=r.x+.6,y=r.y+r.d*.4;
        for(const [dx,dy] of [[0,0],[1.25,0],[0,r.d*.35],[1.25,r.d*.35]])box(c,x+dx,y+dy,.12,.12,h+27,['#fff1cf','#c7a777','#efd5aa'],h+7);
        for(let i=0;i<4;i++)box(c,x+i*.42,y-.08,.15,r.d*.35+.24,h+29,['#fff1cf','#c7a777','#efd5aa'],h+25);
        // Rooftop café table and a bright umbrella opposite the pergola.
        const q=project({x:r.x+r.w*.7,y:r.y+r.d*.45},angle),umbrella=new Graphics();c.addChild(umbrella);
        umbrella.ellipse(q.x+4,q.y-h-7,16,7).fill({color:'#244c66',alpha:.16});
        umbrella.moveTo(q.x,q.y-h-7).lineTo(q.x,q.y-h-33).stroke({color:'#fff2d5',width:2});
        umbrella.ellipse(q.x,q.y-h-34,17,8).fill(color);
        umbrella.ellipse(q.x-4,q.y-h-36,8,4).fill({color:'#fff1d0',alpha:.7});
      }
    }
  }
  // A striped entrance awning, with a lighter edge and shaded underside.
  if(style!=='glass'&&style!=='civic'&&identity!=='car') {
    for(let i=0;i<r.w;i++)box(c,r.x+i,r.y+r.d-.1,1,.8,40,[i%2?'#fff1d0':color,tint(color,.58),i%2?'#fff1d0':tint(color,.84)],34);
  }
  if(place){businessFrontage(c,place,h,angle,tools);businessLandmark(c,place,h,angle,tools);}
}

export function cityShopSign(c:Container,name:string,x:number,y:number,color:string) {
  const text=new Text({text:name,style:{fontFamily:'Arial',fontSize:12,fontWeight:'700',fill:'#183950'}});
  text.anchor.set(.5);text.position.set(x,y);
  const width=Math.max(76,text.width+20);
  const plate=new Graphics().roundRect(x-width/2,y-13,width,26,7).fill('#fff9e6').stroke({color,width:2});
  c.addChild(plate,text);
}
