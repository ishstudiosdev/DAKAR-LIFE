import { cityPath, pedestrianWalkable, type CityMap, type Point } from "./isometric-world";
import type { Resident } from "./residents";
import { advanceWorld3DRoute } from "./world-3d-motion";

/** Keep 3D residents strolling on the same safe pedestrian network as the 2D city. */
export function advanceWorld3DResident(resident: Resident, map: CityMap, seconds: number, random = Math.random): Point {
  if (resident.path.length) {
    const heading = advanceWorld3DRoute(resident.position, resident.path, seconds, 1.4);
    if (heading.x || heading.y) resident.facing = heading;
    if (!resident.path.length) resident.wait = 1.5 + random() * 4;
    return heading;
  }
  resident.wait -= seconds;
  if (resident.wait > 0) return { x: 0, y: 0 };
  for (let tries = 0; tries < 6 && !resident.path.length; tries++) {
    const target = {
      x: Math.round(resident.position.x + (random() - 0.5) * 16),
      y: Math.round(resident.position.y + (random() - 0.5) * 16),
    };
    if (pedestrianWalkable(map, target.x, target.y))
      resident.path = cityPath(map, resident.position, target);
  }
  if (!resident.path.length) resident.wait = 1;
  return { x: 0, y: 0 };
}
