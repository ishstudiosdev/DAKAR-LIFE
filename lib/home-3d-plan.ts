import { blocked, type Point, type Footprint } from "./isometric-world";

export type HomeRoom = { name: string; x: number; y: number; w: number; d: number };
export type HomeBuiltIn = Footprint & { kind: "table" | "bed" | "sofa" | "planter" };
const builtInsByPlan = new WeakMap<HomeRoom[], HomeBuiltIn[]>();

/** The original 10×10 furnishing grid remains the anchor for saved layouts. */
export function home3DPlan(home: string, mansionFloors = 0): HomeRoom[] {
  const rooms: HomeRoom[] = [{ name: "Pièce principale", x: 0, y: 0, w: 10, d: 10 }];
  if (home !== "Chambre de bonne" || mansionFloors) rooms.push({ name: "Coin repas", x: 10, y: 4, w: 4, d: 6 });
  if (["Studio", "Appartement", "Villa"].includes(home) || mansionFloors) rooms.push({ name: "Chambre", x: 3, y: 10, w: 7, d: 4 });
  if (["Appartement", "Villa"].includes(home) || mansionFloors) rooms.push({ name: "Salon", x: 10, y: 10, w: 5, d: 5 });
  if (home === "Villa" || mansionFloors) rooms.push({ name: "Terrasse", x: 3, y: 14, w: 7, d: 4 });
  return rooms;
}

/** Fixtures added with larger homes; keep the central doorways and room centres open. */
export function home3DBuiltIns(rooms: HomeRoom[]): HomeBuiltIn[] {
  const cached = builtInsByPlan.get(rooms);
  if (cached) return cached;
  const builtIns = rooms.flatMap((room): HomeBuiltIn[] => {
    if (room.name === "Coin repas") return [{ kind: "table", x: 12, y: 4, w: 1, d: 2 }];
    if (room.name === "Chambre") return [{ kind: "bed", x: 4, y: 10, w: 2, d: 2 }];
    if (room.name === "Salon") return [{ kind: "sofa", x: 13, y: 11, w: 2, d: 1 }];
    if (room.name === "Terrasse") return [{ kind: "planter", x: 3, y: 16, w: 1, d: 1 }];
    return [];
  });
  builtInsByPlan.set(rooms, builtIns);
  return builtIns;
}

export function home3DBlocked(x: number, y: number, rooms: HomeRoom[], furniture: Footprint[] = []): boolean {
  if (!rooms.some((r) => x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.d)) return true;
  if (home3DBuiltIns(rooms).some((item) => x >= item.x && x < item.x + item.w && y >= item.y && y < item.y + item.d)) return true;
  if (x < 10 && y < 10) return blocked(x, y, true, furniture);
  return false;
}

export function home3DPath(from: Point, to: Point, rooms: HomeRoom[], furniture: Footprint[] = []): Point[] {
  const start = { x: Math.round(from.x), y: Math.round(from.y) };
  const end = { x: Math.round(to.x), y: Math.round(to.y) };
  if (home3DBlocked(end.x, end.y, rooms, furniture)) return [];
  const key = (p: Point) => `${p.x},${p.y}`;
  const queue = [start];
  const previous = new Map<string, Point | null>([[key(start), null]]);
  for (let i = 0; i < queue.length; i++) {
    const p = queue[i];
    if (p.x === end.x && p.y === end.y) {
      const path: Point[] = [];
      for (let cursor: Point | null = p; cursor && key(cursor) !== key(start); cursor = previous.get(key(cursor)) ?? null) path.unshift(cursor);
      return path;
    }
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const next = { x: p.x + dx, y: p.y + dy };
      if (!home3DBlocked(next.x, next.y, rooms, furniture) && !previous.has(key(next))) {
        previous.set(key(next), p);
        queue.push(next);
      }
    }
  }
  return [];
}

/** Find a reachable standing tile on any side of a placed piece of furniture. */
export function home3DFurnitureApproach(from: Point, item: Footprint, rooms: HomeRoom[], furniture: Footprint[]): { stand: Point; path: Point[] } | null {
  const candidates: Point[] = [];
  for (let x = item.x; x < item.x + item.w; x++) {
    candidates.push({ x, y: item.y - 1 }, { x, y: item.y + item.d });
  }
  for (let y = item.y; y < item.y + item.d; y++) {
    candidates.push({ x: item.x - 1, y }, { x: item.x + item.w, y });
  }
  let best: { stand: Point; path: Point[] } | null = null;
  for (const stand of candidates) {
    if (home3DBlocked(stand.x, stand.y, rooms, furniture)) continue;
    const path = home3DPath(from, stand, rooms, furniture);
    if (!path.length && Math.hypot(from.x - stand.x, from.y - stand.y) >= 0.6) continue;
    if (!best || path.length < best.path.length) best = { stand, path };
  }
  return best;
}
