import type { Footprint, Point } from "./isometric-world";

export type CafeNeed = "hunger" | "energy" | "fun" | "social";
export const CAFE_MENU = [
  { id: "touba", icon: "☕", name: "Café Touba", description: "Café épicé au poivre de Guinée.", price: 700, gains: { energy: 18, social: 4 } },
  { id: "bissap", icon: "🌺", name: "Bissap frais", description: "Hibiscus, menthe et juste ce qu’il faut de sucre.", price: 900, gains: { energy: 8, fun: 10 } },
  { id: "fataya", icon: "🥟", name: "Trois fatayas", description: "Petits chaussons chauds avec sauce maison.", price: 1500, gains: { hunger: 28, fun: 4 } },
  { id: "thieb", icon: "🍛", name: "Thieboudienne", description: "Le plat du jour, poisson et légumes.", price: 3500, gains: { hunger: 48, social: 8 } },
] as const satisfies ReadonlyArray<{ id: string; icon: string; name: string; description: string; price: number; gains: Partial<Record<CafeNeed, number>> }>;

export const CAFE_SPAWN: Point = { x: 5, y: 8.7 };
export const CAFE_EXIT: Point = { x: 5, y: 9 };
export const CAFE_FIXTURES: Array<Footprint & { id: string }> = [
  { id: "counter", x: 6.2, y: 0.7, w: 3.2, d: 1.7 },
  { id: "table-1", x: 1.1, y: 4.1, w: 2.2, d: 2.1 },
  { id: "table-2", x: 5.6, y: 5, w: 2.2, d: 2.1 },
];
export const CAFE_OBSTACLES: Footprint[] = [
  ...CAFE_FIXTURES,
  { x: 0, y: 0, w: 10, d: 0.2 },
];
export const CAFE_STOPS: Record<string, Point> = {
  awa: { x: 5.8, y: 2.8 },
  "table-1": { x: 3.7, y: 5 },
  "table-2": { x: 5.1, y: 6 },
  exit: CAFE_EXIT,
};

export function cafeNeedsAfter(current: Record<CafeNeed, number>, gains: Partial<Record<CafeNeed, number>>) {
  const next = { ...current };
  for (const [key, gain] of Object.entries(gains) as [CafeNeed, number][])
    next[key] = Math.min(100, Math.max(0, current[key] + gain));
  return next;
}
