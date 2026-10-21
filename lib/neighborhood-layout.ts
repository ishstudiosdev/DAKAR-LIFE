/** Metres; x is east, z is south. Rectangles use their minimum corner. */
export type NeighborhoodPoint = { x: number; z: number };
export type NeighborhoodRect = NeighborhoodPoint & { w: number; d: number };
export type NeighborhoodRoad = NeighborhoodRect & { id: string; label: string; kind: 'main' | 'side' };
export type NeighborhoodPath = NeighborhoodRect & { id: string; label: string; kind: 'sidewalk' | 'lane' | 'square' | 'promenade' | 'crossing' };
export type NeighborhoodBlock = NeighborhoodRect & { id: string; label: string; color: number };
export type NeighborhoodBuilding = NeighborhoodRect & {
  id: string; label: string; blockId: string; height: number; color: number;
  facing: 'north' | 'south' | 'east' | 'west'; entrance: NeighborhoodPoint;
  enterable?: 'home' | 'cafe' | 'market' | 'clothing' | 'studio';
  asset?: { pack: string; model: string };
  use?: 'home' | 'shop' | 'civic' | 'apartment';
  rowId?: string;
};
export type NeighborhoodProp = NeighborhoodRect & {
  id: string; kind: 'stall' | 'bench' | 'goal' | 'tree' | 'stop' | 'sign' | 'garden' | 'statue'; height: number; color: number;
};
export type NeighborhoodLayout = {
  id: string; name: string; width: number; depth: number; spawn: NeighborhoodPoint;
  roads: NeighborhoodRoad[]; blocks: NeighborhoodBlock[]; paths: NeighborhoodPath[];
  buildings: NeighborhoodBuilding[]; props: NeighborhoodProp[];
  expansions: (NeighborhoodPoint & { id: string; label: string })[];
};

const road = (id: string, label: string, x: number, z: number, w: number, d: number, kind: NeighborhoodRoad['kind'] = 'side'): NeighborhoodRoad => ({ id, label, x, z, w, d, kind });
const path = (id: string, label: string, x: number, z: number, w: number, d: number, kind: NeighborhoodPath['kind'] = 'lane'): NeighborhoodPath => ({ id, label, x, z, w, d, kind });
const building = (id: string, label: string, blockId: string, x: number, z: number, w: number, d: number, height: number, color: number, facing: NeighborhoodBuilding['facing'], ex: number, ez: number, enterable?: NeighborhoodBuilding['enterable'], model = 'House'): NeighborhoodBuilding => ({ id, label, blockId, x, z, w, d, height, color, facing, entrance: { x: ex, z: ez }, ...(enterable ? { enterable } : {}), asset: model === 'Shop' ? { pack: 'buildings', model: '1Story__Texture_Yellow' } : { pack: 'houses', model } });
const prop = (id: string, kind: NeighborhoodProp['kind'], x: number, z: number, w: number, d: number, height: number, color: number): NeighborhoodProp => ({ id, kind, x, z, w, d, height, color });

export const NEIGHBORHOOD_LAYOUT: NeighborhoodLayout = {
  id: 'quartier-des-alizes-v2', name: 'Quartier des Alizes', width: 192, depth: 160,
  spawn: { x: 124, z: 80 },
  roads: [
    road('commercial', 'Avenue des Alizes', 20, 70, 172, 8, 'main'),
    road('market-street', 'Rue du Marche', 58, 0, 6, 160),
    road('courtyard-street', 'Rue des Cours', 104, 0, 6, 160),
    road('north-street', 'Rue des Balcons', 146, 0, 6, 70),
  ],
  blocks: [
    { id: 'coastal', label: '1 - Coastal terraces', x: 20, z: 8, w: 36, d: 58, color: 0xd9d1b3 },
    { id: 'market', label: '2 - Market street', x: 66, z: 8, w: 36, d: 58, color: 0xe1c7a4 },
    { id: 'courtyards', label: '3 - Courtyard terraces', x: 112, z: 8, w: 32, d: 58, color: 0xc8d1b2 },
    { id: 'apartments', label: '4 - Shopfronts and balconies', x: 154, z: 8, w: 36, d: 58, color: 0xc4c8d1 },
    { id: 'music', label: '5 - Music plaza', x: 22, z: 82, w: 34, d: 71, color: 0xd3bcac },
    { id: 'mosque', label: '6 - Community plaza', x: 66, z: 82, w: 36, d: 71, color: 0xd8d6bf },
    { id: 'homes', label: '7 - Residential terraces', x: 112, z: 82, w: 32, d: 71, color: 0xc8d2bb },
    { id: 'football', label: '8 - Football and friends', x: 154, z: 84, w: 36, d: 69, color: 0xb8cbbb },
  ],
  paths: [
    path('promenade', 'Coastal promenade', 12, 0, 8, 160, 'promenade'),
    path('avenue-north', 'North commercial sidewalk', 20, 66, 172, 4, 'sidewalk'),
    path('avenue-south', 'South commercial sidewalk', 20, 78, 172, 4, 'sidewalk'),
    ...[56, 64, 102, 110].map(x => path('sidewalk-' + x, 'Street sidewalk', x, 0, 2, 160, 'sidewalk')),
    ...[144, 152].map(x => path('north-sidewalk-' + x, 'Balcony street sidewalk', x, 0, 2, 70, 'sidewalk')),
    path('south-lane', 'Pedestrian neighborhood link', 144, 82, 10, 75),
    path('north-link', 'North residential sidewalk', 20, 4, 172, 4, 'sidewalk'),
    path('south-link', 'South residential sidewalk', 20, 153, 172, 4, 'sidewalk'),
    path('coastal-terrace', 'Coastal courtyard', 36, 10, 18, 38, 'square'),
    path('coast-terrace-link', 'Coastal courtyard passage', 34, 46, 22, 4),
    path('market-square', 'Market garden plaza', 68, 16, 32, 30, 'square'),
    path('market-west-link', 'Market access', 66, 28, 2, 4),
    path('market-east-link', 'Market access', 100, 28, 2, 4),
    path('market-south-link', 'Market frontage connection', 98, 46, 4, 6),
    path('courtyard-square', 'Shared residential courtyard', 114, 26, 28, 22, 'square'),
    path('courtyard-west-link', 'Courtyard passage', 112, 34, 2, 4),
    path('courtyard-east-link', 'Courtyard passage', 142, 34, 2, 4),
    path('balcony-square', 'Balcony garden courtyard', 156, 28, 32, 18, 'square'),
    path('balcony-west-link', 'Balcony courtyard access', 154, 34, 2, 4),
    path('balcony-east-link', 'Balcony courtyard access', 188, 34, 4, 4),
    path('balcony-east-passage', 'Eastern pedestrian passage', 190, 8, 2, 58),
    path('music-square', 'Music garden plaza', 22, 100, 34, 50, 'square'),
    path('music-coast-link', 'Promenade plaza entrance', 20, 115, 2, 4),
    path('music-main-link', 'Plaza entrance', 52, 94, 4, 6),
    path('music-south-link', 'Plaza entrance', 36, 150, 4, 3),
    path('mosque-square', 'Community garden plaza', 68, 100, 32, 38, 'square'),
    path('mosque-west-link', 'Community plaza entrance', 66, 114, 2, 4),
    path('mosque-east-link', 'Community plaza entrance', 100, 114, 2, 4),
    path('mosque-main-link', 'Community plaza entrance', 98, 94, 4, 6),
    path('home-square', 'Shared family courtyard', 114, 102, 28, 30, 'square'),
    path('home-west-link', 'Family courtyard passage', 112, 114, 2, 4),
    path('home-east-link', 'Family courtyard passage', 142, 114, 2, 4),
    path('football-square', 'Neighborhood football pitch', 156, 96, 32, 22, 'square'),
    path('football-north', 'Football entrance', 170, 82, 4, 14),
    path('football-west', 'Pitch perimeter', 154, 96, 2, 58),
    path('football-east', 'Pitch perimeter', 188, 96, 3, 59),
    path('community-door', 'Community building access', 171, 118, 4, 13),
    ...[30, 82, 120, 166].map(x => path('crossing-' + x, 'Pedestrian crossing', x, 70, 4, 8, 'crossing')),
  ],
  buildings: [],
  props: [
    prop('stall-fruit', 'stall', 70, 20, 4, 3, 2.5, 0xc2a262),
    prop('stall-textile', 'stall', 92, 20, 4, 3, 2.5, 0x9daebc),
    prop('stall-vegetables', 'stall', 70, 39, 4, 3, 2.5, 0xa9b589),
    prop('stall-fish', 'stall', 92, 39, 4, 3, 2.5, 0xaaa99c),
    prop('coast-bench', 'bench', 13, 39, .7, 3, .85, 0x92795c),
    prop('music-bench', 'bench', 25, 119, 4, .7, .85, 0x92795c),
    prop('mosque-bench', 'bench', 71, 118, 4, .7, .85, 0x92795c),
    prop('pitch-bench', 'bench', 160, 121, 4, .7, .85, 0x92795c),
    prop('goal-west', 'goal', 158, 103, .4, 6, 2.2, 0xe0dfd2),
    prop('goal-east', 'goal', 185.6, 103, .4, 6, 2.2, 0xe0dfd2),
    prop('market-stop', 'stop', 68, 78.5, 4, 2.5, 2.7, 0x9aa8ac),
    prop('music-garden-nw', 'garden', 25, 104, 9, 7, .55, 0x789267),
    prop('music-garden-ne', 'garden', 44, 104, 9, 7, .55, 0x789267),
    prop('music-garden-sw', 'garden', 25, 139, 9, 7, .55, 0x789267),
    prop('music-garden-se', 'garden', 44, 139, 9, 7, .55, 0x789267),
    prop('music-statue', 'statue', 37.5, 123, 3, 3, 3.2, 0xa99578),
    prop('mosque-garden-nw', 'garden', 71, 104, 8, 6, .55, 0x789267),
    prop('mosque-garden-ne', 'garden', 89, 104, 8, 6, .55, 0x789267),
    prop('mosque-garden-sw', 'garden', 71, 127, 8, 6, .55, 0x789267),
    prop('mosque-garden-se', 'garden', 89, 127, 8, 6, .55, 0x789267),
    prop('mosque-statue', 'statue', 82.5, 117, 3, 3, 2.7, 0xb4a286),
    prop('market-garden', 'garden', 81, 23, 6, 5, .55, 0x789267),
    prop('market-statue', 'statue', 82.5, 34, 3, 3, 2.5, 0xb4a286),
    prop('court-garden', 'garden', 123, 31, 8, 6, .5, 0x789267),
    prop('family-garden', 'garden', 123, 111, 8, 8, .5, 0x789267),
    prop('balcony-garden', 'garden', 165, 32, 10, 7, .5, 0x789267),
    prop('coast-tree', 'tree', 43, 26, 1, 1, 6, 0x7a946a),
    prop('music-tree', 'tree', 27, 106, 1, 1, 6, 0x7a946a),
    prop('mosque-tree', 'tree', 73, 106, 1, 1, 6, 0x7a946a),
    prop('home-tree', 'tree', 125, 113, 1, 1, 5, 0x7a946a),
    prop('football-sign', 'sign', 179, 86, .3, 1.4, 2.2, 0x8c9f91),
  ],
  expansions: [
    { id: 'north', label: 'Northern neighborhoods', x: 107, z: 1 },
    { id: 'east', label: 'City expansion', x: 191, z: 74 },
    { id: 'south', label: 'Future neighborhoods', x: 61, z: 159 },
  ],
};

// Attached rows are authored once; adjacent footprints share exact party-wall coordinates.
const palette = [0xc8b39a, 0xb8c6ba, 0xd0b58f, 0xb8c1cb, 0xc7ad9e, 0xcac3a6];
const addRow = (rowId: string, blockId: string, x: number, z: number, frontages: number[], depth: number, facing: NeighborhoodBuilding['facing'], uses: NeighborhoodBuilding['use'][], overrides: Record<number, Partial<NeighborhoodBuilding>> = {}, height = 6.5) => {
  let offset = 0;
  frontages.forEach((frontage, i) => {
    const vertical = facing === 'east' || facing === 'west';
    const bx = x + (vertical ? 0 : offset), bz = z + (vertical ? offset : 0);
    const w = vertical ? depth : frontage, d = vertical ? frontage : depth;
    const use = uses[i] || 'home';
    const ex = facing === 'west' ? bx - 1.1 : facing === 'east' ? bx + w + 1.1 : bx + w / 2;
    const ez = facing === 'north' ? bz - 1.1 : facing === 'south' ? bz + d + 1.1 : bz + d / 2;
    const item = building(rowId + '-' + i, use === 'shop' ? 'Neighborhood shop ' + (i + 1) : 'Terrace home ' + (i + 1), blockId, bx, bz, w, d, height, palette[i % palette.length], facing, ex, ez, undefined, use === 'shop' ? 'Shop' : use === 'apartment' ? 'Flat2' : 'House' + (i % 4 + 2));
    NEIGHBORHOOD_LAYOUT.buildings.push({ ...item, use, rowId, ...overrides[i] });
    offset += frontage;
  });
};
addRow('coastal-avenue', 'coastal', 22, 52, [12, 12, 10], 14, 'south', ['shop', 'shop', 'shop'], { 0: { id: 'cafe', label: 'Cafe de la Brise', enterable: 'cafe' } }, 4);
addRow('coastal-homes', 'coastal', 20, 10, [12, 12, 12], 14, 'west', ['home', 'home', 'home'], {}, 6.5);
addRow('market-avenue', 'market', 66, 52, [6, 6, 6, 6, 6, 6], 14, 'south', Array(6).fill('shop'), {
  1: { id: 'market-shop', label: 'Market grocery', enterable: 'market' },
  4: { id: 'clothing', label: 'Clothing and wax fabrics', enterable: 'clothing' },
});
addRow('courtyard-north', 'courtyards', 112, 8, [8, 8, 8, 8], 14, 'north', ['shop', 'home', 'home', 'home']);
addRow('courtyard-avenue', 'courtyards', 112, 52, [8, 8, 8, 8], 14, 'south', ['home', 'home', 'home', 'shop']);
addRow('balcony-avenue', 'apartments', 154, 52, [6, 6, 6, 6, 6, 6], 14, 'south', Array(6).fill('shop'), {}, 10);
addRow('balcony-north', 'apartments', 154, 8, [9, 9, 9, 9], 14, 'north', Array(4).fill('apartment'), {}, 10);
addRow('music-avenue', 'music', 22, 82, [14, 10, 10], 12, 'north', ['civic', 'shop', 'shop'], { 0: { id: 'studio', label: 'Teranga music studio', enterable: 'studio' } }, 4);
addRow('family-avenue', 'homes', 112, 82, [8, 8, 8, 8], 14, 'north', ['shop', 'home', 'home', 'home'], { 1: { id: 'player-home', label: 'Your home', enterable: 'home' } });
addRow('family-south', 'homes', 112, 139, [8, 8, 8, 8], 14, 'south', ['home', 'home', 'home', 'shop']);
NEIGHBORHOOD_LAYOUT.buildings.push(
  { ...building('neighborhood-mosque', 'Neighborhood mosque', 'mosque', 68, 82, 30, 12, 8, 0xd6d6bc, 'north', 83, 80.9, undefined, 'Flat'), use: 'civic' },
  { ...building('community-classroom', 'Community hall', 'mosque', 68, 138, 30, 15, 4, 0xb7c3b4, 'north', 83, 136.9, undefined, 'Flat'), use: 'civic' },
  { ...building('football-community', 'Football clubhouse', 'football', 161, 131, 24, 15, 4.1, 0xb3bfc2, 'north', 173, 129.9, undefined, 'Flat'), use: 'civic' },
);

export function neighborhoodPropIsSolid(prop: NeighborhoodProp): boolean {
  return prop.kind !== 'sign' && prop.kind !== 'stop';
}

/** Pull the orbit camera in before a facade; keep its near plane outside walls. */
export function neighborhoodCameraFraction(from: NeighborhoodPoint & { y: number }, to: NeighborhoodPoint & { y: number }, layout: NeighborhoodLayout = NEIGHBORHOOD_LAYOUT): number {
  const delta = { x: to.x - from.x, y: to.y - from.y, z: to.z - from.z };
  const length = Math.hypot(delta.x, delta.y, delta.z);
  if (length < .001) return 1;
  let nearest = 1;
  for (const b of layout.buildings) {
    const min = { x: b.x - .15, y: -.15, z: b.z - .15 };
    const max = { x: b.x + b.w + .15, y: b.height + .3, z: b.z + b.d + .15 };
    let enter = 0, exit = 1;
    for (const axis of ['x', 'y', 'z'] as const) {
      if (Math.abs(delta[axis]) < .00001) {
        if (from[axis] < min[axis] || from[axis] > max[axis]) { exit = -1; break; }
      } else {
        const a = (min[axis] - from[axis]) / delta[axis], c = (max[axis] - from[axis]) / delta[axis];
        enter = Math.max(enter, Math.min(a, c)); exit = Math.min(exit, Math.max(a, c));
      }
    }
    if (exit >= enter) nearest = Math.min(nearest, Math.max(0, enter - .15 / length));
  }
  return nearest;
}

function circleTouchesRect(x: number, z: number, radius: number, rect: NeighborhoodRect): boolean {
  const dx = x - Math.max(rect.x, Math.min(x, rect.x + rect.w));
  const dz = z - Math.max(rect.z, Math.min(z, rect.z + rect.d));
  return dx * dx + dz * dz <= radius * radius;
}

/** Primitive collision only: roads remain crossable and lawns remain walkable. */
export function neighborhoodWalkable(x: number, z: number, radius = 0.3, layout: NeighborhoodLayout = NEIGHBORHOOD_LAYOUT): boolean {
  if (![x, z, radius].every(Number.isFinite) || radius < 0 || x - radius < 12 || z - radius < 0 || x + radius > layout.width || z + radius > layout.depth) return false;
  return !layout.buildings.some(rect => circleTouchesRect(x, z, radius, rect)) &&
    !layout.props.some(rect => neighborhoodPropIsSolid(rect) && circleTouchesRect(x, z, radius, rect));
}

function clearSegment(a: NeighborhoodPoint, b: NeighborhoodPoint, layout: NeighborhoodLayout): boolean {
  const steps = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / 0.15));
  for (let i = 0; i <= steps; i++) {
    const t = i / steps;
    if (!neighborhoodWalkable(a.x + (b.x - a.x) * t, a.z + (b.z - a.z) * t, 0.3, layout)) return false;
  }
  return true;
}

// Layout edits create a new map object; immutable drafts can safely reuse grid edges.
const routeGrids = new WeakMap<NeighborhoodLayout, { traversable: Int8Array; edges: Int8Array }>();

/** Cardinal metre-grid BFS, with collision-checked links to exact endpoints. */
export function neighborhoodPath(from: NeighborhoodPoint, to: NeighborhoodPoint, layout: NeighborhoodLayout = NEIGHBORHOOD_LAYOUT): NeighborhoodPoint[] | null {
  if (!neighborhoodWalkable(from.x, from.z, 0.3, layout) || !neighborhoodWalkable(to.x, to.z, 0.3, layout)) return null;
  if (Math.hypot(to.x - from.x, to.z - from.z) < 0.001) return [{ ...from }];
  const width = Math.floor(layout.width) + 1, depth = Math.floor(layout.depth) + 1;
  const key = (p: NeighborhoodPoint) => p.z * width + p.x;
  const point = (index: number): NeighborhoodPoint => ({ x: index % width, z: Math.floor(index / width) });
  const nearest = (p: NeighborhoodPoint): NeighborhoodPoint | undefined => {
    const candidates: NeighborhoodPoint[] = [];
    for (let dz = -2; dz <= 2; dz++) for (let dx = -2; dx <= 2; dx++) candidates.push({ x: Math.round(p.x) + dx, z: Math.round(p.z) + dz });
    return candidates.sort((a, b) => Math.hypot(a.x - p.x, a.z - p.z) - Math.hypot(b.x - p.x, b.z - p.z)).find(q => clearSegment(p, q, layout));
  };
  const start = nearest(from), end = nearest(to);
  if (!start || !end) return null;
  const count = width * depth, parent = new Int32Array(count).fill(-1);
  let grid = routeGrids.get(layout);
  if (!grid) { grid = { traversable: new Int8Array(count), edges: new Int8Array(count * 4) }; routeGrids.set(layout, grid); }
  const { traversable, edges } = grid;
  const queue = new Int32Array(count), startKey = key(start), endKey = key(end);
  let head = 0, tail = 0;
  parent[startKey] = startKey; queue[tail++] = startKey;
  while (head < tail && parent[endKey] < 0) {
    const index = queue[head++], current = point(index);
    const directions = [[1, 0], [-1, 0], [0, 1], [0, -1]];
    for (let direction = 0; direction < directions.length; direction++) {
      const [dx, dz] = directions[direction];
      const next = { x: current.x + dx, z: current.z + dz };
      if (next.x < 0 || next.z < 0 || next.x >= width || next.z >= depth) continue;
      const nextKey = key(next);
      if (parent[nextKey] >= 0) continue;
      if (!traversable[nextKey]) traversable[nextKey] = neighborhoodWalkable(next.x, next.z, 0.3, layout) ? 1 : -1;
      if (traversable[nextKey] < 0) continue;
      const edge = index * 4 + direction;
      if (!edges[edge]) {
        edges[edge] = clearSegment(current, next, layout) ? 1 : -1;
        edges[nextKey * 4 + (direction ^ 1)] = edges[edge];
      }
      if (edges[edge] < 0) continue;
      parent[nextKey] = index; queue[tail++] = nextKey;
    }
  }
  if (parent[endKey] < 0) return null;
  const result: NeighborhoodPoint[] = [];
  for (let index = endKey; ; index = parent[index]) { result.push(point(index)); if (index === startKey) break; }
  result.reverse();
  if (Math.hypot(result[0].x - from.x, result[0].z - from.z) > 0.001) result.unshift({ ...from });
  if (Math.hypot(result[result.length - 1].x - to.x, result[result.length - 1].z - to.z) > 0.001) result.push({ ...to });
  return result;
}
