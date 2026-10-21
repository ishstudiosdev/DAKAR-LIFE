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
];
export const SHOP_OBSTACLES: Footprint[] = [
  SHOP_COUNTER,
  { x: 3, y: 0, w: 4, d: 1 },
  ...SHOP_DISPLAYS.map(footprint),
];
export const SHOP_STOPS: Record<string, Point> = {
  "iso-sofa": { x: 3, y: 5 },
  "iso-table": { x: 6, y: 5 },
  "iso-plant": { x: 7, y: 7 },
  "iso-lamp": { x: 2, y: 2 },
  moussa: { x: 5, y: 3 },
  exit: SHOP_EXIT,
};
export const DECOR_DESCRIPTIONS: Record<string, string> = {
  "iso-chair": "Une chaise solide pour s’asseoir à la maison.",
  "iso-tv": "Place ce téléviseur chez toi pour regarder des programmes depuis un siège.",
  "iso-sofa":
    "Un canapé aux tons de sable, avec des coussins tissés. Assieds-toi, détends-toi, ou regarde la télé si tu en as installé une.",
  "iso-table":
    "Une table en bois avec son chemin de table. Prépare un repas au réfrigérateur, puis mange-le ici.",
  "iso-plant":
    "Une touche de verdure pour ton premier appartement. Décoratif, sans entretien ni coût supplémentaire.",
  "iso-lamp":
    "Une lampe tressée à la lumière dorée. Allume-la ou éteins-la chez toi, gratuitement.",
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
