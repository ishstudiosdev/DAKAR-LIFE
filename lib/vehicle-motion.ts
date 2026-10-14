import { isRoad, type CityMap, type Point, type RidePlan } from './isometric-world';
const roadTile=(city:CityMap,p:Point)=>Number.isInteger(p.x)&&Number.isInteger(p.y)&&isRoad(city,p.x,p.y);
export function validRoadRide(city:CityMap,plan:RidePlan):boolean {
  if(!roadTile(city,plan.pickup)||!roadTile(city,plan.dropoff)||!plan.route.length)return false;
  let previous=plan.pickup;
  for(const p of plan.route){if(!roadTile(city,p)||Math.abs(p.x-previous.x)+Math.abs(p.y-previous.y)!==1)return false;previous=p;}
  return previous.x===plan.dropoff.x&&previous.y===plan.dropoff.y;
}
/** Consume distance one cardinal road segment at a time, including at low FPS.
 * Mutates only the ride's private route copy; never cuts diagonally across a turn. */
export function advanceRoadVehicle(city:CityMap,from:Point,route:Point[],dt:number,speed:number){
  let point={...from},heading:Point|undefined;
  const traversed:Point[]=[];
  if(!Number.isFinite(dt)||!Number.isFinite(speed)||dt<0||speed<0)return {point,heading,traversed,blocked:true};
  let budget=dt*speed;
  while(route.length&&budget>0){
    const target=route[0],dx=target.x-point.x,dy=target.y-point.y,d=Math.abs(dx)+Math.abs(dy);
    if(!roadTile(city,target)||!isRoad(city,Math.round(point.x),Math.round(point.y))||Math.abs(dx)>1e-8&&Math.abs(dy)>1e-8||d>1.000001)
      return {point,heading,traversed,blocked:true};
    if(d<1e-8){point={...target};route.shift();continue;}
    heading={x:Math.sign(dx),y:Math.sign(dy)};
    const distance=Math.min(budget,d);
    point={x:point.x+dx/d*distance,y:point.y+dy/d*distance};
    budget-=distance;traversed.push({...point});
    if(distance===d){point={...target};route.shift();}
  }
  return {point,heading,traversed,blocked:false};
}
