import { CITY_H, CITY_W, pedestrianWalkable, type CityMap, type Point } from "./isometric-world";

/** Convert an intersection with the ground plane to a valid city walking tile. */
export function world3DGroundDestination(map: CityMap, worldX: number, worldZ: number): Point | null {
  if (!Number.isFinite(worldX) || !Number.isFinite(worldZ)) return null;
  const x = Math.floor(worldX + CITY_W / 2);
  const y = Math.floor(worldZ + CITY_H / 2);
  return pedestrianWalkable(map, x, y) ? { x, y } : null;
}
