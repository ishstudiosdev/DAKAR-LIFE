import { Container, Graphics, Text, ColorMatrixFilter } from 'pixi.js';
import { project, type Point } from '@/lib/isometric-world';
import { businessInterior, type BusinessId, type InteriorFixture } from '@/lib/business-interiors';
import type { VenueConfig } from '@/lib/venues';
import { businessIdentity } from '@/lib/business-identity';
import { drawBusinessSymbol } from './business-landmarks';
import { VEHICLES } from '@/lib/garage';

type Tools = {
  box: (parent:Container,x:number,y:number,w:number,d:number,h:number,colors:string[],base?:number)=>void;
  person: (p:Point,name:string,color:string)=>void;
  target: (id:string,view:Container)=>void;
  occluder?: (view:Container)=>void;
  vehicleColors?: Record<string,string>;
};
const dark = (hex:string, factor:number) => '#'+[16,8,0].map(s=>Math.min(255,Math.round((parseInt(hex.slice(1),16)>>s&255)*factor)).toString(16).padStart(2,'0')).join('');

/** Retained, shaded room art. All materials and the color shader bake once into
 * small room/fixture textures; there are no full-screen or per-frame filters. */
export function renderBusinessInterior(ground:Container, objects:Container, config:VenueConfig, angle:number, tools:Tools) {
  const room=businessInterior(config.placeId as BusinessId), {width:w,depth:d}=room;
  const shell=new Container(), materials=new Container();
  shell.addChild(materials); ground.addChild(shell);
  // The cache is larger than a phone viewport. Clipping during the bake would
  // permanently cut away the offscreen half of its floor and walls.
  const grade=new ColorMatrixFilter({resolution:1,clipToViewport:false});
  grade.contrast(.035,false); grade.saturate(.04,true);
  materials.filters=[grade];
  shell.on('destroyed',()=>grade.destroy());
  const poly=(g:Graphics,points:Point[],color:string,alpha=1)=>g.poly(points.flatMap(p=>[p.x,p.y])).fill({color,alpha});
  const plane=(g:Graphics,x:number,y:number,width:number,depth:number,color:string,alpha=1,z=0)=>
    poly(g,[{x,y},{x:x+width,y},{x:x+width,y:y+depth},{x,y:y+depth}].map(p=>{const q=project(p,angle);return{x:q.x,y:q.y-z};}),color,alpha);
  const slab=(c:Container,x:number,y:number,width:number,depth:number,h:number,color:string,base=0)=>tools.box(c,x,y,width,depth,h,[color,dark(color,.63),dark(color,.82)],base);
  // Raised foundation, cutaway edges, and patterned floor materials.
  slab(materials,0,0,w,d,0,room.trim,-12);
  const floor=new Graphics(); materials.addChild(floor); plane(floor,0,0,w,d,room.floor);
  let seed=room.id.split('').reduce((n,c)=>n+c.charCodeAt(0),0);
  const random=()=>{seed=(seed*1664525+1013904223)>>>0;return seed/4294967296;};
  for(let x=0;x<w;x++) for(let y=0;y<d;y++) {
    const q=project({x,y},angle);
    if(room.material==='tile'||room.material==='terrazzo') {
      plane(floor,x+.025,y+.025,.95,.95,(x+y)%2?room.floor:dark(room.floor,1.05));
      if(room.material==='terrazzo') for(let i=0;i<4;i++) {
        const p=project({x:x+random(),y:y+random()},angle);
        floor.ellipse(p.x,p.y,1.6+random()*1.4,.8).fill({color:i%2?room.trim:'#fff5de',alpha:.35});
      }
    } else if(room.material==='wood') {
      plane(floor,x+.018,y+.02,.965,.96,(x+y)%3?room.floor:dark(room.floor,.93));
      for(let i=0;i<3;i++) {
        const a=project({x:x+.1,y:y+.17+i*.26},angle),b=project({x:x+.9,y:y+.2+i*.26},angle);
        floor.moveTo(a.x,a.y).lineTo(b.x,b.y).stroke({color:room.trim,width:.7,alpha:.25});
      }
    } else if(room.material==='rubber'||room.material==='carpet') {
      plane(floor,x+.015,y+.015,.97,.97,(x+y)%2?room.floor:dark(room.floor,.96));
      floor.ellipse(q.x+12,q.y+11,1,.6).fill({color:'#ffffff',alpha:.12});
    } else {
      for(let i=0;i<3;i++) {
        const p=project({x:x+random(),y:y+random()},angle);
        floor.ellipse(p.x,p.y,2+random()*3,1).fill({color:random()>.5?room.trim:'#fff2d7',alpha:.12});
      }
    }
  }
  // A central circulation aisle and inset border leave the work zones readable.
  plane(floor,w/2-.65,3,1.3,d-3.4,room.accent,.13);
  for(const [x,y,width,depth] of [[.2,.2,w-.4,.06],[.2,d-.26,w-.4,.06],[.2,.2,.06,d-.4],[w-.26,.2,.06,d-.4]])
    plane(floor,x,y,width,depth,room.trim,.6);
  const walls=[{x:0,y:0,w,d:.16},{x:0,y:0,w:.16,d},{x:0,y:d-.16,w,d:.16},{x:w-.16,y:0,w:.16,d}];
  const back=walls.sort((a,b)=>project({x:a.x+a.w/2,y:a.y+a.d/2},angle).y-project({x:b.x+b.w/2,y:b.y+b.d/2},angle).y).slice(0,2);
  for(const wall of back) {
    slab(materials,wall.x,wall.y,wall.w,wall.d,115,room.wall);
    slab(materials,wall.x,wall.y,wall.w,wall.d,29,room.trim);
    slab(materials,wall.x,wall.y,wall.w,wall.d,32,room.accent,29);
    slab(materials,wall.x,wall.y,wall.w,wall.d,115,dark(room.wall,1.12),111);
    const alongX=wall.w>wall.d, length=alongX?wall.w:wall.d;
    for(let i=1;i<length-1;i+=2.5) {
      const point=(u:number,z:number)=>{const p=project({x:wall.x+(alongX?u:.12),y:wall.y+(alongX?.12:u)},angle);return{x:p.x,y:p.y-z};};
      const art=new Graphics(); materials.addChild(art);
      const acoustic=['recording-studio','rooftop-radio','cinema','beach-club'].includes(room.id);
      const green=room.id==='garden-club';
      poly(art,[point(i,48),point(i+1.6,48),point(i+1.6,98),point(i,98)],room.trim);
      poly(art,[point(i+.1,52),point(i+1.5,52),point(i+1.5,94),point(i+.1,94)],acoustic?dark(room.trim,.65):green?'#9ed5dc':room.accent);
      if(acoustic) for(let j=0;j<5;j++) {
        const a=point(i+.2+j*.24,55),b=point(i+.2+j*.24,91);
        art.moveTo(a.x,a.y).lineTo(b.x,b.y).stroke({color:room.accent,width:2,alpha:.35});
      } else {
        poly(art,[point(i+.22,55),point(i+.7,83),point(i+1.3,60)],dark(room.accent,1.25),.8);
        const a=point(i+.8,89),b=point(i+.8,57);
        art.moveTo(a.x,a.y).lineTo(b.x,b.y).stroke({color:'#fff6df',alpha:.5,width:1.5});
      }
    }
  }
  // Baked light pools, contact shadows, and edge glints provide depth without bloom.
  for(const fixture of room.fixtures) {
    const q=project({x:fixture.x+fixture.w/2,y:fixture.y+fixture.d/2},angle);
    floor.ellipse(q.x+5,q.y+7,(fixture.w+fixture.d)*13,(fixture.w+fixture.d)*5).fill({color:'#172c3b',alpha:.14});
  }
  const pool=project({x:w/2,y:d/2},angle);
  floor.ellipse(pool.x,pool.y,w*17,d*8).fill({color:'#fff5d5',alpha:.09});
  shell.cacheAsTexture({resolution:1,antialias:true});

  function fixtureArt(f:InteriorFixture,index:number) {
    const c=new Container(); objects.addChild(c);
    c.zIndex=project({x:f.x+f.w/2,y:f.y+f.d/2},angle).y;
    const {x,y,w:fw,d:fd}=f;
    const model=f.id ? VEHICLES.find(v=>v.id===f.id) : undefined;
    const color=f.color??(model ? tools.vehicleColors?.[model.id]??model.color : index%2?room.trim:room.accent);
    const b=(dx:number,dy:number,width:number,depth:number,height:number,col=color,base=0)=>slab(c,x+dx,y+dy,width,depth,height,col,base);
    const g=new Graphics();
    const dot=(dx:number,dy:number,z:number,rx:number,ry:number,col:string)=>{const q=project({x:x+dx,y:y+dy},angle);g.ellipse(q.x,q.y-z,rx,ry).fill(col);};
    const screen=(dx:number,dy:number,width:number,height:number,z:number)=>{
      b(dx,dy,width,.1,z+height,'#253b50',z);
      b(dx+.06,dy+.025,width-.12,.055,z+height-3,room.id==='cinema'?'#c3e5ef':'#6cd2d7',z+3);
    };
    switch(f.kind) {
      case 'counter':
        b(0,0,fw,fd,43); b(-.04,-.04,fw+.08,fd+.08,47,'#eadcc4',43);
        b(fw-.8,.2,.5,.45,57,'#344f5c',47);screen(fw-.75,.35,.45,10,56);
        b(.2,.2,.45,.4,56,room.accent,47);
        if(['cafe','book-cafe','business-cafe'].includes(room.id)) {
          b(.3,.1,.9,.65,76,'#b6c7c7',47);b(.36,.15,.78,.55,78,room.trim,76);
          for(let j=0;j<2;j++){b(.48+j*.4,.65,.08,.12,65,'#d6ded3',60);dot(.5+j*.4,.95,51,5,3,'#fff0d5');}
        } else if(room.id==='juice-bar') {
          for(let j=0;j<3;j++){b(.3+j*.45,.2,.3,.35,53,room.trim,47);b(.32+j*.45,.22,.26,.3,72,['#be4e77','#dfac48','#8bb967'][j],53);}
        } else if(room.id==='salon') {
          for(let j=0;j<4;j++)b(.2+j*.25,.3,.16,.2,61,['#dfb3cb','#f1d4a1','#91bab7','#b6a0c4'][j],47);
        }
        break;
      case 'desk':
      case 'table': {
        const dining=f.kind==='table'&&['cafe','la-pointe','juice-bar','street-kitchen','business-cafe','book-cafe','dibiterie'].includes(room.id);
        const inset=dining?.38:0;
        for(const dx of [inset+.12,fw-inset-.3])for(const dy of [inset+.12,fd-inset-.3]) b(dx,dy,.16,.16,32,room.trim);
        b(inset,inset,fw-inset*2,fd-inset*2,36,f.kind==='desk'?'#c4ab85':color,32);
        if(dining) {
          for(const dx of [.02,fw-.32]){b(dx,.4,.3,fd-.8,22,room.trim);b(dx,.4,.12,fd-.8,40,room.accent,22);}
          dot(fw*.5,fd*.3,38,9,5,'#f7e8d1');dot(fw*.5,fd*.7,38,9,5,'#f7e8d1');
        }
        if(f.kind==='desk') {
          b(.2,.25,.7,.5,40,'#243947',36); screen(.28,.55,.65,20,40);
          for(let j=0;j<6;j++)b(fw-.85+(j%3)*.18,.2+Math.floor(j/3)*.23,.1,.13,38,room.accent,36);
        } else {dot(fw/2,fd/2,38,8,4,'#f4e5c5');dot(fw/2,fd/2,41,4,2,room.accent);}
        break;
      }
      case 'shelf': case 'rack': case 'parcel': case 'produce': case 'fish': {
        const low=f.kind==='fish'||f.kind==='produce';
        const rows=low?1:3;
        b(0,0,.12,fd,low?26:79,room.trim);b(fw-.12,0,.12,fd,low?26:79,room.trim);
        for(let row=0;row<rows;row++) {
          const z=low?25:12+row*25;
          b(0,0,fw,fd,z+3,room.trim,z);
          for(let j=0;j<Math.floor(fw/.38);j++) {
            const dx=.18+j*.38;
            if(f.kind==='rack') {
              b(dx,.15,.28,Math.max(.2,fd-.3),z+21,['#ed9476','#649d9b','#e2bc61','#9b7bb4'][j%4],z+5);
            } else if(f.kind==='fish') {
              dot(dx,fd/2,z+5,11,4,'#d8eaf0');dot(dx+.12,fd/2,z+6,3,2,'#477b9d');
            } else if(f.kind==='produce') {
              b(dx,.13,.32,fd-.26,z+8,'#b78654',z+3);
              for(let k=0;k<3;k++)dot(dx+.14,.3+k*.3,z+12,4,3,['#e3b347','#a9bc58','#d86f4c'][j%3]);
            } else b(dx,.1,.3,Math.max(.15,fd-.25),z+18,f.kind==='parcel'?'#c49a65':['#9fb0b8','#bc7c69','#d0b67d',room.accent][j%4],z+3);
          }
        }break;
      }
      case 'plant':
        b(fw*.2,fd*.2,fw*.6,fd*.6,24,'#b27552');
        for(let j=0;j<6;j++) {const q=project({x:x+fw/2,y:y+fd/2},angle),a=j*Math.PI/3;
          g.moveTo(q.x,q.y-22).quadraticCurveTo(q.x+Math.cos(a)*28,q.y-72,q.x+Math.cos(a)*35,q.y-48+Math.sin(a)*12).stroke({color:j%2?'#448c65':'#6eae72',width:8});}
        break;
      case 'planter':
        b(0,0,fw,fd,24,'#b77e55');b(.1,.1,fw-.2,fd-.2,25,'#645442',24);
        for(let j=0;j<Math.floor(fw/.5);j++)for(let k=0;k<2;k++) {
          const dx=.3+j*.5,dy=.3+k*(fd-.6);
          dot(dx,dy,31,9,5,'#4e9966');dot(dx-.1,dy,37,5,8,'#7bb56e');
        }break;
      case 'lamp': {
        dot(fw/2,fd/2,2,13,6,room.trim);b(fw/2-.04,fd/2-.04,.08,.08,68,room.trim);
        const q=project({x:x+fw/2,y:y+fd/2},angle);
        poly(g,[{x:q.x-11,y:q.y-86},{x:q.x+11,y:q.y-86},{x:q.x+21,y:q.y-60},{x:q.x-21,y:q.y-60}],'#edd3a0');
        g.ellipse(q.x,q.y-60,21,6).fill('#fff0bc');
        for(let j=0;j<5;j++)g.moveTo(q.x-12,q.y-82+j*4).lineTo(q.x+12,q.y-82+j*4).stroke({color:'#9f8259',alpha:.45,width:1});
        break;
      }
      case 'surf': {
        b(0,0,fw,fd,9,room.trim);
        for(let j=0;j<3;j++) {
          const q=project({x:x+.4+j*(fw-.8)/2,y:y+fd*.5},angle);
          g.ellipse(q.x,q.y-52,11,48).fill([room.accent,'#f0d5a0','#e88d72'][j]).stroke({color:'#f3e6ce',width:2});
          g.moveTo(q.x,q.y-96).lineTo(q.x,q.y-10).stroke({color:room.trim,width:2});
        }break;
      }
      case 'sofa':
        b(0,0,fw,fd,15,room.trim);b(.12,.1,fw-.24,fd-.2,28,color,15);
        b(0,0,fw,.28,52,color,15);b(0,0,.28,fd,43,color,15);b(fw-.28,0,.28,fd,43,color,15);
        b(fw*.45,.3,.06,fd-.5,29,dark(color,.75),27);break;
      case 'chair': {
        const count=Math.max(1,Math.floor(fw));
        for(let j=0;j<count;j++) {const step=fw/count,dx=j*step;
          b(dx+.12,.1,step-.24,fd-.2,26,room.trim);b(dx+.1,.1,step-.2,.25,53,color,26);
          b(dx+.1,.25,step-.2,Math.max(.3,fd-.35),30,color,26);
          if(room.id==='salon'){b(dx+.02,.1,.15,fd,40,'#a8b8bd',26);b(dx+step-.17,.1,.15,fd,40,'#a8b8bd',26);}
        }break;
      }
      case 'screen':
        b(0,0,fw,fd,16,room.trim);screen(.1,fd*.45,fw-.2,room.id==='cinema'?100:58,18);break;
      case 'arcade':
        for(let j=0;j<Math.max(1,Math.floor(fw));j++) {
          b(j+.05,0,.85,fd,26,room.trim);b(j+.05,.05,.85,fd*.5,85,color,26);
          screen(j+.15,fd*.46,.65,30,48);b(j+.1,fd*.5,.75,fd*.45,42,room.trim,26);
          dot(j+.3,fd*.75,46,4,3,'#ef9fbf');dot(j+.6,fd*.75,44,3,2,'#75edd5');
        }break;
      case 'ramp': {
        const a=project({x,y},angle),bq=project({x:x+fw,y},angle),e=project({x:x+fw,y:y+fd},angle),z=project({x,y:y+fd},angle);
        poly(g,[{x:a.x,y:a.y-48},{x:bq.x,y:bq.y-48},e,z],room.accent);
        poly(g,[a,{x:a.x,y:a.y-48},z],room.trim);
        g.moveTo(a.x,a.y-48).lineTo(bq.x,bq.y-48).stroke({color:'#e0e9ed',width:4});break;
      }
      case 'bed':b(0,0,fw,fd,18,room.trim);b(.08,.12,fw-.16,fd-.2,30,'#efe3cc',18);b(.1,1,fw-.2,fd-1.2,33,color,30);b(.15,.2,fw-.3,.65,36,'#fff1dd',30);break;
      case 'car':
        for(const dx of [.15,fw-.5])for(const dy of [.1,fd-.4])b(dx,dy,.35,.32,19,'#273843');
        b(0,0,fw,fd,35,color,12);b(.4,.12,fw-.8,fd-.24,59,'#84aab8',35);
        b(.5,.16,fw-1,fd-.32,61,color,58); b(.1,.1,.2,fd-.2,29,'#f9d99a',23);break;
      case 'basin':
        b(0,0,fw,fd,34,room.trim);b(.15,.15,fw-.3,fd-.3,41,'#e6edf0',34);
        dot(fw/2,fd/2,42,fw*10,fd*7,'#456b83');b(fw/2,fd-.25,.12,.12,58,'#a7c9cc',41);break;
      case 'mirror':
        b(0,0,fw,Math.min(fd,.3),97,color);b(.08,.04,fw-.16,.12,92,'#b7d7df',35);
        b(.2,.08,Math.max(.1,fw*.15),.08,88,'#e5f3ec',42);break;
      case 'grill':
        b(0,0,fw,fd,39,'#607478'); b(.1,.1,fw-.2,fd-.2,42,'#313f48',39);
        for(let j=0;j<6;j++)b(.2+j*(fw-.4)/6,.15,.07,fd-.3,44,'#ced0bb',42);
        dot(fw/2,fd/2,44,13,7,'#d8834f');b(.1,.1,fw-.2,fd-.2,106,room.trim,91);break;
      case 'pottery':
        b(0,0,fw,fd,21,room.trim);
        for(let j=0;j<3;j++) {dot(.4+j*(fw-.8)/2,fd/2,24,12,7,'#885b49');dot(.4+j*(fw-.8)/2,fd/2,44,9,15,['#ca8d63',room.accent,'#d7b98e'][j]);dot(.4+j*(fw-.8)/2,fd/2,57,5,3,'#684b43');}break;
      case 'boat': {
        const points=[{x:x+fw/2,y},{x:x+fw,y:y+fd*.23},{x:x+fw*.85,y:y+fd*.85},{x:x+fw/2,y:y+fd},{x:x+fw*.15,y:y+fd*.85},{x,y:y+fd*.23}];
        poly(g,points.map(p=>{const q=project(p,angle);return{x:q.x,y:q.y-24};}),room.accent);
        poly(g,points.map(p=>{const q=project({x:x+fw/2+(p.x-x-fw/2)*.7,y:y+fd/2+(p.y-y-fd/2)*.8},angle);return{x:q.x,y:q.y-27};}),'#dfbc7b');
        for(let j=1;j<4;j++)b(.4,j*fd/4,fw-.8,.18,29,room.trim,26);break;
      }
      case 'weights':
        b(0,0,fw,fd,12,room.trim);b(.2,.2,.15,.15,73,'#a9bec1');b(fw-.4,.2,.15,.15,73,'#a9bec1');
        b(.2,.2,fw-.45,.12,69,'#a9bec1',65);
        for(const dx of [.25,fw-.65])b(dx,.08,.3,.4,77,'#354552',57);
        b(.4,fd*.45,fw-.8,fd*.5,29,color,17);break;
      case 'stage':
        b(0,0,fw,fd,23,room.trim);b(.05,.05,fw-.1,fd-.1,26,color,23);
        if(room.id==='grand-theatre') {b(0,0,.7,.3,115,'#7d3859',26);b(fw-.7,0,.7,.3,115,'#7d3859',26);b(0,0,fw,.3,115,'#c89c53',104);}
        else {const q=project({x:x+fw/2,y:y+fd/2},angle);g.ellipse(q.x,q.y-27,fw*11,fd*6).stroke({color:room.accent,width:3});}break;
      case 'drum':
        for(let j=0;j<3;j++){b(.15+j*(fw-.5)/3,.2,.5,fd*.6,42+j*6,'#ac714c');dot(.4+j*(fw-.5)/3,.2+fd*.3,44+j*6,12,7,'#ead6aa');}break;
      case 'camera':
        b(fw/2-.06,fd/2-.06,.12,.12,66,'#465a66');b(fw/2-.4,fd/2-.25,.8,.5,79,'#344555',65);
        for(const [dx,dy] of [[.15,.15],[fw-.2,.15],[fw/2,fd-.15]]) {const a=project({x:x+dx,y:y+dy},angle),z=project({x:x+fw/2,y:y+fd/2},angle);g.moveTo(a.x,a.y).lineTo(z.x,z.y-65).stroke({color:'#718890',width:3});}
        dot(fw/2,fd/2+.3,72,8,8,'#92c5d1');break;
      case 'art':
        b(.1,fd*.5,fw-.2,.2,23,room.trim);b(.1,fd*.45,fw-.2,.15,99,room.trim,23);
        b(.2,fd*.47,fw-.4,.08,94,'#f5dfbc',30);
        for(let j=0;j<3;j++)b(.3+j*(fw-.7)/3,fd*.49,Math.max(.1,(fw-.8)/3),.04,55+j*10,[room.accent,'#da9279','#6ea6a1'][j],34);break;
      case 'speaker':
        b(.1,.1,fw-.2,fd-.2,76,'#2f4052');
        for(const z of [25,56])dot(fw/2,fd-.05,z,Math.min(17,fw*9),Math.min(17,fw*9),'#71849b');break;
      case 'mic':
        dot(fw/2,fd/2,3,17,8,'#354352');b(fw/2-.04,fd/2-.04,.08,.08,76,'#94a7b5');
        dot(fw/2,fd/2,80,6,11,'#c5d6d4');dot(fw/2+.2,fd/2+.2,77,9,12,'#33485a');break;
      default: {const unhandled:never=f.kind;throw new Error(`Unknown fixture: ${unhandled}`);}
    }
    // Empty Graphics would expand the bounds to the origin and cause unrelated
    // furniture to fade. Detail ink belongs above its solid geometry.
    if(g.context.instructions.length) c.addChild(g); else g.destroy();
    c.cacheAsTexture({resolution:1,antialias:true});
    tools.occluder?.(c);
    return c;
  }
  room.fixtures.forEach(fixtureArt);
  // Staff remain animated and depth sorted outside the static room textures.
  const host=config.stops[config.sellerTarget];
  const staff = [[.8,.5],[-.8,.5],[0,-.9],[.9,0]].map(([dx,dy])=>({x:host.x+dx,y:host.y+dy}))
    .find(p=>p.x>.2&&p.y>.2&&p.x<w-.2&&p.y<d-.2&&!config.obstacles.some(r=>p.x>=r.x&&p.x<r.x+r.w&&p.y>=r.y&&p.y<r.y+r.d));
  if(staff) tools.person(staff,config.sellerName,room.accent);

  const heading=new Text({text:room.title,style:{fontFamily:'Arial',fontSize:16,fontWeight:'700',fill:'#f7f2df',dropShadow:{color:'#243b50',blur:3,distance:1,alpha:.5}}});
  heading.anchor.set(.5); const top=[{x:0,y:0},{x:w,y:0},{x:w,y:d},{x:0,y:d}].map(p=>project(p,angle)).sort((a,b)=>a.y-b.y)[0];
  heading.position.set(top.x,top.y-140);ground.addChild(heading);
  const emblem=new Graphics(); const symbol=businessIdentity(room.id);
  if(symbol) drawBusinessSymbol(emblem,symbol,room.accent);
  if(emblem.context.instructions.length) {emblem.scale.set(.65);emblem.position.set(top.x,top.y-177);ground.addChild(emblem);} else emblem.destroy();
  for(const [id,p] of Object.entries(config.stops)) {
    const q=project(p,angle),view=new Container();objects.addChild(view);view.zIndex=10000;
    const name=id==='exit'?'Sortie':id===config.sellerTarget?config.sellerName:id==='activity'?'Activités':id.startsWith('car-')?id==='car-504'?'Sunu 504':id==='car-ndar'?'Ndar Compact':'Sahel X7':id==='service'?'Entretien':id.startsWith('table')?'Commander':id==='chair'?'Coiffure':id==='mirror'?'Essayer':id.startsWith('rack')?'Collections':id==='iso-sofa'?'Canapé':id==='iso-table'?'Table':id==='iso-plant'?'Palmier':id==='iso-lamp'?'Lampe':'Découvrir';
    const tag=new Text({text:name,style:{fontFamily:'Arial',fontSize:11,fontWeight:'600',fill:'#f8f2df'}});tag.anchor.set(.5);
    const width=Math.max(58,tag.width+18);
    view.addChild(new Graphics().roundRect(-width/2,-12,width,24,7).fill({color:dark(room.trim,.65),alpha:.94}).stroke({color:room.accent,width:1}));view.addChild(tag);
    view.position.set(q.x,q.y-(id==='exit'?0:17));tools.target(id,view);
  }
}
