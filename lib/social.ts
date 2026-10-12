import type { Point } from "./isometric-world";

/** Tiles within which the player greets someone. */
export const GREET_RADIUS = 3;
/** How long a wave lasts, in seconds. */
export const WAVE_SECONDS = 1;
/** The answering wave starts a beat after the player's. */
export const WAVE_REPLY_DELAY = 0.25;
/** Don't greet the same person again for this long. */
export const GREET_COOLDOWN = 25;
/** Standing still this long brings out the phone… */
export const PHONE_AFTER = 10;
/** …which is put away again after this long. */
export const PHONE_FOR = 30;

/**
 * The gesture for a player who has been standing still `idleSeconds`:
 * the phone comes out after 10 s, goes away 30 s later, and the cycle repeats.
 */
export function idleGesture(idleSeconds: number): "none" | "phone" {
  const t = idleSeconds % (PHONE_AFTER + PHONE_FOR);
  return t >= PHONE_AFTER ? "phone" : "none";
}

/**
 * The nearest character within reach who hasn't been greeted recently, or
 * null. `lastGreeted` maps a character id to the time (s) of the last wave.
 */
export function pickGreeting(
  player: Point,
  others: { id: string; position: Point }[],
  lastGreeted: Map<string, number>,
  now: number,
): string | null {
  let best: string | null = null,
    bestDistance = Infinity;
  for (const o of others) {
    const d = Math.hypot(o.position.x - player.x, o.position.y - player.y);
    const last = lastGreeted.get(o.id);
    if (d > GREET_RADIUS || d >= bestDistance) continue;
    if (last !== undefined && now - last < GREET_COOLDOWN) continue;
    best = o.id;
    bestDistance = d;
  }
  return best;
}

/** Splits an amount into a few coins for the floating money effect. */
export function coinCount(amount: number): number {
  if (amount <= 0) return 0;
  return Math.min(9, 3 + Math.floor(Math.log10(amount)));
}
