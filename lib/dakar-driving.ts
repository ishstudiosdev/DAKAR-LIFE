import { cityDriveable, cityWalkable } from './dakar-city-layout';

export type DriveState = { x:number; z:number; yaw:number; speed:number; steer:number; odometer:number };
export type DriveInput = { throttle:number; steer:number; brake:boolean };
const STEP=1/120, HALF_WIDTH=1.125, HALF_LENGTH=2.25;
const finite=(value:number,fallback=0)=>Number.isFinite(value)?value:fallback;
const clamp=(value:number,min:number,max:number)=>Math.max(min,Math.min(max,value));
const toward=(value:number,target:number,amount:number)=>value<target?Math.min(target,value+amount):Math.max(target,value-amount);
const wrap=(yaw:number)=>Math.atan2(Math.sin(yaw),Math.cos(yaw));

/** Yaw zero faces +Z, matching the city vehicle meshes. Positions are world metres. */
export function initialDriveState(x:number,z:number,yaw=0):DriveState {
  return {x:finite(x),z:finite(z),yaw:wrap(finite(yaw)),speed:0,steer:0,odometer:0};
}

// Dense boundary and interior samples ensure a narrow bollard/wall cannot lie
// between only four corner probes. Radius .12 overlaps the .2 m sample grid.
const footprint:Array<[number,number]>=[];
for(let x=-HALF_WIDTH;x<HALF_WIDTH+.001;x+=HALF_WIDTH/7)
  for(let z=-HALF_LENGTH;z<HALF_LENGTH+.001;z+=HALF_LENGTH/14)footprint.push([x,z]);
export function clearAt(x:number,z:number,yaw:number):boolean {
  const c=Math.cos(yaw),s=Math.sin(yaw);
  // Four overlapping clearance discs cover the full body on open streets.
  // Keep the detailed test for narrow gaps where that conservative cover fails.
  if([-1.6875,-.5625,.5625,1.6875].every(lz=>
    cityDriveable({x:x+lz*s,z:z+lz*c},1.39)))return true;
  for(const [lx,lz] of footprint)if(!cityDriveable({x:x+lx*c+lz*s,z:z-lx*s+lz*c},.12))return false;
  return true;
}

/** Conservative swept footprint, including the arc travelled by turning corners. */
function sweep(state:DriveState,x:number,z:number,yaw:number):boolean {
  const angle=wrap(yaw-state.yaw),distance=Math.hypot(x-state.x,z-state.z)+Math.abs(angle)*2.52;
  const count=Math.max(1,Math.ceil(distance/.055));
  for(let i=1;i<=count;i++){const t=i/count;if(!clearAt(state.x+(x-state.x)*t,state.z+(z-state.z)*t,state.yaw+angle*t))return false;}
  return true;
}

export type VehicleBody = {position:{x:number;z:number};yaw:number;width:number;length:number};

export function besideVehicle(point:{x:number;z:number},car:VehicleBody,radius:number){
  const x=point.x-car.position.x,z=point.z-car.position.z,c=Math.cos(car.yaw),s=Math.sin(car.yaw);
  return Math.abs(x*c-z*s)<car.width/2+radius && Math.abs(x*s+z*c)<car.length/2+radius;
}

function hitsVehicle(x:number,z:number,yaw:number,car:VehicleBody){
  const dx=car.position.x-x,dz=car.position.z-z;
  if(Math.hypot(dx,dz)>2.52+Math.hypot(car.width,car.length)/2)return false;
  const c=Math.cos(yaw),s=Math.sin(yaw),cc=Math.cos(car.yaw),ss=Math.sin(car.yaw);
  const parallel=Math.abs(c*cc+s*ss),cross=Math.abs(s*cc-c*ss),w=car.width/2,l=car.length/2;
  return Math.abs(dx*c-dz*s)<HALF_WIDTH+w*parallel+l*cross &&
    Math.abs(dx*s+dz*c)<HALF_LENGTH+l*parallel+w*cross &&
    Math.abs(dx*cc-dz*ss)<w+HALF_WIDTH*parallel+HALF_LENGTH*cross &&
    Math.abs(dx*ss+dz*cc)<l+HALF_LENGTH*parallel+HALF_WIDTH*cross;
}

/** Pure arcade bicycle model. Hitches are bounded; no rendered frame can tunnel. */
export function stepDriving(state:DriveState,input:DriveInput,dt:number,traffic:readonly VehicleBody[]=[]):DriveState {
  const next={...state};
  if(!Number.isFinite(dt)||dt<=0)return next;
  if(![state.x,state.z,state.yaw,state.speed,state.steer,state.odometer].every(Number.isFinite))return next;
  const throttle=clamp(finite(input.throttle),-1,1),steer=clamp(finite(input.steer),-1,1);
  let remaining=Math.min(dt,1);
  while(remaining>1e-10) {
    const h=Math.min(STEP,remaining);remaining-=h;
    const oldSpeed=next.speed;
    next.steer=steer+(next.steer-steer)*Math.exp(-9*h);
    if(input.brake)next.speed=toward(next.speed,0,9*h);
    else if(Math.abs(throttle)>.001)next.speed=clamp((next.speed-4*throttle/.18)*Math.exp(-.18*h)+4*throttle/.18,-4,11);
    else {const sign=Math.sign(next.speed);next.speed=sign*Math.max(0,(Math.abs(next.speed)+.8/.18)*Math.exp(-.18*h)-.8/.18);}
    if(Math.abs(next.speed)<.004)next.speed=0;
    const speed=(oldSpeed+next.speed)/2;
    const wheelAngle=next.steer*.55/(1+Math.abs(speed)*.075);
    const turn=speed/2.5*Math.tan(wheelAngle)*h;
    const yaw=wrap(next.yaw+turn),mid=next.yaw+turn/2;
    const x=next.x+Math.sin(mid)*speed*h,z=next.z+Math.cos(mid)*speed*h;
    if(speed===0)continue;
    if(!traffic.some(car=>hitsVehicle(x,z,yaw,car))&&sweep(next,x,z,yaw)){next.odometer+=Math.hypot(x-next.x,z-next.z);next.x=x;next.z=z;next.yaw=yaw;}
    else next.speed=0;
  }
  return next;
}

/** Walkable dismount points outside the body; fast-moving cars cannot be exited. */
export function findSafeVehicleExit(state:DriveState,traffic:readonly VehicleBody[]=[]):{x:number;z:number}|null {
  if(![state.x,state.z,state.yaw,state.speed].every(Number.isFinite)||Math.abs(state.speed)>.8)return null;
  const c=Math.cos(state.yaw),s=Math.sin(state.yaw);
  for(const [side,forward] of [[-1.95,0],[1.95,0],[-1.95,-1],[1.95,-1],[0,-3.1],[0,3.1]]) {
    const x=state.x+side*c+forward*s,z=state.z-side*s+forward*c;
    if(!cityWalkable({x,z},.34)||traffic.some(car=>besideVehicle({x,z},car,.34)))continue;
    // Check the short dismount path from the outside edge of the car as well.
    const fraction=Math.abs(side)>0?HALF_WIDTH/Math.abs(side):HALF_LENGTH/Math.abs(forward);
    let clear=true;
    for(let t=fraction;t<=1;t+=.06)if(!cityWalkable({x:state.x+(x-state.x)*t,z:state.z+(z-state.z)*t},.26)){clear=false;break;}
    if(clear)return {x,z};
  }
  return null;
}
