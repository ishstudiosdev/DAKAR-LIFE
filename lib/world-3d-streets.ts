import { CITY_H, CITY_W, isRoad, pedestrianWalkable, type CityMap, type Point } from "./isometric-world";

/** Walkable street-edge tiles; the same map drives pedestrian routing and 3D paving. */
export function sidewalkTiles(map: CityMap): Point[] {
  const tiles: Point[] = [];
  for (let y = 1; y < CITY_H - 1; y++) for (let x = 1; x < CITY_W - 1; x++) {
    if (!pedestrianWalkable(map, x, y) || isRoad(map, x, y)) continue;
    if (isRoad(map, x - 1, y) || isRoad(map, x + 1, y) || isRoad(map, x, y - 1) || isRoad(map, x, y + 1))
      tiles.push({ x, y });
  }
  return tiles;
}
