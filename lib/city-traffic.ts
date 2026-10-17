import {DISTRICTS,isRoad,roadPath,type CityMap,type Point} from './isometric-world';
import {VEHICLES,type Vehicle} from './garage';
export type TrafficCar={position:Point;heading:Point;route:Point[];cursor:number;speed:number;model:Vehicle;wait:number};
/** Two spaced cars per neighborhood on a closed, road-only circuit. */
export function createTraffic(city:CityMap):TrafficCar[] {
  const cars:TrafficCar[]=[];
  for(const district of DISTRICTS) {
    const vertical=district.roads.filter(r=>r.w===2).sort((a,b)=>a.x-b.x),horizontal=district.roads.filter(r=>r.d===2).sort((a,b)=>a.y-b.y);
    if(vertical.length<2||horizontal.length<2)continue;
    const points=[{x:vertical[0].x,y:horizontal[0].y},{x:vertical[1].x,y:horizontal[0].y},{x:vertical[1].x,y:horizontal[1].y},{x:vertical[0].x,y:horizontal[1].y}];
    const loop:Point[]=[points[0]];
    for(let i=0;i<4;i++)loop.push(...(roadPath(city,points[i],points[(i+1)%4])??[]));
    if(loop.length<8||!loop.every(p=>isRoad(city,p.x,p.y)))continue;
    loop.pop();
    for(let j=0;j<2;j++) {
      const start=Math.floor(loop.length*j/2),position={...loop[start]},next=loop[(start+1)%loop.length];
      const models=VEHICLES.filter(car=>car.colorKey==='light-blue');
      cars.push({position,heading:{x:next.x-position.x,y:next.y-position.y},route:loop,cursor:(start+1)%loop.length,speed:2.7+(cars.length%3)*.35,model:models[cars.length%models.length],wait:0});
    }
  }
  return cars;
}
export function advanceTraffic(cars:TrafficCar[],dt:number) {
  const step=Math.min(.05,Math.max(0,dt));
  for(const car of cars) {
    if(car.wait>0){car.wait-=step;continue;}
    const target=car.route[car.cursor],dx=target.x-car.position.x,dy=target.y-car.position.y,dist=Math.hypot(dx,dy);
    if(dist<.001){car.position.x=target.x;car.position.y=target.y;car.cursor=(car.cursor+1)%car.route.length;continue;}
    const amount=Math.min(dist,car.speed*step),nx=car.position.x+dx/dist*amount,ny=car.position.y+dy/dist*amount;
    // A following car waits instead of passing through a car already ahead.
    if(cars.some(other=>other!==car&&Math.hypot(other.position.x-nx,other.position.y-ny)<1.65&&Math.hypot(other.position.x-car.position.x,other.position.y-car.position.y)>Math.hypot(other.position.x-nx,other.position.y-ny)))continue;
    car.heading.x=dx/dist;car.heading.y=dy/dist;car.position.x=nx;car.position.y=ny;
  }
}
