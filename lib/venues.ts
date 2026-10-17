import { CAFE_EXIT, CAFE_OBSTACLES, CAFE_SPAWN, CAFE_STOPS } from "./cafe-teranga";
import { FASHION_SELECTION, FASHION_SHOP_EXIT, FASHION_SHOP_OBSTACLES, FASHION_SHOP_SPAWN, FASHION_SHOP_STOPS } from "./fashion-shop";
import { SHOP_EXIT, SHOP_OBSTACLES, SHOP_SPAWN, SHOP_STOPS } from "./furniture-shop";
import { SALON_EXIT, SALON_OBSTACLES, SALON_SPAWN, SALON_STOPS } from "./salon";
import { GARAGE_EXIT, GARAGE_OBSTACLES, GARAGE_SPAWN, GARAGE_STOPS } from "./garage";
import type { Footprint, Point } from "./isometric-world";
import { findPlace } from "./isometric-world";
import { BUSINESS_IDENTITIES } from "./business-identity";
import { businessInterior, type BusinessId } from "./business-interiors";

export type VenueKind = Exclude<BusinessId, "car"> | "garage";

export type VenueConfig = {
  kind: VenueKind;
  placeId: string;
  area: string;
  space: string;
  sellerTarget: string;
  sellerName: string;
  spawn: Point;
  exit: Point;
  stops: Record<string, Point>;
  obstacles: Footprint[];
  width: number;
  depth: number;
};

/** Shared gameplay data for every walkable venue. Visual art stays in Scene. */
const LEGACY_VENUES = {
  furniture: {
    kind: "furniture",
    placeId: "furniture",
    area: "Maison & Teranga · Chez Moussa",
    space: "shop:maison-teranga-v1",
    sellerTarget: "moussa",
    sellerName: "Moussa",
    spawn: SHOP_SPAWN,
    exit: SHOP_EXIT,
    stops: SHOP_STOPS,
    obstacles: SHOP_OBSTACLES,
  },
  fashion: {
    kind: "fashion",
    placeId: "fashion",
    area: "Atelier Ndeye · Sandaga",
    space: "shop:atelier-ndeye-v1",
    sellerTarget: "ndeye",
    sellerName: "Ndeye",
    spawn: FASHION_SHOP_SPAWN,
    exit: FASHION_SHOP_EXIT,
    stops: FASHION_SHOP_STOPS,
    obstacles: FASHION_SHOP_OBSTACLES,
  },
  cafe: {
    kind: "cafe",
    placeId: "cafe",
    area: "Café Teranga · Centre Ville Park",
    space: "shop:cafe-teranga-v1",
    sellerTarget: "awa",
    sellerName: "Awa",
    spawn: CAFE_SPAWN,
    exit: CAFE_EXIT,
    stops: CAFE_STOPS,
    obstacles: CAFE_OBSTACLES,
  },
  salon: {
    kind: "salon",
    placeId: "salon",
    area: "Salon Marième · Centre Ville Park",
    space: "shop:salon-marieme-v1",
    sellerTarget: "marieme",
    sellerName: "Marième",
    spawn: SALON_SPAWN,
    exit: SALON_EXIT,
    stops: SALON_STOPS,
    obstacles: SALON_OBSTACLES,
  },
  garage: {
    kind: "garage",
    placeId: "car",
    area: "Garage Mamadou · Plateau",
    space: "shop:garage-mamadou-v1",
    sellerTarget: "mamadou",
    sellerName: "Mamadou",
    spawn: GARAGE_SPAWN,
    exit: GARAGE_EXIT,
    stops: GARAGE_STOPS,
    obstacles: GARAGE_OBSTACLES,
  },
};

export const VENUES = Object.fromEntries(Object.keys(BUSINESS_IDENTITIES).map((placeId) => {
  const id = placeId as BusinessId;
  const kind = id === "car" ? "garage" : id;
  const room = businessInterior(id);
  const old = LEGACY_VENUES[kind as keyof typeof LEGACY_VENUES];
  const place = findPlace(id)!.place;
  const exit = { x: room.width / 2, y: room.depth - 1 };
  const sellerTarget = old?.sellerTarget ?? "host";
  const config: VenueConfig = {
    kind, placeId: id, area: place.name, space: `shop:${id}-interior-v2`,
    sellerTarget, sellerName: old?.sellerName ?? place.seller,
    width: room.width, depth: room.depth,
    spawn: { x: exit.x, y: exit.y - .3 }, exit,
    stops: { ...(old?.stops ?? { host: {x:room.width/2,y:4}, activity: {x:room.width/2,y:room.depth-3} }), exit },
    obstacles: [...room.fixtures, {x:0,y:0,w:room.width,d:.2}, {x:0,y:0,w:.2,d:room.depth}],
  };
  return [kind, config];
})) as Record<VenueKind, VenueConfig>;

const VENUE_BY_PLACE = new Map(
  Object.values(VENUES).map((config) => [config.placeId, config.kind]),
);

export function venue(kind: VenueKind): VenueConfig {
  return VENUES[kind];
}

export function venueForPlace(placeId: string): VenueKind | null {
  return VENUE_BY_PLACE.get(placeId) ?? null;
}

/** Which catalogue item a venue target opens; sellers only open their panel. */
export function venueSelection(kind: VenueKind, target: string): string | null {
  const config = venue(kind);
  if (target === config.sellerTarget || target === "exit") return null;
  if (kind === "fashion") return FASHION_SELECTION[target] ?? null;
  return target;
}

/** Four-neighbor routing through the actual room, including larger halls. */
export function venuePath(config: VenueConfig, from: Point, to: Point): Point[] {
  const start = {x:Math.round(from.x),y:Math.round(from.y)};
  const end = {x:Math.round(to.x),y:Math.round(to.y)};
  const blocked = (p: Point) => p.x < 0 || p.y < 0 || p.x >= config.width || p.y >= config.depth ||
    config.obstacles.some(r => p.x >= r.x && p.y >= r.y && p.x < r.x+r.w && p.y < r.y+r.d);
  if(blocked(start) || blocked(end)) return [];
  const key = (p:Point) => `${p.x},${p.y}`;
  const queue = [start], visited = new Map<string,Point|null>([[key(start),null]]);
  for(let i=0;i<queue.length;i++) {
    const p=queue[i];
    if(key(p)===key(end)) {
      const path:Point[]=[]; let cursor:Point|null=p;
      while(cursor && key(cursor)!==key(start)){path.unshift(cursor);cursor=visited.get(key(cursor))??null;}
      return path;
    }
    for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]) {
      const next={x:p.x+dx,y:p.y+dy};
      if(!blocked(next)&&!visited.has(key(next))){visited.set(key(next),p);queue.push(next);}
    }
  }
  return [];
}
