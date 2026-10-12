import type { Footprint, Point } from "./isometric-world";

export type YoffStationId = "safety" | "nets" | "sorting";
export type SeaCondition = { id: "calm" | "breeze" | "swell"; label: string; detail: string; risk: number; payMultiplier: number };

export const YOFF_SPAWN: Point = { x: 5, y: 8.7 };
export const YOFF_EXIT: Point = { x: 5, y: 9 };
export const YOFF_FIXTURES: Array<Footprint & { id: string }> = [
  { id: "manager", x: 6.7, y: 0.55, w: 2.7, d: 1.65 },
  { id: "safety", x: 0.55, y: 0.75, w: 2.7, d: 1.75 },
  { id: "nets", x: 0.7, y: 4.2, w: 2.8, d: 1.8 },
  { id: "sorting", x: 6.5, y: 4.15, w: 2.8, d: 1.9 },
];
export const YOFF_OBSTACLES: Footprint[] = [...YOFF_FIXTURES, { x: 0, y: 0, w: 10, d: 0.2 }];
export const YOFF_STOPS: Record<string, Point> = {
  mbaye: { x: 6.1, y: 2.65 },
  safety: { x: 3.7, y: 1.7 },
  nets: { x: 3.9, y: 5.1 },
  sorting: { x: 5.85, y: 5.15 },
  exit: YOFF_EXIT,
};
export const YOFF_SHIFT_ROUTE: readonly YoffStationId[] = ["safety", "nets", "sorting"];
export const yoffNextStation = (step: number): YoffStationId | null => YOFF_SHIFT_ROUTE[step] ?? null;

export function seaCondition(date = new Date()): SeaCondition {
  const day = Math.floor(date.getTime() / 86_400_000) % 6;
  if (day === 0) return { id: "swell", label: "Houle forte", detail: "Sortie exigeante : sécurité stricte, meilleure prime.", risk: 2, payMultiplier: 1.22 };
  if (day <= 2) return { id: "breeze", label: "Brise de Yoff", detail: "Mer vivante mais praticable pour un équipage attentif.", risk: 1, payMultiplier: 1.1 };
  return { id: "calm", label: "Mer calme", detail: "Conditions idéales pour apprendre et préserver la prise.", risk: 0, payMultiplier: 1 };
}

export function yoffShiftOutcome(correct: number, energy: number, condition: SeaCondition) {
  const accuracy = Math.max(0, Math.min(3, correct)) / 3;
  const energyPenalty = energy < 20 ? 0.24 : energy < 40 ? 0.1 : 0;
  const weatherPenalty = condition.risk * 0.04;
  const quality = Math.max(20, Math.round((accuracy - energyPenalty - weatherPenalty) * 100));
  const caughtKg = Math.max(8, Math.round(18 + quality * 0.34 + condition.risk * 5));
  const payMultiplier = Math.max(0.65, condition.payMultiplier * (0.72 + quality / 250));
  return { quality, caughtKg, payMultiplier, energyCost: 16 + condition.risk * 4 };
}
