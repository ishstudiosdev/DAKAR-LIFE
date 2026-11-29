import type { VenueConfig } from './venues';
import type { Point } from './isometric-world';
import { entrance, pedestrianWalkable, isRoad, type Place, type CityMap } from './isometric-world';

/** Feet and a small personal-space radius must clear real room fixtures.
 * Preserve the interaction stop and room layout; move only the host actor. */
export function npcHostAnchor(config:VenueConfig, radius=.28):Point {
  const stop=config.stops[config.sellerTarget];
  const clear=(p:Point)=>p.x>=radius && p.y>=radius && p.x<=config.width-radius && p.y<=config.depth-radius &&
    !config.obstacles.some(r=>p.x+radius>r.x && p.x-radius<r.x+r.w && p.y+radius>r.y && p.y-radius<r.y+r.d);
  for(const distance of [.7,.9,1.15])for(const [dx,dy] of [[0,-1],[-1,0],[1,0],[0,1],[-.707,-.707],[.707,-.707],[-.707,.707],[.707,.707]]){
    const point={x:stop.x+dx*distance,y:stop.y+dy*distance};
    if(clear(point))return point;
  }
  if(clear(stop))return {...stop};
  throw new Error(`No safe NPC host anchor: ${config.placeId}`);
}

export function npcOutdoorAnchor(map:CityMap,place:Place):Point|null {
  const entry=entrance(place);
  for(const [dx,dy] of [[-1,0],[1,0],[0,1],[0,0],[0,-1]]){
    const point={x:entry.x+dx,y:entry.y+dy};
    if(pedestrianWalkable(map,point.x,point.y)&&!isRoad(map,point.x,point.y))return point;
  }
  return null;
}
