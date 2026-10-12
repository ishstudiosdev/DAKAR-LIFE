import type { Footprint, Point } from "./isometric-world";

export const FASHION_SHOP_SPAWN: Point = { x: 5, y: 8.6 };
export const FASHION_SHOP_EXIT: Point = { x: 5, y: 9 };
export const FASHION_FIXTURES: Array<Footprint & { id: string }> = [
  { id: "booth", x: 0.5, y: 0.7, w: 2.4, d: 2.7 },
  { id: "counter", x: 6.5, y: 0.8, w: 2.7, d: 1.6 },
  { id: "rack-warm", x: 0.9, y: 4.8, w: 3, d: 0.7 },
  { id: "rack-cool", x: 6.1, y: 5.4, w: 3, d: 0.7 },
];
export const FASHION_SHOP_OBSTACLES: Footprint[] = [
  ...FASHION_FIXTURES,
  { x: 0, y: 0, w: 10, d: 0.2 },
];
export const FASHION_SHOP_STOPS: Record<string, Point> = {
  "rack-warm": { x: 2.4, y: 6 },
  "rack-cool": { x: 7.5, y: 6.6 },
  mirror: { x: 3.5, y: 2.2 },
  ndeye: { x: 6.1, y: 2.9 },
  exit: FASHION_SHOP_EXIT,
};
export const FASHION_SELECTION: Record<string, string | null> = {
  "rack-warm": "iso-outfit-0",
  "rack-cool": "iso-outfit-1",
  mirror: "iso-outfit-2",
  ndeye: null,
};
