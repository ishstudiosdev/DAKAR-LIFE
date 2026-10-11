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
  kind: "home" | "food" | "fashion" | "furniture" | "car" | "landmark";
  /** Wall height in pixels; defaults to a two-storey shop. */
  h?: number;
  /** Menu line for food places. */
  offer?: string;
};
export type Footprint = { x: number; y: number; w: number; d: number };
export type Prop = Footprint & {
  kind: "fountain" | "stall" | "boat" | "bench" | "tower" | "parasol" | "statue";
  color?: string;
  h?: number;
};
export type NeighborhoodId =
  | "centre-ville"
  | "sandaga"
  | "plateau"
  | "almadies"
  | "yoff"
  | "grand-theatre";
export type Neighborhood = {
  id: NeighborhoodId;
  name: string;
  tagline: string;
  color: string;
  ground: [string, string];
  road: string;
  /** Two-tile-wide road bands; walkable, purely visual. */
  roads: { axis: "x" | "y"; at: number }[];
  /** Walkable ground patches drawn over the base tiles (parks, sand, plazas). */
  zones: (Footprint & { colors: [string, string] })[];
  water: Footprint[];
  places: Place[];
  /** Lot used for the player's home when this is their neighborhood. */
  home: Footprint;
  props: Prop[];
  trees: [number, number, boolean][];
  labels: [string, number, number][];
  spawn: Point;
};
export const WORLD_SIZE = 36;
const STALL_COLORS = ["#d14e3b", "#e8a72f", "#2d8a6e", "#3b6fb0"];
const stall = (x: number, y: number, i: number): Prop => ({
  kind: "stall",
  x,
  y,
  w: 1,
  d: 1,
  color: STALL_COLORS[i % STALL_COLORS.length],
});
export const NEIGHBORHOODS: Neighborhood[] = [
  {
    id: "centre-ville",
    name: "Centre Ville Park",
    tagline: "Le parc central où tout Dakar se retrouve",
    color: "#2d6a4f",
    ground: ["#e5d2af", "#dcc8a3"],
    road: "#777e79",
    roads: [
      { axis: "x", at: 11 },
      { axis: "x", at: 22 },
      { axis: "y", at: 11 },
      { axis: "y", at: 22 },
    ],
    zones: [
      { x: 13, y: 13, w: 9, d: 9, colors: ["#93ad69", "#9eb777"] },
      { x: 17, y: 13, w: 2, d: 9, colors: ["#e2cf9e", "#e2cf9e"] },
      { x: 13, y: 17, w: 9, d: 2, colors: ["#e2cf9e", "#e2cf9e"] },
    ],
    water: [],
    places: [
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
        offer: "☕ Café Touba & fataya",
      },
      {
        id: "wave",
        name: "Point Wave",
        seller: "Aïda",
        role: "Transferts, recharges et nouvelles du quartier",
        x: 24,
        y: 5,
        w: 5,
        d: 4,
        color: "#4fa9d8",
        kind: "landmark",
      },
    ],
    home: { x: 5, y: 5, w: 5, d: 5 },
    props: [
      { kind: "fountain", x: 16, y: 16, w: 4, d: 4 },
      { kind: "bench", x: 14, y: 15, w: 1, d: 2 },
      { kind: "bench", x: 20, y: 19, w: 1, d: 2 },
    ],
    trees: [
      [14, 14, true],
      [20, 14, true],
      [14, 20, true],
      [20, 20, true],
      [3, 12, false],
      [3, 20, false],
      [32, 8, true],
      [32, 22, true],
      [10, 32, true],
      [22, 32, true],
      [25, 2, false],
    ],
    labels: [["CENTRE VILLE PARK", 18, 13]],
    spawn: { x: 12, y: 17 },
  },
  {
    id: "sandaga",
    name: "Sandaga",
    tagline: "Commerce, foule et bonnes affaires",
    color: "#e8b52d",
    ground: ["#e3c48f", "#dab983"],
    road: "#9b7c62",
    roads: [
      { axis: "x", at: 11 },
      { axis: "y", at: 11 },
      { axis: "y", at: 23 },
    ],
    zones: [{ x: 13, y: 13, w: 10, d: 9, colors: ["#d8b98a", "#cfae7e"] }],
    water: [],
    places: [
      {
        id: "sandaga-market",
        name: "Marché Sandaga",
        seller: "Fatou",
        role: "Le grand marché de Dakar, ses tissus et ses épices",
        x: 14,
        y: 14,
        w: 8,
        d: 6,
        h: 96,
        color: "#c9643e",
        kind: "landmark",
      },
      {
        id: "fashion",
        name: "Atelier Ndeye",
        seller: "Ndeye",
        role: "Des couleurs qui te ressemblent",
        x: 4,
        y: 4,
        w: 5,
        d: 4,
        color: "#80a99e",
        kind: "fashion",
      },
    ],
    home: { x: 25, y: 4, w: 5, d: 5 },
    props: [
      ...[14, 16, 18, 20].flatMap((x, i) => [
        stall(x, 26, i),
        stall(x, 29, i + 1),
      ]),
      ...[15, 17, 19].map((y, i) => stall(4, y, i + 2)),
      ...[26, 28, 30].map((x, i) => stall(x, 15, i + 3)),
    ],
    trees: [
      [3, 12, true],
      [32, 8, true],
      [9, 32, false],
      [32, 31, true],
    ],
    labels: [["SANDAGA", 18, 12]],
    spawn: { x: 12, y: 17 },
  },
  {
    id: "plateau",
    name: "Plateau",
    tagline: "Bureaux, banques et grandes ambitions",
    color: "#d9783e",
    ground: ["#d3cec3", "#c8c3b8"],
    road: "#5f6566",
    roads: [
      { axis: "x", at: 11 },
      { axis: "x", at: 22 },
      { axis: "y", at: 11 },
      { axis: "y", at: 22 },
    ],
    zones: [{ x: 13, y: 13, w: 9, d: 9, colors: ["#e5ddcc", "#ddd3c0"] }],
    water: [],
    places: [
      {
        id: "tour-diallo",
        name: "Tour Diallo",
        seller: "M. Diallo",
        role: "Bureaux, banques et grandes ambitions",
        x: 4,
        y: 4,
        w: 5,
        d: 5,
        h: 150,
        color: "#5d7a99",
        kind: "landmark",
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
    ],
    home: { x: 4, y: 25, w: 5, d: 5 },
    props: [
      { kind: "tower", x: 14, y: 4, w: 5, d: 5, h: 130, color: "#7b8ea3" },
      { kind: "tower", x: 25, y: 4, w: 5, d: 5, h: 110, color: "#9aa7a0" },
      { kind: "tower", x: 14, y: 25, w: 5, d: 5, h: 90, color: "#a58f78" },
      { kind: "statue", x: 17, y: 17, w: 2, d: 2, h: 60 },
    ],
    trees: [
      [3, 12, false],
      [3, 20, false],
      [32, 8, false],
      [32, 20, false],
      [13, 13, false],
      [21, 13, false],
      [13, 21, false],
      [21, 21, false],
    ],
    labels: [["PLACE DE L'INDÉPENDANCE", 17, 13]],
    spawn: { x: 12, y: 17 },
  },
  {
    id: "almadies",
    name: "Almadies",
    tagline: "Océan, restaurants et nuits animées",
    color: "#c9573f",
    ground: ["#ecdcb4", "#e6d4a8"],
    road: "#7a7f7a",
    roads: [
      { axis: "y", at: 18 },
      { axis: "x", at: 14 },
    ],
    zones: [{ x: 0, y: 7, w: 36, d: 3, colors: ["#f2e3bd", "#efddb2"] }],
    water: [{ x: 0, y: 0, w: 36, d: 7 }],
    places: [
      {
        id: "la-pointe",
        name: "Restaurant La Pointe",
        seller: "Khady",
        role: "Poisson frais face à l'océan",
        x: 22,
        y: 11,
        w: 6,
        d: 4,
        color: "#e07a5f",
        kind: "food",
        offer: "🦞 Fruits de mer & bissap",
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
    ],
    home: { x: 24, y: 24, w: 5, d: 5 },
    props: [
      { kind: "parasol", x: 6, y: 8, w: 1, d: 1, color: "#e8a72f" },
      { kind: "parasol", x: 11, y: 8, w: 1, d: 1, color: "#d14e3b" },
      { kind: "parasol", x: 20, y: 8, w: 1, d: 1, color: "#2d8a6e" },
      { kind: "parasol", x: 28, y: 8, w: 1, d: 1, color: "#3b6fb0" },
    ],
    trees: [
      [3, 10, true],
      [9, 10, true],
      [17, 10, true],
      [31, 10, true],
      [3, 22, true],
      [32, 22, true],
      [10, 32, true],
      [22, 32, true],
    ],
    labels: [["PLAGE DES ALMADIES", 18, 8]],
    spawn: { x: 15, y: 19 },
  },
  {
    id: "yoff",
    name: "Yoff",
    tagline: "Plage, pêche et traditions léboues",
    color: "#3e9dad",
    ground: ["#e5d2af", "#dcc8a3"],
    road: "#857e74",
    roads: [
      { axis: "x", at: 12 },
      { axis: "y", at: 15 },
    ],
    zones: [{ x: 25, y: 0, w: 4, d: 36, colors: ["#f2e3bd", "#efddb2"] }],
    water: [{ x: 29, y: 0, w: 7, d: 36 }],
    places: [
      {
        id: "fish-market",
        name: "Marché aux poissons",
        seller: "Mbaye",
        role: "La pêche du jour, tout droit des pirogues",
        x: 16,
        y: 5,
        w: 6,
        d: 4,
        color: "#5b9bb0",
        kind: "food",
        offer: "🐟 Thiof grillé & attiéké",
      },
      {
        id: "arene-yoff",
        name: "Arène de Yoff",
        seller: "Pape",
        role: "Lutte, sabar et entraînement",
        x: 4,
        y: 22,
        w: 7,
        d: 6,
        h: 40,
        color: "#c98a4b",
        kind: "landmark",
      },
    ],
    home: { x: 4, y: 5, w: 5, d: 5 },
    props: [
      // Pirogues moored just offshore so they ride the swell.
      { kind: "boat", x: 30, y: 4, w: 1, d: 3, color: "#2f6a8f" },
      { kind: "boat", x: 31, y: 11, w: 1, d: 3, color: "#d14e3b" },
      { kind: "boat", x: 30, y: 19, w: 1, d: 3, color: "#e8a72f" },
      { kind: "boat", x: 31, y: 26, w: 1, d: 3, color: "#3e9d6e" },
    ],
    trees: [
      [22, 3, true],
      [22, 20, true],
      [10, 32, true],
      [2, 16, true],
      [20, 32, true],
    ],
    labels: [["PLAGE DE YOFF", 27, 16]],
    spawn: { x: 13, y: 16 },
  },
  {
    id: "grand-theatre",
    name: "Grand Théâtre",
    tagline: "Lumières, scène et soirées animées",
    color: "#b96291",
    ground: ["#e2d6c2", "#d9ccb6"],
    road: "#6f6a72",
    roads: [
      { axis: "y", at: 21 },
      { axis: "x", at: 30 },
    ],
    zones: [{ x: 10, y: 13, w: 16, d: 7, colors: ["#efe6d6", "#e6dccb"] }],
    water: [],
    places: [
      {
        id: "grand-theatre",
        name: "Grand Théâtre",
        seller: "Coumba",
        role: "Concerts, théâtre et soirées mbalax",
        x: 12,
        y: 4,
        w: 12,
        d: 7,
        h: 110,
        color: "#9a86b8",
        kind: "landmark",
      },
      {
        id: "dibiterie",
        name: "Dibiterie Chez Tapha",
        seller: "Tapha",
        role: "La meilleure dibi du quartier",
        x: 4,
        y: 24,
        w: 5,
        d: 4,
        color: "#b5653f",
        kind: "food",
        offer: "🍖 Dibi & oignons",
      },
    ],
    home: { x: 23, y: 24, w: 5, d: 5 },
    props: [{ kind: "fountain", x: 16, y: 15, w: 4, d: 4 }],
    trees: [
      [8, 14, false],
      [27, 14, false],
      [8, 19, false],
      [27, 19, false],
      [3, 3, true],
      [32, 3, true],
      [3, 33, true],
      [27, 33, true],
    ],
    labels: [["PLACE DU GRAND THÉÂTRE", 18, 13]],
    spawn: { x: 18, y: 21 },
  },
];
export const DEFAULT_NEIGHBORHOOD: NeighborhoodId = "centre-ville";
export function neighborhood(id: string): Neighborhood {
  return (
    NEIGHBORHOODS.find((n) => n.id === id) ??
    NEIGHBORHOODS.find((n) => n.id === DEFAULT_NEIGHBORHOOD)!
  );
}
const fold = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "");
/**
 * The player's home neighborhood. Saves made before neighborhoods existed only
 * stored the chosen name in `location`, so fall back to matching that.
 */
export function resolveNeighborhood(
  id: string | undefined,
  location?: string,
): NeighborhoodId {
  if (id && NEIGHBORHOODS.some((n) => n.id === id)) return id as NeighborhoodId;
  const byName = location
    ? NEIGHBORHOODS.find((n) => fold(n.name) === fold(location))
    : undefined;
  return byName?.id ?? DEFAULT_NEIGHBORHOOD;
}
export function homePlace(hood: NeighborhoodId): Place {
  const n = neighborhood(hood);
  return {
    id: "home",
    name: "Chez toi",
    seller: "",
    role: `Ton chez-toi à ${n.name}`,
    ...n.home,
    color: "#e6bc80",
    kind: "home",
  };
}
/** Places in a neighborhood; the home building only exists in the player's own. */
export function placesIn(hood: NeighborhoodId, homeHood: NeighborhoodId) {
  const n = neighborhood(hood);
  return hood === homeHood ? [homePlace(hood), ...n.places] : n.places;
}
export function outdoorObstacles(
  hood: NeighborhoodId,
  homeHood: NeighborhoodId,
): Footprint[] {
  const n = neighborhood(hood);
  return [...placesIn(hood, homeHood), ...n.water, ...n.props].map(
    ({ x, y, w, d }) => ({ x, y, w, d }),
  );
}
/** Finds a shop or landmark anywhere in the city. */
export function findPlace(id: string) {
  for (const n of NEIGHBORHOODS) {
    const place = n.places.find((p) => p.id === id);
    if (place) return { place, hood: n.id };
  }
  return undefined;
}
export const entrance = (p: Place): Point => ({
  x: p.x + Math.floor(p.w / 2),
  y: p.y + p.d + 1,
});
/**
 * Outdoors (`inside` false), `furniture` holds the neighborhood's obstacles
 * from `outdoorObstacles`.
 */
export function blocked(
  x: number,
  y: number,
  inside: boolean | "shop" = false,
  furniture: Footprint[] = [],
): boolean {
  const hit = furniture.some(
    (p) => x >= p.x && x < p.x + p.w && y >= p.y && y < p.y + p.d,
  );
  if (inside === "shop") return x < 0 || y < 0 || x >= 10 || y >= 10 || hit;
  if (inside)
    return (
      x < 0 ||
      y < 0 ||
      x >= 10 ||
      y >= 10 ||
      (y < 4 && (x < 3 || x > 6)) ||
      (x < 3 && y >= 7) ||
      hit
    );
  return (
    x < 1 || y < 1 || x >= WORLD_SIZE - 1 || y >= WORLD_SIZE - 1 || hit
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
