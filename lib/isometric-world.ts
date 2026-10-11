export type Point = { x: number; y: number };
export type Place = {
  id: string;
  name: string;
  seller: string;
  role: string;
  x: number;
  y: number;
  w: number;
  d: number;
  color: string;
  kind: "home" | "food" | "fashion" | "furniture" | "car";
};
export const WORLD_SIZE = 36;
export const PLACES: Place[] = [
  {
    id: "home",
    name: "Chez toi",
    seller: "",
    role: "Ton premier chez-toi à Grand Dakar",
    x: 5,
    y: 5,
    w: 5,
    d: 5,
    color: "#e6bc80",
    kind: "home",
  },
  {
    id: "cafe",
    name: "Café Teranga",
    seller: "Awa",
    role: "Café Touba, fataya et bonnes nouvelles",
    x: 13,
    y: 5,
    w: 5,
    d: 4,
    color: "#dc906e",
    kind: "food",
  },
  {
    id: "fashion",
    name: "Atelier Ndeye",
    seller: "Ndeye",
    role: "Des couleurs qui te ressemblent",
    x: 23,
    y: 5,
    w: 5,
    d: 4,
    color: "#80a99e",
    kind: "fashion",
  },
  {
    id: "furniture",
    name: "Maison & Teranga",
    seller: "Moussa",
    role: "Un petit changement, une nouvelle maison",
    x: 5,
    y: 24,
    w: 5,
    d: 5,
    color: "#d7ae6f",
    kind: "furniture",
  },
  {
    id: "car",
    name: "Garage Mamadou",
    seller: "Mamadou",
    role: "Ta première voiture commence ici",
    x: 24,
    y: 25,
    w: 6,
    d: 4,
    color: "#869da7",
    kind: "car",
  },
];
export const entrance = (p: Place): Point => ({
  x: p.x + Math.floor(p.w / 2),
  y: p.y + p.d + 1,
});
export type Footprint = { x: number; y: number; w: number; d: number };
export function blocked(
  x: number,
  y: number,
  inside: boolean | "shop" = false,
  furniture: Footprint[] = [],
): boolean {
  if (inside === "shop")
    return (
      x < 0 ||
      y < 0 ||
      x >= 10 ||
      y >= 10 ||
      furniture.some(
        (p) => x >= p.x && x < p.x + p.w && y >= p.y && y < p.y + p.d,
      )
    );
  if (inside)
    return (
      x < 0 ||
      y < 0 ||
      x >= 10 ||
      y >= 10 ||
      (y < 4 && (x < 3 || x > 6)) ||
      (x < 3 && y >= 7) ||
      furniture.some(
        (p) => x >= p.x && x < p.x + p.w && y >= p.y && y < p.y + p.d,
      )
    );
  return (
    x < 1 ||
    y < 1 ||
    x >= WORLD_SIZE - 1 ||
    y >= WORLD_SIZE - 1 ||
    PLACES.some(
      (p) => x >= p.x && x < p.x + p.w && y >= p.y && y < p.y + p.d,
    ) ||
    (x >= 16 && x <= 19 && y >= 16 && y <= 19)
  );
}
// Four-neighbour BFS guarantees no diagonal clipping through shop corners.
export function findPath(
  from: Point,
  to: Point,
  inside: boolean | "shop" = false,
  furniture: Footprint[] = [],
): Point[] {
  const start = { x: Math.round(from.x), y: Math.round(from.y) };
  const end = { x: Math.round(to.x), y: Math.round(to.y) };
  if (blocked(end.x, end.y, inside, furniture)) return [];
  const key = (p: Point) => `${p.x},${p.y}`;
  const queue = [start],
    visited = new Map<string, Point | null>([[key(start), null]]);
  for (let i = 0; i < queue.length; i++) {
    const p = queue[i];
    if (key(p) === key(end)) {
      const path: Point[] = [];
      let cursor: Point | null = p;
      while (cursor && key(cursor) !== key(start)) {
        path.unshift(cursor);
        cursor = visited.get(key(cursor)) ?? null;
      }
      return path;
    }
    for (const [dx, dy] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ]) {
      const next = { x: p.x + dx, y: p.y + dy };
      if (
        !blocked(next.x, next.y, inside, furniture) &&
        !visited.has(key(next))
      ) {
        visited.set(key(next), p);
        queue.push(next);
      }
    }
  }
  return [];
}
export function project(p: Point, angle: number): Point {
  let { x, y } = p;
  for (let i = 0; i < angle; i++) [x, y] = [-y, x];
  return { x: (x - y) * 32, y: (x + y) * 16 };
}
export function unproject(p: Point, angle: number): Point {
  let x = p.x / 64 + p.y / 32,
    y = p.y / 32 - p.x / 64;
  for (let i = 0; i < angle; i++) [x, y] = [y, -x];
  return { x, y };
}
export function district(p: Point) {
  if (p.x > 12 && p.x < 23 && p.y > 12 && p.y < 23) return "Parc de la Teranga";
  return p.y < 18
    ? p.x < 18
      ? "Grand Dakar"
      : "Médina · Sandaga"
    : p.x < 18
      ? "Parcelles Assainies"
      : "Ouakam";
}
