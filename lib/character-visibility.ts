import {project,type Point,type Footprint} from './isometric-world';
/** The visible outline of an isometric solid, rather than its enclosing box. */
export function solidOutline(r:Footprint,height:number,angle:number):Point[] {
  const floor=[{x:r.x,y:r.y},{x:r.x+r.w,y:r.y},{x:r.x+r.w,y:r.y+r.d},{x:r.x,y:r.y+r.d}].map(p=>project(p,angle));
  const points=[...floor,...floor.map(p=>({x:p.x,y:p.y-height}))].sort((a,b)=>a.x-b.x||a.y-b.y);
  const cross=(a:Point,b:Point,c:Point)=>(b.x-a.x)*(c.y-a.y)-(b.y-a.y)*(c.x-a.x);
  const lower:Point[]=[],upper:Point[]=[];
  for(const p of points){while(lower.length>1&&cross(lower[lower.length-2],lower[lower.length-1],p)<=0)lower.pop();lower.push(p);}
  for(let i=points.length-1;i>=0;i--){const p=points[i];while(upper.length>1&&cross(upper[upper.length-2],upper[upper.length-1],p)<=0)upper.pop();upper.push(p);}
  lower.pop();upper.pop();return lower.concat(upper);
}
export function pointInOutline(p:Point,outline:Point[]):boolean {
  let inside=false;
  for(let i=0,j=outline.length-1;i<outline.length;j=i++) {
    const a=outline[i],b=outline[j];
    if((a.y>p.y)!==(b.y>p.y)&&p.x<(b.x-a.x)*(p.y-a.y)/(b.y-a.y)+a.x)inside=!inside;
  }
  return inside;
}
export function figureBehindSolid(p:Point,scale:number,outline:Point[]):boolean {
  // Check the head and torso. A floor edge touching a shoe is not an occlusion.
  return pointInOutline({x:p.x,y:p.y-85*scale},outline)||pointInOutline({x:p.x,y:p.y-50*scale},outline);
}
