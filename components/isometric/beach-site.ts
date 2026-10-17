import {Container,Graphics} from 'pixi.js';
import {project,type Place} from '@/lib/isometric-world';
type Tools={box:(c:Container,x:number,y:number,w:number,d:number,h:number,colors:string[],base?:number)=>unknown};
export function beachSite(c:Container,p:Place,angle:number,{box}:Tools) {
  const g=new Graphics();c.addChild(g);
  const center=project({x:p.x+p.w/2,y:p.y+p.d/2},angle);
  if(p.id==='beach-sport') {
    g.ellipse(center.x,center.y,43,23).fill('#e4b776').stroke({color:'#fff1bd',width:3});
    for(const dx of [-.5,.5])box(c,p.x+.7+dx,p.y+.6,.25,.25,22,['#447988','#29485b','#355c6c']);
    box(c,p.x+.3,p.y+.3,.12,.12,58,['#d59f58','#946e43','#ba8c50']);
    const q=project({x:p.x+.36,y:p.y+.36},angle);g.poly([q.x,q.y-58,q.x+23,q.y-49,q.x,q.y-40]).fill('#ef8268');
  } else {
    box(c,p.x,p.y,p.w,p.d,8,['#d3aa74','#8e654b','#b2835d']);
    box(c,p.x+.1,p.y+.1,.12,.12,57,['#cba66c','#926748','#b08054']);
    box(c,p.x+p.w-.25,p.y+p.d-.25,.12,.12,57,['#cba66c','#926748','#b08054']);
    box(c,p.x-.05,p.y-.05,p.w+.1,p.d+.1,60,[p.color,'#237b8b','#439a9a'],55);
    if(p.id==='beach-ngor')for(let i=0;i<3;i++) {
      const q=project({x:p.x+.35+i*.6,y:p.y+p.d*.6},angle);
      g.ellipse(q.x,q.y-29,7,29).fill(['#f5db89','#e98170','#58c8c2'][i]).stroke({color:'#fff1cf',width:2});
      g.moveTo(q.x,q.y-53).lineTo(q.x,q.y-5).stroke({color:'#3c7484',width:1.5});
    } else for(let i=0;i<4;i++) {
      box(c,p.x+.3+i*1.1,p.y+.2,.7,.6,19,['#d7ac68','#8b694c','#ae8355'],8);
      const q=project({x:p.x+.65+i*1.1,y:p.y+.5},angle);g.ellipse(q.x,q.y-20,12,4).fill('#a9d5d5');
    }
  }
  // Equipment ink sits above the wooden platform.
  c.removeChild(g);c.addChild(g);
}
