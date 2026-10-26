import type {EditorDocument,EditorObject,EditorRoad} from './dakar-editor-data';
import {DAKAR_BUSINESS_DISTRICTS,dakarDesignFootprint} from './dakar-district-design';
import {dakarRiverBlocked} from './dakar-river';
type Point={x:number;z:number};
type Rect={x:number;z:number;w:number;d:number};
const businesses=new Set<string>(Object.values(DAKAR_BUSINESS_DISTRICTS).flat());
export function isFrontageBusiness(o:EditorObject){return !o.hidden&&businesses.has(o.sourceId)&&!o.id.startsWith('residential-');}
export function closestRoadPoint(p:Point,a:Point,b:Point){const dx=b.x-a.x,dz=b.z-a.z,l=dx*dx+dz*dz,t=l?Math.max(0,Math.min(1,((p.x-a.x)*dx+(p.z-a.z)*dz)/l)):0;return{x:a.x+t*dx,z:a.z+t*dz};}
const distance=(p:Point,a:Point,b:Point)=>{const q=closestRoadPoint(p,a,b);return Math.hypot(p.x-q.x,p.z-q.z);};
const rectGap=(p:Point,r:Rect)=>Math.hypot(Math.max(0,Math.abs(p.x-r.x)-r.w/2),Math.max(0,Math.abs(p.z-r.z)-r.d/2));
/** Exact distance from a road centre segment to a rectangular building footprint. */
export function roadFootprintGap(r:Rect,a:Point,b:Point):number{
 let lo=0,hi=1;
 for(const [v,delta,min,max] of [[a.x,b.x-a.x,r.x-r.w/2,r.x+r.w/2],[a.z,b.z-a.z,r.z-r.d/2,r.z+r.d/2]]){
  if(Math.abs(delta)<1e-8){if(v<min||v>max){lo=2;break;}}else{const u=(min-v)/delta,w=(max-v)/delta;lo=Math.max(lo,Math.min(u,w));hi=Math.min(hi,Math.max(u,w));}
 }
 if(lo<=hi)return 0;
 let result=Math.min(rectGap(a,r),rectGap(b,r));for(const sx of [-1,1])for(const sz of [-1,1])result=Math.min(result,distance({x:r.x+sx*r.w/2,z:r.z+sz*r.d/2},a,b));return result;
}
function overlaps(a:Rect,b:Rect,gap=.8){return Math.abs(a.x-b.x)<(a.w+b.w)/2+gap&&Math.abs(a.z-b.z)<(a.d+b.d)/2+gap;}
export function applyDakarBusinessFrontages(input:EditorDocument):EditorDocument{
 if(input.frontageVersion===1||input.cityId&&input.cityId!=='dakar'||input.riverVersion!==1)return input;
 const access:EditorRoad={id:'downtown-frontage-street',width:4,sidewalkWidth:2.2,kind:'local',points:[{x:-103,z:103},{x:103,z:103}]};
 const roads=input.roads?.some(r=>r.id===access.id)?input.roads:[...(input.roads??[]),access];
 const segments=roads.flatMap(road=>road.points.slice(1).map((b,i)=>({road,a:road.points[i],b})));
 const selected=input.objects.filter(isFrontageBusiness),selectedIds=new Set(selected.map(o=>o.id));
 const occupied:Rect[]=input.objects.filter(o=>!o.hidden&&!selectedIds.has(o.id)).flatMap(o=>{const r=dakarDesignFootprint(o);return r?[r]:o.sourceId==='prop:monument'?[{x:o.position[0],z:o.position[2],w:4.4*o.scale[0],d:4.4*o.scale[2]}]:[];});
 const replacements=new Map<string,EditorObject>();
 // Largest lots first leaves small storefronts to fill the remaining frontage gaps.
 selected.sort((a,b)=>{const x=dakarDesignFootprint(a)!,y=dakarDesignFootprint(b)!;return y.w*y.d-x.w*x.d||a.id.localeCompare(b.id);});
 for(const original of selected){
  const north=original.position[2]<70,area=north?input.areas?.find(a=>a.id==='dakar-original'):input.areas?.find(a=>['dakar-original-copy-1','dakar-retail','dakar-offices','dakar-arts'].includes(a.id)&&original.position[0]>=a.minX&&original.position[0]<=a.maxX&&original.position[2]>=a.minZ&&original.position[2]<=a.maxZ);
  let best:{score:number;object:EditorObject;rect:Rect}|undefined;
  for(const segment of segments){const {road,a,b}=segment,dx=b.x-a.x,dz=b.z-a.z;
   if(Math.abs(dx)>.01&&Math.abs(dz)>.01)continue;
   if(north?(Math.max(a.z,b.z)>70):(Math.min(a.z,b.z)<82&&Math.max(a.z,b.z)<100))continue;
   const len=Math.hypot(dx,dz);if(!len)continue;
   for(const side of [-1,1]){
    const nx=-dz/len*side,nz=dx/len*side,yaw=Math.atan2(-nx,-nz),rotated={...original,rotation:[0,yaw,0] as [number,number,number]},shape=dakarDesignFootprint(rotated)!;
    const depth=Math.abs(nx)*shape.w+Math.abs(nz)*shape.d,setback=Math.max(3,(road.sidewalkWidth??2.2)+.8),offset=road.width/2+setback+depth/2;
    for(let t=0;t<=len;t+=.5){const x=a.x+dx*t/len+nx*offset,z=a.z+dz*t/len+nz*offset,score=(x-original.position[0])**2+(z-original.position[2])**2;
     if(best&&score>=best.score)continue;
     const rect={...shape,x,z};
     if(area&&(x-rect.w/2<area.minX+.5||x+rect.w/2>area.maxX-.5||z-rect.d/2<area.minZ+.5||z+rect.d/2>area.maxZ-.5))continue;
     if(occupied.some(r=>overlaps(rect,r)))continue;
     if(segments.some(s=>roadFootprintGap(rect,s.a,s.b)<s.road.width/2+(s.road.sidewalkWidth??2.2)+.55))continue;
     let wet=false;for(const sx of [-1,0,1])for(const sz of [-1,0,1])if(dakarRiverBlocked(input,x+sx*rect.w/2,z+sz*rect.d/2,.5))wet=true;if(wet)continue;
     // The chosen frontage must also be the closest road to the building centre.
     const centreDistance=distance({x,z},a,b)-road.width/2;
     if(segments.some(s=>distance({x,z},s.a,s.b)-s.road.width/2<centreDistance-.05))continue;
     best={score,rect,object:{...rotated,position:[x,original.position[1],z]}};
    }
   }
  }
  if(!best)throw new Error('No clear road frontage for '+original.id);
  occupied.push(best.rect);replacements.set(original.id,best.object);
 }
 return {...input,frontageVersion:1,roads,objects:input.objects.map(o=>replacements.get(o.id)??o)};
}
