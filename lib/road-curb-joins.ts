type Point={x:number;z:number};
type Road={id:string;width:number;points:readonly Point[]};
type Segment={road:Road;a:Point;dx:number;dz:number;length:number};
type Interval=[number,number];
export const ROAD_CURB={width:.22,height:.18,length:2.38,lift:.18,color:'#bcb7a6',bevel:.015};

/** Intervals along the whole curb block that enter another street's expanded capsule. */
function blockedIntervals(start:Point,ux:number,uz:number,length:number,s:Segment):Interval[]{
 const sx=s.dx/s.length,sz=s.dz/s.length,r=s.road.width/2+.12+ROAD_CURB.width+.02;
 const x=(start.x-s.a.x)*sx+(start.z-s.a.z)*sz,y=-(start.x-s.a.x)*sz+(start.z-s.a.z)*sx;
 const vx=ux*sx+uz*sz,vy=-ux*sz+uz*sx,result:Interval[]=[];
 let low=0,high=length;
 for(const [p,v,min,max]of [[x,vx,0,s.length],[y,vy,-r,r]]){
  if(Math.abs(v)<1e-9){if(p<min||p>max){high=-1;break;}}
  else{const a=(min-p)/v,b=(max-p)/v;low=Math.max(low,Math.min(a,b));high=Math.min(high,Math.max(a,b));}
 }
 if(high>low)result.push([low,high]);
 for(const cx of [0,s.length]){
  const px=x-cx,b=px*vx+y*vy,c=px*px+y*y-r*r,disc=b*b-c;
  if(disc<0)continue;const delta=Math.sqrt(disc),a=Math.max(0,-b-delta),end=Math.min(length,-b+delta);
  if(end>a)result.push([a,end]);
 }
 return result;
}

/** Clip full blocks at junctions and bends, including joins within one road polyline. */
export function roadCurbs(roads:readonly Road[]){
 const cells=new Map<string,Segment[]>(),segments:Segment[]=[],cellSize=32;
 for(const road of roads)for(let index=1;index<road.points.length;index++){
  const a=road.points[index-1],b=road.points[index],dx=b.x-a.x,dz=b.z-a.z,length=Math.hypot(dx,dz);if(length<.01)continue;
  const s={road,a,dx,dz,length},pad=road.width/2+.4;segments.push(s);
  for(let x=Math.floor((Math.min(a.x,b.x)-pad)/cellSize);x<=Math.floor((Math.max(a.x,b.x)+pad)/cellSize);x++)for(let z=Math.floor((Math.min(a.z,b.z)-pad)/cellSize);z<=Math.floor((Math.max(a.z,b.z)+pad)/cellSize);z++){
   const key=x+','+z,list=cells.get(key)??[];list.push(s);cells.set(key,list);
  }
 }
 const result:{roadId:string;x:number;z:number;yaw:number;length:number}[]=[];
 for(const s of segments){
  const ux=s.dx/s.length,uz=s.dz/s.length;
  for(const side of [-1,1]){
   const offset=(s.road.width/2+.12)*side,start={x:s.a.x-uz*offset,z:s.a.z+ux*offset},end={x:start.x+s.dx,z:start.z+s.dz},near=new Set<Segment>();
   for(let x=Math.floor((Math.min(start.x,end.x)-.3)/cellSize);x<=Math.floor((Math.max(start.x,end.x)+.3)/cellSize);x++)for(let z=Math.floor((Math.min(start.z,end.z)-.3)/cellSize);z<=Math.floor((Math.max(start.z,end.z)+.3)/cellSize);z++)for(const other of cells.get(x+','+z)??[])if(other!==s)near.add(other);
   const blocked=[...near].flatMap(other=>blockedIntervals(start,ux,uz,s.length,other)).sort((a,b)=>a[0]-b[0]);
   for(let distance=1.5;distance<s.length;distance+=2.5){
    let pieces:Interval[]=[[Math.max(.04,distance-ROAD_CURB.length/2),Math.min(s.length-.04,distance+ROAD_CURB.length/2)]];
    for(const [a,b]of blocked){pieces=pieces.flatMap(([low,high]):Interval[]=>{
     if(b<=low||a>=high)return [[low,high]];
     const remaining:Interval[]=[];if(a>low)remaining.push([low,a]);if(b<high)remaining.push([b,high]);return remaining;
    });if(!pieces.length)break;}
    for(const [low,high]of pieces)if(high-low>=.12){const centre=(low+high)/2;result.push({roadId:s.road.id,x:start.x+ux*centre,z:start.z+uz*centre,yaw:Math.atan2(ux,uz),length:high-low});}
   }
  }
 }
 return result;
}
