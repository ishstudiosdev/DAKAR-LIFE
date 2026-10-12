// Day and night from the player's real clock (Dakar is UTC+0, but we use the
// device's local time so it matches the player's day wherever they are).

export type DayPhase = "morning" | "afternoon" | "evening" | "night";
export type Lighting = {
  phase: DayPhase;
  /** Colour washed over the world, and how strongly. */
  tint: string;
  tintAlpha: number;
  /** 0 by day, 1 at night: street lamps and lit windows. */
  lights: number;
  /** Sky seen through the home window: top, horizon. */
  sky: [string, string];
};

export function dayPhase(hour: number): DayPhase {
  if (hour >= 6 && hour < 12) return "morning";
  if (hour >= 12 && hour < 18) return "afternoon";
  if (hour >= 18 && hour < 21) return "evening";
  return "night";
}

// Keyframes through the day; values between them are blended so the light
// shifts gradually around 6:00, 12:00, 18:00 and 21:00.
const KEYS: { h: number; tint: string; a: number; lights: number }[] = [
  { h: 0, tint: "#14204d", a: 0.46, lights: 1 },
  { h: 5.5, tint: "#14204d", a: 0.46, lights: 1 },
  { h: 6.5, tint: "#ffcf6e", a: 0.16, lights: 0 }, // warm yellow sunrise
  { h: 11.5, tint: "#fff0c2", a: 0.07, lights: 0 },
  { h: 12.5, tint: "#ffffff", a: 0, lights: 0 }, // bright white noon
  { h: 17.5, tint: "#fff2d4", a: 0.04, lights: 0 },
  { h: 18.5, tint: "#ff9a3c", a: 0.2, lights: 0.25 }, // golden hour
  { h: 20.5, tint: "#e8703a", a: 0.28, lights: 0.65 },
  { h: 21.5, tint: "#14204d", a: 0.46, lights: 1 }, // night blue
  { h: 24, tint: "#14204d", a: 0.46, lights: 1 },
];
const SKIES: Record<DayPhase, [string, string]> = {
  morning: ["#9fc9e0", "#f6dca0"],
  afternoon: ["#86bfe0", "#cfe6ef"],
  evening: ["#e0864a", "#f6c27a"],
  night: ["#121d45", "#26386e"],
};

const rgb = (hex: string) => {
  const n = parseInt(hex.slice(1), 16);
  return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
};
const mix = (a: string, b: string, t: number) =>
  "#" +
  rgb(a)
    .map((v, i) => Math.round(v + (rgb(b)[i] - v) * t))
    .map((v) => v.toString(16).padStart(2, "0"))
    .join("");

export function lighting(hour: number): Lighting {
  const h = ((hour % 24) + 24) % 24;
  let i = 0;
  while (i < KEYS.length - 2 && KEYS[i + 1].h <= h) i++;
  const a = KEYS[i],
    b = KEYS[i + 1],
    t = (h - a.h) / (b.h - a.h || 1);
  const phase = dayPhase(h);
  return {
    phase,
    tint: mix(a.tint, b.tint, t),
    tintAlpha: a.a + (b.a - a.a) * t,
    lights: a.lights + (b.lights - a.lights) * t,
    sky: SKIES[phase],
  };
}

/**
 * The player's local hour as a decimal. `?heure=21` in the URL overrides it,
 * to preview any time of day.
 */
export function currentHour(now = new Date()): number {
  if (typeof window !== "undefined") {
    const forced = new URLSearchParams(window.location.search).get("heure");
    if (forced !== null && forced !== "" && Number.isFinite(Number(forced)))
      return ((Number(forced) % 24) + 24) % 24;
  }
  return now.getHours() + now.getMinutes() / 60;
}

export const PHASE_LABEL: Record<DayPhase, string> = {
  morning: "☀️ Matin",
  afternoon: "🌞 Après-midi",
  evening: "🌇 Soirée",
  night: "🌙 Nuit",
};

/**
 * Multiply colour for the world at this light: white by day, warm in the
 * morning and evening, deep blue at night. `strength` scales it (indoors the
 * lights are on, so rooms only dim a little).
 */
export function worldTint(light: Lighting, strength = 1): string {
  return mix("#ffffff", light.tint, Math.min(1, light.tintAlpha * 1.35 * strength));
}
