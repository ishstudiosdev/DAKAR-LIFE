import { CAFE_EXIT, CAFE_OBSTACLES, CAFE_SPAWN, CAFE_STOPS } from "./cafe-teranga";
import { FASHION_SELECTION, FASHION_SHOP_EXIT, FASHION_SHOP_OBSTACLES, FASHION_SHOP_SPAWN, FASHION_SHOP_STOPS } from "./fashion-shop";
import { SHOP_EXIT, SHOP_OBSTACLES, SHOP_SPAWN, SHOP_STOPS } from "./furniture-shop";
import { SALON_EXIT, SALON_OBSTACLES, SALON_SPAWN, SALON_STOPS } from "./salon";
import { GARAGE_EXIT, GARAGE_OBSTACLES, GARAGE_SPAWN, GARAGE_STOPS } from "./garage";
import { SANDAGA_EXIT, SANDAGA_OBSTACLES, SANDAGA_SPAWN, SANDAGA_STOPS } from "./sandaga-workplace";
import { YOFF_EXIT, YOFF_OBSTACLES, YOFF_SPAWN, YOFF_STOPS } from "./yoff-workplace";
import { OFFICE_EXIT, OFFICE_OBSTACLES, OFFICE_SPAWN, OFFICE_STOPS } from "./office-workplace";
import { THEATRE_EXIT, THEATRE_OBSTACLES, THEATRE_SPAWN, THEATRE_STOPS } from "./theatre-workplace";
import type { Footprint, Point } from "./isometric-world";

export type VenueKind = "furniture" | "fashion" | "cafe" | "salon" | "garage" | "market" | "fishery" | "office" | "theatre";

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
};

/** Shared gameplay data for every walkable venue. Visual art stays in Scene. */
export const VENUES = {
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
  market: {
    kind: "market",
    placeId: "sandaga-market",
    area: "Marché Sandaga · Espace de travail",
    space: "work:sandaga-market-v1",
    sellerTarget: "fatou",
    sellerName: "Fatou",
    spawn: SANDAGA_SPAWN,
    exit: SANDAGA_EXIT,
    stops: SANDAGA_STOPS,
    obstacles: SANDAGA_OBSTACLES,
  },
  fishery: {
    kind: "fishery",
    placeId: "fish-market",
    area: "Quai de Yoff · Équipage de Mbaye",
    space: "work:yoff-fishery-v1",
    sellerTarget: "mbaye",
    sellerName: "Mbaye",
    spawn: YOFF_SPAWN,
    exit: YOFF_EXIT,
    stops: YOFF_STOPS,
    obstacles: YOFF_OBSTACLES,
  },
  office: {
    kind: "office",
    placeId: "tour-diallo",
    area: "Tour Diallo · Plateau",
    space: "work:tour-diallo-v1",
    sellerTarget: "diallo",
    sellerName: "M. Diallo",
    spawn: OFFICE_SPAWN,
    exit: OFFICE_EXIT,
    stops: OFFICE_STOPS,
    obstacles: OFFICE_OBSTACLES,
  },
  theatre: {
    kind: "theatre", placeId: "grand-theatre", area: "Grand Théâtre · Coulisses",
    space: "work:grand-theatre-v1", sellerTarget: "coumba", sellerName: "Coumba",
    spawn: THEATRE_SPAWN, exit: THEATRE_EXIT, stops: THEATRE_STOPS, obstacles: THEATRE_OBSTACLES,
  },
} satisfies Record<VenueKind, VenueConfig>;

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
