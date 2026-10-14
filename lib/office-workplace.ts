import type { Footprint, Point } from "./isometric-world";

export type OfficeStationId = "reception" | "archives" | "meeting" | "delivery";

export const OFFICE_SPAWN: Point = { x: 5, y: 8.7 };
export const OFFICE_EXIT: Point = { x: 5, y: 9 };
export const OFFICE_FIXTURES: Array<Footprint & { id: string }> = [
  { id: "manager", x: 6.55, y: 0.55, w: 2.9, d: 1.65 },
  { id: "archives", x: 0.45, y: 0.55, w: 2.75, d: 1.8 },
  { id: "reception", x: 0.65, y: 4.15, w: 2.75, d: 1.7 },
  { id: "meeting", x: 4.15, y: 3.25, w: 2.2, d: 2.8 },
  { id: "delivery", x: 6.75, y: 4.25, w: 2.55, d: 1.6 },
];
export const OFFICE_OBSTACLES: Footprint[] = [
  ...OFFICE_FIXTURES,
  { x: 0, y: 0, w: 10, d: 0.2 },
];
export const OFFICE_STOPS: Record<string, Point> = {
  diallo: { x: 6.05, y: 2.55 },
  archives: { x: 3.65, y: 1.5 },
  reception: { x: 3.85, y: 5 },
  meeting: { x: 5.25, y: 6.55 },
  delivery: { x: 6.5, y: 7.15 },
  exit: OFFICE_EXIT,
};
export const OFFICE_SHIFT_ROUTE: readonly OfficeStationId[] = [
  "reception", "archives", "meeting", "delivery",
];
export const officeNextStation = (step: number): OfficeStationId | null =>
  OFFICE_SHIFT_ROUTE[step] ?? null;

