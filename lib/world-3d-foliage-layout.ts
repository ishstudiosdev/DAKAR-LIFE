import { CITY_W, DISTRICTS, isBeach, isRoad, isWater, type CityMap, type Footprint } from "./isometric-world";
import { sidewalkTiles } from "./world-3d-streets";

export type FoliageModel = "PalmTree_1" | "PalmTree_2" | "PalmTree_3" | "NormalTree_3" | "NormalTree_5"
  | "Bush" | "Bush_Small" | "Bush_Flowers" | "Grass_Large" | "Grass_Small" | "Grass_Large_Extruded"
  | "Plant_1" | "Flower_1_Clump" | "Flower_2_Clump";
export type FoliagePlacement = { model: FoliageModel; x: number; y: number; height: number; rotation: number; elevation?: number };

const inside = (r: Footprint, x: number, y: number, margin = 0) =>
  x >= r.x - margin && x < r.x + r.w + margin && y >= r.y - margin && y < r.y + r.d + margin;
const noise = (x: number, y: number, salt: number) => {
  const value = Math.sin(x * 127.1 + y * 311.7 + salt * 74.7) * 43758.5453;
  return value - Math.floor(value);
};
export function isLawnColor(hex: string): boolean {
  const color = Number.parseInt(hex.replace("#", ""), 16);
  const r = color >> 16 & 255, g = color >> 8 & 255, b = color & 255;
  return g - r > 20 && g - b > 20;
}

/** Resolve overlapping authored patches once: a tile has exactly one top surface. */
export function world3DZoneTiles(map: CityMap): { x: number; y: number; color: string; lawn: boolean }[] {
  const tiles = [];
  for (const district of DISTRICTS) {
    for (let y = district.bounds.y; y < district.bounds.y + district.bounds.d; y++) {
      for (let x = district.bounds.x; x < district.bounds.x + district.bounds.w; x++) {
        if (isRoad(map, x, y) || isWater(x, y) || isBeach(x, y)) continue;
        const zone = [...district.zones].reverse().find(rect => inside(rect, x + 0.5, y + 0.5));
        if (zone) tiles.push({ x, y, color: zone.colors[0], lawn: isLawnColor(zone.colors[0]) });
      }
    }
  }
  return tiles;
}

/** Decorative only: use the existing map, leave collision and every pedestrian route intact. */
export function world3DFoliageLayout(map: CityMap): FoliagePlacement[] {
  const result: FoliagePlacement[] = [];
  const sidewalks = new Set(sidewalkTiles(map).map(p => Math.floor(p.y) * CITY_W + Math.floor(p.x)));
  // Reserve every home lot, including the lots in the other neighborhoods.
  const footprints = DISTRICTS.flatMap(d => [...d.places, ...d.props, d.home]);
  const doorways = DISTRICTS.flatMap(d => [...d.places, d.home]).map(place => ({
    x: place.x + Math.floor(place.w / 2), y: place.y + place.d, w: 1, d: 1,
  }));
  const clear = (x: number, y: number, margin = 0.32) => {
    const ix = Math.floor(x), iy = Math.floor(y);
    return !isWater(ix, iy) && !isBeach(ix, iy) && !isRoad(map, ix, iy)
      && !sidewalks.has(iy * CITY_W + ix) && !map.solid[iy * CITY_W + ix]
      && !footprints.some(rect => inside(rect, x, y, margin))
      && !doorways.some(rect => inside(rect, x, y, 0.15));
  };
  const add = (model: FoliageModel, x: number, y: number, height: number, salt: number) => {
    result.push({ model, x, y, height, rotation: noise(x, y, salt) * Math.PI * 2 });
  };
  for (const district of DISTRICTS) {
    for (const [tx, ty, palm] of district.trees) {
      const x = tx + 0.5, y = ty + 0.5;
      const variants: FoliageModel[] = palm ? ["PalmTree_1", "PalmTree_2", "PalmTree_3"] : ["NormalTree_3", "NormalTree_5"];
      add(variants[Math.floor(noise(x, y, 1) * variants.length)], x, y,
        (palm ? 5.8 : 4.6) + noise(x, y, 2) * 1.3, 3);
      // Small planted islands around existing trunks; no new obstacles on walking routes.
      for (let n = 0; n < 9; n++) {
        const angle = n * 2.39996 + noise(x, y, 4) * 6.28;
        const radius = n < 2 ? 0.68 : 0.48 + noise(x + n, y, 5) * 0.65;
        const px = x + Math.cos(angle) * radius, py = y + Math.sin(angle) * radius;
        if (!clear(px, py, n < 2 ? 0.55 : 0.32)) continue;
        add(n < 2 ? (n ? "Bush_Small" : "Bush") : n % 2 ? "Grass_Small" : "Grass_Large",
          px, py, n < 2 ? 0.3 + noise(px, py, 6) * 0.15 : 0.13 + noise(px, py, 7) * 0.12, 8);
      }
    }
    for (let x = district.bounds.x + 1; x < district.bounds.x + district.bounds.w - 1; x++) {
      for (let y = district.bounds.y + 1; y < district.bounds.y + district.bounds.d - 1; y++) {
        // Last painted patch wins, so paths drawn across a lawn stay clear.
        const zone = [...district.zones].reverse().find(rect => inside(rect, x + 0.5, y + 0.5));
        if (!zone || !isLawnColor(zone.colors[0])) continue;
        for (let n = 0; n < 3; n++) {
          const px = x + 0.18 + noise(x, y, 10 + n) * 0.64;
          const py = y + 0.18 + noise(x, y, 14 + n) * 0.64;
          if (!clear(px, py) || district.trees.some(([tx, ty]) => Math.hypot(px - tx - 0.5, py - ty - 0.5) < 0.38)) continue;
          const top = [...district.zones].reverse().find(rect => inside(rect, px, py));
          if (!top || !isLawnColor(top.colors[0])) continue;
          const variation = noise(px, py, 19);
          const model: FoliageModel = variation > 0.97 ? "Bush_Flowers" : variation > 0.91 ? "Flower_1_Clump"
            : variation > 0.85 ? "Flower_2_Clump" : n === 0 ? "Grass_Large_Extruded" : n === 1 ? "Grass_Large" : "Grass_Small";
          add(model, px, py, (variation > 0.85 ? 0.24 : 0.1) + noise(px, py, 21) * 0.13, 22);
        }
      }
    }
  }
  return result;
}
