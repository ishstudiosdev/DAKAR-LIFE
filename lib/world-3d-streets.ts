import { CITY_H, CITY_W, isBeach, isRoad, isWater, pedestrianWalkable, type CityMap, type Point } from "./isometric-world";

/** Every sea tile in the shared map, including the curved northeast coastline. */
export function waterTiles(): Point[] {
  const tiles: Point[] = [];
  for (let y = 0; y < CITY_H; y++) for (let x = 0; x < CITY_W; x++) {
    if (isWater(x, y)) tiles.push({ x, y });
  }
  return tiles;
}

/** The three authored shore areas; never paint sand over the sea. */
export function beachTiles(): Point[] {
  const tiles: Point[] = [];
  for (let y = 0; y < CITY_H; y++) for (let x = 0; x < CITY_W; x++) {
    if (isBeach(x, y)) tiles.push({ x, y });
  }
  return tiles;
}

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

/** Sparse curb-side lamp positions, kept apart and off the pedestrian centreline. */
export function streetLampSites(map: CityMap): Point[] {
  const sites: Point[] = [];
  for (const tile of sidewalkTiles(map)) {
    if ((tile.x + tile.y * 2) % 13 !== 0) continue;
    if (sites.some((site) => Math.hypot(site.x - tile.x, site.y - tile.y) < 7)) continue;
    const edge = isRoad(map, tile.x + 1, tile.y) ? { x: 0.38, y: 0 }
      : isRoad(map, tile.x - 1, tile.y) ? { x: -0.38, y: 0 }
      : isRoad(map, tile.x, tile.y + 1) ? { x: 0, y: 0.38 }
      : { x: 0, y: -0.38 };
    sites.push({ x: tile.x + 0.5 + edge.x, y: tile.y + 0.5 + edge.y });
  }
  return sites;
}
