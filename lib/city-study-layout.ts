export type StudyPoint = { x: number; z: number };
export type StudyObstacle = { x: number; z: number; w: number; d: number };
export type StudyBuilding = {
  id: string; name: string; owner: string; activity: string; block: "market" | "garden";
  x: number; z: number; w: number; d: number; floors: number; facing: 1 | -1;
  wall: string; trim: string; roof: "hip" | "terrace" | "pergola"; type: "cafe" | "fashion" | "market" | "records" | "garage" | "salon" | "studio" | "dance" | "home";
};
export const STUDY_BUILDINGS: StudyBuilding[] = [
  { id: "cafe", name: "Café Teranga", owner: "Awa", activity: "Café Touba · serve the terrace", block: "market", x: -29, z: -17, w: 12, d: 13, floors: 2, facing: 1, wall: "#eedab9", trim: "#3b766b", roof: "hip", type: "cafe" },
  { id: "fashion", name: "Atelier Ndeye", owner: "Ndeye", activity: "Wax fabrics · custom tailoring", block: "market", x: -16.5, z: -16, w: 11, d: 11, floors: 2, facing: 1, wall: "#d5b5a3", trim: "#3b7d7a", roof: "terrace", type: "fashion" },
  { id: "sandaga-market", name: "Halles de Sandaga", owner: "Fatou", activity: "Spices, produce · negotiate a market order", block: "market", x: -2, z: -18, w: 16, d: 15, floors: 1, facing: 1, wall: "#dfbf85", trim: "#a7523e", roof: "hip", type: "market" },
  { id: "record-shop", name: "Disques Dakar", owner: "Aziz", activity: "Vinyl records · mix a DJ set", block: "market", x: 12, z: -16, w: 10, d: 11, floors: 2, facing: 1, wall: "#ead5bb", trim: "#a34f4c", roof: "pergola", type: "records" },
  { id: "car", name: "Garage Mamadou", owner: "Mamadou", activity: "Vehicles · assist in the workshop", block: "market", x: 27, z: -17, w: 16, d: 13, floors: 1, facing: 1, wall: "#aebdb5", trim: "#426465", roof: "terrace", type: "garage" },
  { id: "home-terranga", name: "Maison des bougainvilliers", owner: "Residential study", activity: "Living room · kitchen · shaded veranda", block: "garden", x: -28, z: 19, w: 13, d: 13, floors: 2, facing: -1, wall: "#e3baa4", trim: "#526c73", roof: "hip", type: "home" },
  { id: "salon", name: "Salon Marième", owner: "Marième", activity: "Braids & styling · prepare appointments", block: "garden", x: -14.5, z: 17, w: 11, d: 9, floors: 2, facing: -1, wall: "#e6d1ba", trim: "#8c625f", roof: "terrace", type: "salon" },
  { id: "recording-studio", name: "Studio Mbalax", owner: "Wally", activity: "Music production · record a jingle", block: "garden", x: 10, z: 18, w: 11, d: 11, floors: 2, facing: -1, wall: "#b8ccc3", trim: "#365d70", roof: "pergola", type: "studio" },
  { id: "dance-school", name: "Maison du sabar", owner: "Ndeye Fall", activity: "Dance & drums · teach sabar", block: "garden", x: 24, z: 19, w: 14, d: 13, floors: 1, facing: -1, wall: "#dbb67e", trim: "#925c42", roof: "hip", type: "dance" },
  { id: "home-jardin", name: "Maison du jardin", owner: "Residential study", activity: "Family home · garden courtyard", block: "garden", x: -17, z: 32, w: 12, d: 8, floors: 1, facing: -1, wall: "#e1d7bd", trim: "#628171", roof: "hip", type: "home" },
];
export const STUDY_BOUNDS = { minX: -45, maxX: 45, minZ: -43, maxZ: 43 };
export const STUDY_SPAWN: StudyPoint = { x: -18, z: -6 };
export function studyEntrance(b: StudyBuilding): StudyPoint {
  return { x: b.x, z: b.z + b.facing * (b.d / 2 + 1.3) };
}
export function studyWalls(b: StudyBuilding): StudyObstacle[] {
  const zFront = b.z + b.facing * b.d / 2;
  const door = b.type === "garage" ? 5 : b.type === "market" ? 3.2 : 1.7;
  return [
    { x: b.x - b.w / 2, z: b.z - b.d / 2, w: .26, d: b.d },
    { x: b.x + b.w / 2 - .26, z: b.z - b.d / 2, w: .26, d: b.d },
    { x: b.x - b.w / 2, z: b.z - b.facing * b.d / 2 - .13, w: b.w, d: .26 },
    { x: b.x - b.w / 2, z: zFront - .13, w: (b.w - door) / 2, d: .26 },
    { x: b.x + door / 2, z: zFront - .13, w: (b.w - door) / 2, d: .26 },
  ];
}
export function studyWalkable(p: StudyPoint, obstacles: StudyObstacle[], radius = .3) {
  if (p.x < STUDY_BOUNDS.minX + radius || p.x > STUDY_BOUNDS.maxX - radius || p.z < STUDY_BOUNDS.minZ + radius || p.z > STUDY_BOUNDS.maxZ - radius) return false;
  return !obstacles.some(o => p.x + radius > o.x && p.x - radius < o.x + o.w && p.z + radius > o.z && p.z - radius < o.z + o.d);
}
/** Four-neighbour search with radius-aware cells; final segment is collision checked. */
export function studyPath(from: StudyPoint, to: StudyPoint, obstacles: StudyObstacle[]): StudyPoint[] | null {
  if (!studyWalkable(to, obstacles)) return null;
  const step = .5, width = 181, depth = 173;
  const cell = (p: StudyPoint) => [Math.round((p.x + 45) / step), Math.round((p.z + 43) / step)] as const;
  const point = (x: number, z: number): StudyPoint => ({ x: x * step - 45, z: z * step - 43 });
  const start = cell(from), finish = cell(to), startId = start[1] * width + start[0], endId = finish[1] * width + finish[0];
  const seen = new Int32Array(width * depth).fill(-2); seen[startId] = -1;
  const queue = [startId];
  for (let i = 0; i < queue.length; i++) {
    const id = queue[i], x = id % width, z = Math.floor(id / width);
    if (id === endId) {
      const result: StudyPoint[] = [to]; let cursor = id;
      while (cursor !== startId && cursor >= 0) { result.push(point(cursor % width, Math.floor(cursor / width))); cursor = seen[cursor]; }
      return result.reverse();
    }
    for (const [dx, dz] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const nx = x + dx, nz = z + dz, next = nz * width + nx;
      if (nx < 0 || nz < 0 || nx >= width || nz >= depth || seen[next] !== -2) continue;
      if (!studyWalkable(point(nx, nz), obstacles, .35)) continue;
      seen[next] = id; queue.push(next);
    }
  }
  return null;
}
