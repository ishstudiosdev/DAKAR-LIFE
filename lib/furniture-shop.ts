import type { Point, Footprint } from "./isometric-world";
import { DECOR, footprint, type FurniturePlacement } from "./home-layout";

export const SHOP_SPAWN: Point = { x: 5, y: 8 };
export const SHOP_EXIT: Point = { x: 5, y: 9 };
export const SHOP_COUNTER: Footprint = { x: 3, y: 1, w: 4, d: 2 };
export const SHOP_DISPLAYS: FurniturePlacement[] = [
  { id: "iso-sofa", x: 1, y: 4, rotation: 0 },
  { id: "iso-table", x: 7, y: 4, rotation: 0 },
  { id: "iso-plant", x: 8, y: 7, rotation: 0 },
  { id: "iso-lamp", x: 1, y: 2, rotation: 0 },
  { id: "iso-armchair", x: 4, y: 5, rotation: 0 },
  { id: "iso-tv", x: 4, y: 3, rotation: 0 },
  { id: "iso-bookshelf", x: 9, y: 7, rotation: 0 },
  { id: "iso-bed", x: 1, y: 7, rotation: 1 },
  { id: "iso-dresser", x: 6, y: 7, rotation: 0 },
];
export const SHOP_OBSTACLES: Footprint[] = [
  SHOP_COUNTER,
  { x: 3, y: 0, w: 4, d: 1 },
  ...SHOP_DISPLAYS.map(footprint),
];
export const SHOP_STOPS: Record<string, Point> = {
  "iso-sofa": { x: 3, y: 5 },
  "iso-table": { x: 6, y: 5 },
  "iso-plant": { x: 8, y: 6 },
  "iso-lamp": { x: 2, y: 2 },
  "iso-armchair": { x: 4, y: 7 },
  "iso-tv": { x: 5, y: 4 },
  "iso-bookshelf": { x: 8, y: 8 },
  "iso-bed": { x: 4, y: 8 },
  "iso-dresser": { x: 6, y: 8 },
  moussa: { x: 7, y: 3 },
  exit: SHOP_EXIT,
};
export const DECOR_DESCRIPTIONS: Record<string, string> = {
  "iso-sofa":
    "Un canapé aux tons de sable, avec des coussins tissés. Installe-toi pour retrouver 25 points d’humeur en 5 secondes.",
  "iso-table":
    "Une table en bois avec son chemin de table. Chez toi, un encas coûte 500 VCFA et restaure 30 points de faim.",
  "iso-plant":
    "Une touche de verdure pour ton premier appartement. Décoratif, sans entretien ni coût supplémentaire.",
  "iso-lamp":
    "Une lampe tressée à la lumière dorée. Allume-la ou éteins-la chez toi, gratuitement.",
  "iso-armchair": "Un fauteuil profond inspiré des salons dakarois. S’y asseoir rend 18 points d’humeur.",
  "iso-tv": "Un grand écran connecté à DakarPlay. Regarder une émission rend 22 points d’humeur.",
  "iso-bookshelf": "Une bibliothèque en bois avec romans, albums et magazines. Lire rend 16 points d’humeur et 6 d’énergie.",
  "iso-bed": "Un vrai lit premium avec tête de lit et linge matelassé. Dormir rend 45 points d’énergie.",
  "iso-dresser": "Une commode fabriquée à Thiès pour ranger tes tenues et donner du caractère à la chambre.",
};
// A pure quote makes ownership and affordability rules independently testable.
export function furnitureQuote(
  id: string,
  inventory: string[],
  balance: number,
) {
  const product = DECOR.find((item) => item.id === id);
  if (!product)
    return { ok: false as const, reason: "Cet article n’est pas disponible." };
  if (inventory.includes(id))
    return { ok: false as const, reason: "Déjà dans tes affaires." };
  if (!Number.isFinite(balance) || balance < product.price)
    return {
      ok: false as const,
      reason: "Il te manque des VCFA pour cet article.",
    };
  return { ok: true as const, product, balanceAfter: balance - product.price };
}
