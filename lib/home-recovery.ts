import { luxuryBonuses, type LuxuryLoadout } from "./luxury";

/** Shared 2D/3D recovery so mansion perks and partial actions pay identically. */
export function homeRecoveryAmount(base: number, luxury?: LuxuryLoadout, progress = 1): number {
  return Math.floor(base * luxuryBonuses(luxury).recovery * Math.max(0, Math.min(1, progress)));
}
