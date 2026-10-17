import type { CarBody } from "./vehicle-catalog";

export type CarVertex = {u:number;v:number;z:number};
/** Keep the longest body within the existing two-tile streets at corners. */
export const STREET_CAR_SCALE = .58;
export type CarFace = {points:CarVertex[];color:string;outline?:string;side?:number;end?:number;decal?:boolean};
type Shape = {
  length:number;width:number;belt:number;roof:number;wheel:number;axles:[number,number];
  cabin:[number,number,number,number]; nose:number; tail:number;
};
// Proportions are based on real body architectures: executive saloon, Golf,
// G-Class, mid-engine wedge, double-cab pickup and rear-engine cabriolet.
export const CAR_SHAPES:Record<CarBody,Shape> = {
  sedan:{length:2.32,width:.91,belt:13,roof:25,wheel:5.2,axles:[-.72,.73],cabin:[-.76,-.43,.13,.57],nose:9,tail:12},
  hatchback:{length:1.9,width:.9,belt:13,roof:26,wheel:5.1,axles:[-.6,.6],cabin:[-.78,-.65,.08,.48],nose:10,tail:13},
  suv:{length:2.13,width:1,belt:18,roof:35,wheel:6.4,axles:[-.64,.65],cabin:[-.93,-.85,.23,.38],nose:17,tail:18},
  coupe:{length:2.23,width:1.02,belt:10,roof:20,wheel:5.8,axles:[-.68,.7],cabin:[-.68,-.39,-.02,.55],nose:5.5,tail:12},
  pickup:{length:2.53,width:1.02,belt:17,roof:32,wheel:6.1,axles:[-.82,.79],cabin:[-.4,-.33,.19,.55],nose:14,tail:16},
  roadster:{length:2.08,width:.98,belt:12,roof:24,wheel:5.6,axles:[-.66,.66],cabin:[-.46,-.26,.02,.4],nose:8.5,tail:13},
};
const P=(u:number,v:number,z:number):CarVertex=>({u,v,z});
const mix=(a:number,b:number,t:number)=>a+(b-a)*t;
const color=(hex:string,f:number)=>'#'+[1,3,5].map(i=>Math.max(0,Math.min(255,Math.round(parseInt(hex.slice(i,i+2),16)*f))).toString(16).padStart(2,'0')).join('');
const cache=new Map<string,readonly CarFace[]>();

/** Sculpted, cached mesh shared by road traffic and the dealership viewer. */
export function carMesh(body:CarBody,paint:string):readonly CarFace[]{
  const key=body+paint;if(cache.has(key))return cache.get(key)!;
  const s=CAR_SHAPES[body],L=s.length,W=s.width/2;
  const faces:CarFace[]=[];
  let visibleSide:number|undefined,visibleEnd:number|undefined,decal=false;
  const face=(points:CarVertex[],fill:string,outline?:string)=>faces.push({points,color:fill,outline,side:visibleSide,end:visibleEnd,decal});
  const quad=(a:CarVertex,b:CarVertex,c:CarVertex,d:CarVertex,fill:string,outline?:string)=>face([a,b,c,d],fill,outline);
  const strip=(a:CarVertex,b:CarVertex,width:number,fill:string)=>{
    const du=b.u-a.u,dv=b.v-a.v,dz=(b.z-a.z)/32,len=Math.hypot(du,dv,dz)||1;
    const v=Math.abs(du)+Math.abs(dv)>.001?P(-dv/len*width,du/len*width,0):P(width,0,0);
    quad(P(a.u-v.u,a.v-v.v,a.z-v.z),P(b.u-v.u,b.v-v.v,b.z-v.z),P(b.u+v.u,b.v+v.v,b.z+v.z),P(a.u+v.u,a.v+v.v,a.z+v.z),fill);
  };
  const box=(u:number,v:number,l:number,w:number,z:number,h:number,fill:string)=>{
    const a=[P(u,v,z),P(u+l,v,z),P(u+l,v+w,z),P(u,v+w,z)];const b=a.map(p=>P(p.u,p.v,h));
    for(let i=0;i<4;i++)quad(a[i],a[(i+1)%4],b[(i+1)%4],b[i],color(fill,i%2?.75:.88));
    face(b,fill);
  };
  const endWidth=(u:number)=>{
    const t=Math.abs(u)/(L/2);
    const narrow=body==='suv'?.015:body==='coupe'?.16:body==='roadster'?.19:.13;
    return W*(1-narrow*Math.pow(t,5));
  };
  const top=(u:number)=>{
    const end=u<0?s.tail:s.nose;
    return mix(s.belt,end,Math.pow(Math.abs(u)/(L/2),3));
  };
  const fender=(u:number)=>Math.max(...s.axles.map(x=>Math.exp(-Math.pow((u-x)/.23,2))))*(body==='roadster'?3:body==='coupe'?2:1);
  const low=(u:number)=>{
    let z=body==='suv'||body==='pickup'?6:3;
    for(const x of s.axles){const dx=(u-x)*32,r=s.wheel+1.1;if(Math.abs(dx)<r)z=Math.max(z,s.wheel+1+Math.sqrt(r*r-dx*dx));}
    return z;
  };
  // Compound-curved shell: dozens of small panels, actual wheel-arch openings.
  const steps=48;
  for(let i=0;i<steps;i++){
    const a=-L/2+i/steps*L,b=-L/2+(i+1)/steps*L;
    for(const side of [-1,1]){
      const wa=endWidth(a),wb=endWidth(b),za=top(a)+fender(a),zb=top(b)+fender(b);
      const alow=low(a),blow=low(b);
      quad(P(a,side*wa,alow),P(b,side*wb,blow),P(b,side*wb,Math.max(zb-2,blow)),P(a,side*wa,Math.max(za-2,alow)),color(paint,side<0?.76:.88));
      quad(P(a,side*wa,Math.max(za-2,alow)),P(b,side*wb,Math.max(zb-2,blow)),P(b,side*wb*.88,Math.max(zb,blow)),P(a,side*wa*.88,Math.max(za,alow)),color(paint,1.03));
      // Hood/deck panels are left open over a convertible cockpit or pickup bed.
      const open=body==='roadster'&&a>-.52&&b<.31 || body==='pickup'&&b<-.45;
      if(!open)quad(P(a,side*wa*.88,Math.max(za,alow)),P(b,side*wb*.88,Math.max(zb,blow)),P(b,0,top(b)+1.6),P(a,0,top(a)+1.6),color(paint,side<0?1.09:1.16));
    }
  }
  // Rounded ends use a bevel below the bonnet rather than a rectangular prism.
  for(const end of [-1,1]){
    const u=end*L/2,w=endWidth(u),z=top(u);
    face([P(u,-w,4),P(u,w,4),P(u,w,z-2),P(u,w*.88,z),P(u,0,z+1.6),P(u,-w*.88,z),P(u,-w,z-2)],color(paint,end>0?.92:.7));
    box(u-.01,-w*.9,.025,w*1.8,3,5,body==='coupe'?'#222b2d':'#626967');
  }
  // Side windows are trapezoids within a raked, rounded roof shell.
  const [baseBack,roofBack,roofFront,baseFront]=s.cabin;
  const roofWidth=W*(body==='suv'?.91:body==='coupe'?.67:.76);
  const windowWidth=W*.88;
  const glass='#355360';
  if(body!=='roadster'){
    const rings=[
      {u:baseBack,z:s.belt+1,w:windowWidth},
      {u:mix(baseBack,roofBack,.52),z:mix(s.belt,s.roof,.65),w:mix(windowWidth,roofWidth,.55)},
      {u:roofBack,z:s.roof-.8,w:roofWidth},
      {u:mix(roofBack,roofFront,.5),z:s.roof+.2,w:roofWidth*.98},
      {u:roofFront,z:s.roof-.7,w:roofWidth},
      {u:mix(roofFront,baseFront,.6),z:mix(s.roof,s.belt,.55),w:mix(roofWidth,windowWidth,.6)},
      {u:baseFront,z:s.belt+1,w:windowWidth},
    ];
    for(let i=0;i<rings.length-1;i++){
      const a=rings[i],b=rings[i+1];
      const windshield=i>=4,rear=i<2;
      // Separate roof and glass contours, no vertical glass cube.
      for(const side of [-1,1]){
        quad(P(a.u,side*a.w,s.belt+1),P(b.u,side*b.w,s.belt+1),P(b.u,side*b.w,b.z),P(a.u,side*a.w,a.z),glass,'#53646a');
        for(let j=0;j<5;j++){
          const va=side*a.w*j/5,vb=side*a.w*(j+1)/5,vc=side*b.w*j/5,vd=side*b.w*(j+1)/5;
          const crown=(t:number)=>Math.cos(t*Math.PI/2)*1.2;
          quad(P(a.u,va,a.z+crown(j/5)),P(b.u,vc,b.z+crown(j/5)),P(b.u,vd,b.z+crown((j+1)/5)),P(a.u,vb,a.z+crown((j+1)/5)),windshield||rear?color('#547986',1+j*.025):color(paint,1.08+j*.012));
        }
      }
    }
    for(const side of [-1,1]){
      const v=side*(windowWidth+.008),vr=side*(roofWidth+.008);
      face([P(baseBack+.035,v,s.belt+1.3),P(roofBack+.03,vr,s.roof-.5),P(roofBack+.095,vr,s.roof-.5),P(baseBack+.11,v,s.belt+1.3)],paint);
      face([P(baseFront-.025,v,s.belt+1.3),P(roofFront-.015,vr,s.roof-.5),P(roofFront-.07,vr,s.roof-.5),P(baseFront-.09,v,s.belt+1.3)],paint);
      if(body!=='coupe'){
        const pillar=body==='pickup'?-.02:body==='suv'?-.3:-.16;
        face([P(pillar-.025,v,s.belt+1),P(pillar+.025,v,s.belt+1),P(pillar+.025,vr,s.roof+.1),P(pillar-.025,vr,s.roof+.1)],'#202d30');
      }
      // Bright trim and a body-colored mirror attached near the A pillar.
      strip(P(baseBack,v,s.belt+1),P(baseFront,v,s.belt+1),.012,body==='sedan'?'#c5d0d0':'#27383b');
      box(baseFront-.09,side>0?W*.9:-W*1.19,.14,W*.29,s.belt+1,s.belt+3,paint);
    }
  }else{
    // Open 911-like cockpit: sunk floor, two leather buckets, swept windshield.
    box(-.56,-W*.89,.95,W*1.78,7,8,'#212d2e');
    for(const side of [-1,1])quad(P(-.54,side*W*.8,8),P(.33,side*W*.8,8),P(.33,side*W*.8,13),P(-.54,side*W*.8,13),'#293c3e');
    quad(P(-.54,-W*.8,8),P(-.54,W*.8,8),P(-.54,W*.8,13),P(-.54,-W*.8,13),'#293c3e');
    for(const side of [-1,1]){
      const v=side*W*.43;
      box(-.35,v-.1,.24,.2,8,10,'#ad7751');
      face([P(-.4,v-.11,9),P(-.4,v+.11,9),P(-.33,v+.09,18),P(-.33,v-.09,18)],'#b88760');
      box(-.35,v-.06,.07,.12,17,20,'#bb8a63');
      face([P(.32,side*W*.88,13),P(.04,side*W*.72,23),P(.08,side*W*.72,23),P(.36,side*W*.88,13)],paint);
    }
    face([P(.34,-W*.86,13),P(.34,W*.86,13),P(.06,W*.71,23),P(.06,-W*.71,23)],'#638b98','#d1d7ce');
    strip(P(.06,-W*.73,23.2),P(.06,W*.73,23.2),.018,'#d1d7ce');
    // Curving rear haunches and rear-engine cooling slats.
    for(let i=0;i<7;i++)strip(P(-.83+i*.035,-W*.4,top(-.83+i*.035)+1.8),P(-.83+i*.035,W*.4,top(-.83+i*.035)+1.8),.008,'#2e4345');
  }
  if(body==='pickup'){
    box(-L/2+.035,-W*.91,.9,W*1.82,8,9,'#263837');
    for(const side of [-1,1])quad(P(-L/2+.07,side*W*.8,9),P(-.38,side*W*.8,9),P(-.38,side*W*.8,17),P(-L/2+.07,side*W*.8,17),'#344c43');
    quad(P(-.38,-W*.8,9),P(-.38,W*.8,9),P(-.38,W*.8,17),P(-.38,-W*.8,17),'#344c43');
    for(const side of [-1,1])box(-L/2+.045,side>0?W*.8:-W*.98,.79,W*.18,14,18,paint);
    box(-L/2+.02,-W*.9,.06,W*1.8,9,17,paint);
    for(let i=0;i<5;i++)box(-L/2+.12,-W*.65+i*W*.32,.62,.012,9,9.3,'#53615a');
  }
  // Door shut lines and handles; these follow the side shell below the glass.
  for(const side of [-1,1]){
    visibleSide=side;
    const v=side*(W+.006);
    for(const u of body==='coupe'||body==='roadster'?[-.4,.42]:[-.57,-.12,.46]){
      face([P(u,v,Math.max(low(u)+.3,5)),P(u+.012,v,Math.max(low(u)+.3,5)),P(u+.012,v,s.belt-.9),P(u,v,s.belt-.9)],color(paint,.55));
    }
    for(const u of body==='coupe'||body==='roadster'?[-.2]:[-.39,.18])box(u,v,.11,.008,s.belt-2.1,s.belt-1.4,body==='sedan'?'#ced3ce':color(paint,.72));
    if(body==='coupe'){
      face([P(-.52,v,6),P(-.4,v,12),P(-.1,v,9)],'#192e32');
      face([P(-.48,v,5),P(-.12,v,7),P(.46,v,4.2),P(.43,v,3)],'#253337');
    }
    if(body==='suv')box(-.44,side>0?W:-W-.065,.88,.065,5,6,'#737b77');
  }
  visibleSide=undefined;
  // Wheels are genuine 24-sided tires with machined rims, spokes and arches.
  for(const u of s.axles)for(const side of [-1,1]){
    visibleSide=undefined;
    const v=side*(W+.018),r=s.wheel,cz=r+1;
    const ring=(radius:number,offset:number)=>Array.from({length:24},(_,i)=>P(u+Math.cos(i*Math.PI/12)*radius/32,v+side*offset,cz+Math.sin(i*Math.PI/12)*radius));
    const outer=ring(r,0),inner=ring(r,-.13);
    for(let i=0;i<24;i++)quad(outer[i],inner[i],inner[(i+1)%24],outer[(i+1)%24],i<12?'#20272a':'#12191c');
    face(inner,'#151e22');
    visibleSide=side;
    face(outer,'#151e22');face(ring(r*.76,.004),'#a9b4b9');face(ring(r*.63,.008),'#27343a');
    const spokes=body==='sedan'?10:body==='coupe'?5:body==='roadster'?10:6;
    for(let i=0;i<spokes;i++){
      const a=i*Math.PI*2/spokes;
      face([P(u+Math.cos(a-.1)*r*.22/32,v+side*.012,cz+Math.sin(a-.1)*r*.22),P(u+Math.cos(a-.07)*r*.7/32,v+side*.012,cz+Math.sin(a-.07)*r*.7),P(u+Math.cos(a+.09)*r*.7/32,v+side*.012,cz+Math.sin(a+.09)*r*.7),P(u+Math.cos(a+.1)*r*.22/32,v+side*.012,cz+Math.sin(a+.1)*r*.22)],'#d3dcdd');
    }
    face(ring(r*.19,.016),'#8d9fa6');
    for(let i=0;i<18;i++){
      const a=i*Math.PI/18,b=(i+1)*Math.PI/18,rad=r+1.2;
      quad(P(u+Math.cos(a)*rad/32,v,cz+Math.sin(a)*rad),P(u+Math.cos(b)*rad/32,v,cz+Math.sin(b)*rad),P(u+Math.cos(b)*(rad+.55)/32,v,cz+Math.sin(b)*(rad+.55)),P(u+Math.cos(a)*(rad+.55)/32,v,cz+Math.sin(a)*(rad+.55)),body==='suv'||body==='pickup'?'#3b4442':color(paint,.73));
    }
  }
  visibleSide=undefined;
  // Grilles, lights and defining details are on the front/rear planes.
  const front=L/2+.013,rear=-L/2-.013,fw=endWidth(front-.013);
  const frontPatch=(points:number[][],fill:string,outline?:string)=>{
    visibleEnd=1;decal=true;face(points.map(([v,z])=>P(front,v,z)),fill,outline);visibleEnd=undefined;decal=false;
  };
  const rearPatch=(points:number[][],fill:string)=>{
    visibleEnd=-1;decal=true;face(points.map(([v,z])=>P(rear,v,z)),fill);visibleEnd=undefined;decal=false;
  };
  if(body==='sedan'){
    frontPatch([[-fw*.46,5.4],[fw*.46,5.4],[fw*.42,9],[-fw*.42,9]],'#27373c','#bfc9c9');
    for(let z=6;z<9;z+=.75)frontPatch([[-fw*.4,z],[fw*.4,z],[fw*.4,z+.18],[-fw*.4,z+.18]],'#c8d0cf');
    // Three-spoke grille medallion makes the executive family legible.
    visibleEnd=1;decal=true;
    const circle=Array.from({length:20},(_,i)=>P(front+.006,Math.cos(i*Math.PI/10)*.045,7.2+Math.sin(i*Math.PI/10)*1.45));face(circle,'#b8c4c5');
    face(Array.from({length:20},(_,i)=>P(front+.008,Math.cos(i*Math.PI/10)*.035,7.2+Math.sin(i*Math.PI/10)*1.12)),'#334348');
    for(const a of [-Math.PI/2,Math.PI/6,Math.PI*5/6])face([P(front+.012,0,7.2),P(front+.012,Math.cos(a)*.034,7.2+Math.sin(a)*1.1),P(front+.012,Math.cos(a+.13)*.034,7.2+Math.sin(a+.13)*1.1)],'#e0e5e0');
    visibleEnd=undefined;decal=false;
  }else if(body==='suv'){
    frontPatch([[-fw*.52,8],[fw*.52,8],[fw*.52,15.5],[-fw*.52,15.5]],'#1d2b2f','#9daaa8');
    for(let i=-4;i<=4;i++)frontPatch([[i*.04-.008,8.5],[i*.04+.008,8.5],[i*.04+.008,15],[i*.04-.008,15]],'#a5b0ae');
    // Rear spare wheel, visible even at the normal game zoom.
    visibleEnd=-1;decal=true;
    for(const [radius,u,fill] of [[6,rear-.07,'#202b2b'],[4.8,rear-.075,paint],[2.3,rear-.08,'#a6b4b2']] as const)
      face(Array.from({length:24},(_,i)=>P(u,Math.cos(i*Math.PI/12)*radius/32,20+Math.sin(i*Math.PI/12)*radius)),fill);
    visibleEnd=undefined;decal=false;
    for(const side of [-1,1])box(.57,side*W*.74,.12,.1,top(.57)+1,top(.57)+2.5,'#deba69');
  }else if(body==='pickup'){
    frontPatch([[-fw*.56,6.5],[fw*.56,6.5],[fw*.49,12],[-fw*.49,12]],'#243336','#a8b3b0');
    for(let z=8;z<12;z+=1.1)frontPatch([[-fw*.45,z],[fw*.45,z],[fw*.45,z+.28],[-fw*.45,z+.28]],'#9faaa7');
  }else{
    frontPatch([[-fw*.68,4],[fw*.68,4],[fw*.5,6.4],[-fw*.5,6.4]],'#203236');
    if(body==='hatchback')frontPatch([[-fw*.78,9.4],[fw*.78,9.4],[fw*.78,9.7],[-fw*.78,9.7]],'#bc3b32');
    if(body==='coupe')for(const side of [-1,1])frontPatch([[side*fw*.18,3.7],[side*fw*.84,3.7],[side*fw*.7,6.6],[side*fw*.39,6.2]],'#14262c');
  }
  for(const side of [-1,1]){
    if(body==='suv'){
      visibleEnd=1;decal=true;
      face(Array.from({length:24},(_,i)=>P(front+.009,side*fw*.74+Math.cos(i*Math.PI/12)*.071,12+Math.sin(i*Math.PI/12)*2.25)),'#dce9e5');
      face(Array.from({length:24},(_,i)=>P(front+.011,side*fw*.74+Math.cos(i*Math.PI/12)*.053,12+Math.sin(i*Math.PI/12)*1.7)),'#708b94');
      visibleEnd=undefined;decal=false;
    }else if(body==='roadster'){
      // Round lamps sit atop the swollen front fenders, a defining 911 cue.
      const u=L*.39,v=side*W*.7;
      face(Array.from({length:24},(_,i)=>P(u+Math.cos(i*Math.PI/12)*.07,v+Math.sin(i*Math.PI/12)*.068,top(u)+2.8)),'#edf2dc','#61777b');
    }else if(body==='coupe'){
      const u=L*.39,v=side*W*.68,z=top(u)+1.5;
      face([P(u-.14,v-side*.075,z+1),P(u+.06,v-side*.09,z-.3),P(u+.075,v+side*.07,z-.3),P(u-.1,v+side*.09,z+1)],'#1b3540');
      strip(P(u-.1,v-side*.04,z+1.1),P(u+.04,v,z+.05),.009,'#fff2bd');
      strip(P(u-.075,v+side*.045,z+.9),P(u+.04,v,z+.05),.009,'#fff2bd');
    }else{
      frontPatch([[side*fw*.53,s.nose-2.4],[side*fw*.95,s.nose-2.1],[side*fw*.9,s.nose+.1],[side*fw*.6,s.nose+.5]],'#fff2bd');
    }
    rearPatch([[side*fw*.52,s.tail-3.4],[side*fw*.95,s.tail-3.4],[side*fw*.94,s.tail-1.2],[side*fw*.49,s.tail-1]],'#b6322e');
    rearPatch([[side*fw*.59,4.5],[side*fw*.75,4.5],[side*fw*.75,5.5],[side*fw*.59,5.5]],'#bbc4c2');
  }
  if(body==='coupe'){
    // Slatted engine cover and raised spoiler, not a sedan roof on a flat slab.
    for(let i=0;i<7;i++)strip(P(-.96+i*.04,-W*.55,top(-.96+i*.04)+2),P(-.96+i*.04,W*.55,top(-.96+i*.04)+2),.012,'#24393e');
    for(const v of [-W*.58,W*.58])box(-L*.43,v,.06,.045,12,17,'#26363a');
    face([P(-L*.48,-W*.94,17),P(-L*.39,-W*.87,17.5),P(-L*.39,W*.87,17.5),P(-L*.48,W*.94,17)],paint);
  }
  if(body==='suv')for(const v of [-W*.75,W*.75])box(-.81,v,1.01,.035,35,36.2,'#374947');
  // Bounded cache: palettes are small, but classic custom paint must not leak memory.
  if(cache.size>=64)cache.delete(cache.keys().next().value!);
  cache.set(key,faces);return faces;
}
