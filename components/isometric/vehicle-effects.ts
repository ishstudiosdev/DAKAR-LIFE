import type { Graphics } from 'pixi.js';
import type { Vehicle } from '@/lib/garage';
import { project, type Point } from '@/lib/isometric-world';
export type CarTrailPoint=Point&{life:number};
/** Lightweight ground-level ribbons follow the actual road history, not a shortcut. */
export function drawVehicleEffects(g:Graphics,car:Vehicle,trail:CarTrailPoint[],angle:number,reducedMotion=false){
  g.clear();
  const level=car.effectLevel??0;
  if(!level||reducedMotion||trail.length<2)return;
  const color=level===5?'#baa5ff':level===4?'#e9fcff':car.color;
  for(let i=1;i<trail.length;i++){
    const a=trail[i-1],b=trail[i];
    if(Math.hypot(a.x-b.x,a.y-b.y)>1.01)continue;
    const p=project({x:a.x+.5,y:a.y+.5},angle),q=project({x:b.x+.5,y:b.y+.5},angle);
    const alpha=Math.max(0,Math.min(.65,b.life*.7));
    g.moveTo(p.x,p.y).lineTo(q.x,q.y).stroke({color,width:2+level*1.4,alpha:alpha*.45});
    g.moveTo(p.x,p.y).lineTo(q.x,q.y).stroke({color,width:1+level*.3,alpha});
    if(level>=3&&i%3===0)g.circle(q.x,q.y,level===5?2.3:1.4).fill({color:level===3?'#fff0ae':'#ffffff',alpha});
  }
  g.zIndex=project({x:trail.at(-1)!.x+.5,y:trail.at(-1)!.y+.5},angle).y-3;
}
