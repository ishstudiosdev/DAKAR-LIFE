export type Needs = {
  hunger: number;
  energy: number;
  fun: number;
  social: number;
  hygiene: number;
};

export const DECAY_AMOUNT = 3;
export const NEEDS_WARNING_THRESHOLD = 20;

export function decayNeeds(needs: Needs): Needs {
  return {
    hunger: Math.max(0, needs.hunger - DECAY_AMOUNT),
    energy: Math.max(0, needs.energy - DECAY_AMOUNT),
    fun: Math.max(0, needs.fun - DECAY_AMOUNT),
    social: Math.max(0, needs.social - DECAY_AMOUNT),
    hygiene: Math.max(0, needs.hygiene - DECAY_AMOUNT),
  };
}

/**
 * Needs whose value was at/above the warning threshold in `before` and is
 * below it in `after` — i.e. just crossed, not "still below". Used so the
 * warning toast fires once per dip, not on every decay tick while it stays low.
 */
export function needsThatCrossedWarning(
  before: Needs,
  after: Needs,
): (keyof Needs)[] {
  return (Object.keys(after) as (keyof Needs)[]).filter(
    (key) =>
      before[key] >= NEEDS_WARNING_THRESHOLD &&
      after[key] < NEEDS_WARNING_THRESHOLD,
  );
}
