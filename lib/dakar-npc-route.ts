import {cityEntrance, cityWalkable, type CityBuilding, type Point} from './dakar-city-layout';

/** A short, clear pavement route alongside a building's entrance. */
export function dakarNpcRoute(building: CityBuilding): [Point, Point] | null {
  const start = cityEntrance(building);
  for (const direction of [1, -1]) {
    const end = {
      x: start.x + (building.facing % 2 ? 0 : direction * 1.8),
      z: start.z + (building.facing % 2 ? direction * 1.8 : 0),
    };
    // Checking only the endpoint misses obstacles between the two positions.
    const clear = Array.from({length: 19}, (_, i) => {
      const t = i / 18;
      return cityWalkable({x: start.x + (end.x - start.x) * t, z: start.z + (end.z - start.z) * t}, .3);
    }).every(Boolean);
    if (clear) return [start, end];
  }
  return null;
}
