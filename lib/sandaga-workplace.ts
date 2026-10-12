import type { Footprint, Point } from "./isometric-world";

export type SandagaStationId = "customer" | "checkout" | "stock";

export const SANDAGA_SPAWN: Point = { x: 5, y: 8.7 };
export const SANDAGA_EXIT: Point = { x: 5, y: 9 };

export const SANDAGA_FIXTURES: Array<Footprint & { id: string }> = [
  { id: "manager", x: 6.65, y: 0.55, w: 2.75, d: 1.65 },
  { id: "stock", x: 0.55, y: 0.7, w: 2.65, d: 1.8 },
  { id: "customer", x: 0.7, y: 4.1, w: 2.8, d: 2 },
  { id: "checkout", x: 6.55, y: 4.25, w: 2.7, d: 1.65 },
];

export const SANDAGA_OBSTACLES: Footprint[] = [
  ...SANDAGA_FIXTURES,
  { x: 0, y: 0, w: 10, d: 0.2 },
];

export const SANDAGA_STOPS: Record<string, Point> = {
  fatou: { x: 6.1, y: 2.65 },
  customer: { x: 3.95, y: 5.1 },
  checkout: { x: 5.85, y: 5.15 },
  stock: { x: 3.65, y: 1.65 },
  exit: SANDAGA_EXIT,
};

export const SANDAGA_SHIFT_ROUTE: readonly SandagaStationId[] = ["customer", "checkout", "stock"];

export function sandagaNextStation(step: number): SandagaStationId | null {
  return SANDAGA_SHIFT_ROUTE[step] ?? null;
}
