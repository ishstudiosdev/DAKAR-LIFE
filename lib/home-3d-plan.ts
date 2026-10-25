import { type Point, type Footprint } from "./isometric-world";

export type HomeRoom = { name: string; x: number; y: number; w: number; d: number };
export type HomeBuiltIn = Footprint & { kind: "table" | "bed" | "sofa" | "planter" | "vanity" };
export type HomeWall = Footprint & { id: string; exterior: boolean };
export type HomeDoor = Footprint & { id: string; rooms: [string, string] };
export const HOME_ACTOR_RADIUS = 0.3;
const wallsByPlan = new WeakMap<HomeRoom[], HomeWall[]>();
const builtInsByPlan = new WeakMap<HomeRoom[], HomeBuiltIn[]>();

/** The original 10×10 furnishing grid remains the anchor for saved layouts. */
export function home3DPlan(_home: string, _mansionFloors = 0): HomeRoom[] {
  return [
    { name: "Chambre", x: 0, y: 0, w: 4.5, d: 5.5 },
    { name: "Salle de bains", x: 0, y: 5.5, w: 4.5, d: 4.5 },
    { name: "Cuisine à aménager", x: 4.5, y: 0, w: 5.5, d: 5.5 },
    { name: "Salon", x: 4.5, y: 5.5, w: 5.5, d: 4.5 },
  ];
}

/** Openings are aligned to integer standing centres for click navigation. */
export function home3DDoors(_rooms: HomeRoom[]): HomeDoor[] {
  return [
    { id: "bedroom-door", x: 4.42, y: 1.2, w: 0.16, d: 1.6, rooms: ["Chambre", "Cuisine à aménager"] },
    { id: "bathroom-door", x: 4.42, y: 7.2, w: 0.16, d: 1.6, rooms: ["Salle de bains", "Salon"] },
    { id: "living-door", x: 5.2, y: 5.42, w: 1.6, d: 0.16, rooms: ["Salon", "Cuisine à aménager"] },
    { id: "entry-door", x: 4.2, y: 9.92, w: 1.6, d: 0.16, rooms: ["Salon", "Extérieur"] },
  ];
}

/** Rendering and collision share these rectangles; cutaway walls stay physically solid. */
export function home3DWallSegments(rooms: HomeRoom[]): HomeWall[] {
  const cached = wallsByPlan.get(rooms);
  if (cached) return cached;
  const wall = (id: string, x: number, y: number, w: number, d: number, exterior = false): HomeWall => ({ id, x, y, w, d, exterior });
  const walls = [
    wall("north", -0.08, -0.08, 10.16, 0.16, true),
    wall("west", -0.08, 0, 0.16, 10, true),
    wall("east", 9.92, 0, 0.16, 10, true),
    wall("entry-left", 0, 9.92, 4.2, 0.16, true),
    wall("entry-right", 5.8, 9.92, 4.2, 0.16, true),
    wall("bedroom-north", 4.42, 0, 0.16, 1.2),
    wall("central-divider", 4.42, 2.8, 0.16, 4.4),
    wall("bathroom-south", 4.42, 8.8, 0.16, 1.2),
    wall("bedroom-bathroom", 0, 5.42, 4.42, 0.16),
    wall("living-left", 4.58, 5.42, 0.62, 0.16),
    wall("living-right", 6.8, 5.42, 3.2, 0.16),
  ];
  wallsByPlan.set(rooms, walls);
  return walls;
}

/** Fixed living/bath furniture leaves all doorways and the future kitchen clear. */
export function home3DBuiltIns(rooms: HomeRoom[]): HomeBuiltIn[] {
  const cached = builtInsByPlan.get(rooms);
  if (cached) return cached;
  const builtIns: HomeBuiltIn[] = [
    { kind: "sofa", x: 8, y: 6, w: 2, d: 3 },
    { kind: "table", x: 7, y: 8, w: 1, d: 1 },
    { kind: "vanity", x: 0, y: 6, w: 2, d: 1 },
  ];
  builtInsByPlan.set(rooms, builtIns);
  return builtIns;
}

/** Legacy placement rectangles include a free approach edge for existing action stands. */
export function home3DFurnitureCollider(item: Footprint): Footprint {
  const inset = Math.min(0.32, item.w / 3, item.d / 3);
  return { x: item.x + inset, y: item.y + inset, w: item.w - inset * 2, d: item.d - inset * 2 };
}

export function home3DCollisionFootprints(rooms: HomeRoom[], furniture: Footprint[] = []): Footprint[] {
  return [
    ...home3DWallSegments(rooms),
    ...[{ x: 0, y: 0, w: 3, d: 4 }, { x: 0, y: 7, w: 3, d: 3 }, ...home3DBuiltIns(rooms), ...furniture].map(home3DFurnitureCollider),
  ];
}

function hits(x: number, y: number, rect: Footprint, radius: number): boolean {
  const dx = Math.max(rect.x - x, 0, x - rect.x - rect.w);
  const dy = Math.max(rect.y - y, 0, y - rect.y - rect.d);
  return dx * dx + dy * dy < radius * radius - 1e-9;
}

export function home3DBlocked(x: number, y: number, rooms: HomeRoom[], furniture: Footprint[] = [], radius = HOME_ACTOR_RADIUS): boolean {
  if (!Number.isFinite(x) || !Number.isFinite(y) || x < radius || y < radius || x > 10 - radius || y > 10 - radius) return true;
  return home3DCollisionFootprints(rooms, furniture).some((rect) => hits(x, y, rect, radius));
}

/** Sweep moves so keyboard steps and BFS edges cannot tunnel through thin walls. */
export function home3DCanMove(from: Point, to: Point, rooms: HomeRoom[], furniture: Footprint[] = [], radius = HOME_ACTOR_RADIUS): boolean {
  if (![from.x, from.y, to.x, to.y, radius].every(Number.isFinite) || radius <= 0) return false;
  const steps = Math.max(1, Math.ceil(Math.hypot(to.x - from.x, to.y - from.y) / 0.08));
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    if (home3DBlocked(from.x + (to.x - from.x) * t, from.y + (to.y - from.y) * t, rooms, furniture, radius)) return false;
  }
  return true;
}

export function home3DPath(from: Point, to: Point, rooms: HomeRoom[], furniture: Footprint[] = []): Point[] {
  const start = { x: Math.round(from.x), y: Math.round(from.y) };
  const end = { x: Math.round(to.x), y: Math.round(to.y) };
  if (home3DBlocked(end.x, end.y, rooms, furniture) || home3DBlocked(start.x, start.y, rooms, furniture)) return [];
  if (!home3DCanMove(from, start, rooms, furniture)) return [];
  const key = (p: Point) => `${p.x},${p.y}`;
  const queue = [start];
  const previous = new Map<string, Point | null>([[key(start), null]]);
  for (let i = 0; i < queue.length; i++) {
    const p = queue[i];
    if (p.x === end.x && p.y === end.y) {
      const path: Point[] = [];
      for (let cursor: Point | null = p; cursor && key(cursor) !== key(start); cursor = previous.get(key(cursor)) ?? null) path.unshift(cursor);
      if (Math.hypot(from.x - start.x, from.y - start.y) > 0.001) path.unshift(start);
      return path;
    }
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      const next = { x: p.x + dx, y: p.y + dy };
      if (!previous.has(key(next)) && home3DCanMove(p, next, rooms, furniture)) {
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
