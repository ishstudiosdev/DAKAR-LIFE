import type { Point } from "./isometric-world";

// Same palettes the character creation wizard offers, so residents look like
// they were made with the same Bitmoji builder as the player.
export const SKIN_TONES = ["#49271a", "#70402b", "#9b5e3c", "#c98761", "#e7ae84"];
export const HAIR_STYLES = ["afro", "braids", "short", "dreads", "bald"] as const;
export const HAIR_COLORS = ["#120b08", "#3d2414", "#7a2a1d", "#c99a3e", "#9a9a9a"];
export const OUTFITS = ["streetwear", "boubou", "business", "sport"] as const;
export const OUTFIT_COLORS = [
  "#2d6a4f",
  "#e8a045",
  "#d9724a",
  "#2a4a6a",
  "#f5e6d3",
  "#1a140d",
  "#b96291",
  "#3e9dad",
];
export const ACCESSORIES = ["none", "none", "glasses", "chain", "cap", "earrings"] as const;
export const RESIDENT_NAMES = [
  "Aminata",
  "Ousmane",
  "Mariama",
  "Cheikh",
  "Bineta",
  "Modou",
  "Astou",
  "Babacar",
  "Rokhaya",
  "Lamine",
  "Sokhna",
  "Abdou",
  "Yacine",
  "Serigne",
  "Adja",
  "Ibrahima",
  "Dieynaba",
  "Alioune",
  "Khadija",
  "Samba",
  "Nogaye",
  "Malick",
  "Penda",
  "Assane",
  "Oumar",
  "Seynabou",
  "Thierno",
  "Marème",
  "Boubacar",
  "Fanta",
  "Djibril",
  "Ramatoulaye",
  "Saliou",
  "Anta",
  "El Hadji",
  "Maïmouna",
  "Souleymane",
  "Ndella",
  "Idrissa",
  "Arame",
];

export type ResidentLook = {
  skinTone: string;
  hairStyle: (typeof HAIR_STYLES)[number];
  hairColor: string;
  eyeShape: "round" | "almond";
  outfit: (typeof OUTFITS)[number];
  outfitColor: string;
  accessory: (typeof ACCESSORIES)[number];
  bodyBuild: string;
  height: string;
};

/** Small deterministic PRNG (mulberry32). */
export function rng(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
// FNV-1a string hash.
function hash(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h;
}
const pick = <T>(list: readonly T[], r: () => number) =>
  list[Math.floor(r() * list.length)];

export function randomLook(r: () => number = Math.random): ResidentLook {
  return {
    skinTone: pick(SKIN_TONES, r),
    hairStyle: pick(HAIR_STYLES, r),
    // Grey hair stays rare.
    hairColor: r() < 0.12 ? "#9a9a9a" : pick(HAIR_COLORS.slice(0, 4), r),
    eyeShape: r() < 0.5 ? "round" : "almond",
    outfit: pick(OUTFITS, r),
    outfitColor: pick(OUTFIT_COLORS, r),
    accessory: pick(ACCESSORIES, r),
    bodyBuild: pick(["slim", "normal", "normal", "large"], r),
    height: pick(["short", "medium", "medium", "tall"], r),
  };
}

/** Stable look for a named character, e.g. a shopkeeper. */
export const lookFor = (name: string) => randomLook(rng(hash(name)));

export type Resident = {
  name: string;
  look: ResidentLook;
  position: Point;
  path: Point[];
  /** Seconds to idle before choosing the next stroll. */
  wait: number;
  facing: Point;
  /** Short ambient performance while the resident is not walking. */
  activity?: "idle" | "chat" | "browse" | "rest" | "eat" | "fish" | "watch" | "guard";
  activityUntil?: number;
};

/** 3–5 strangers with distinct names and looks for one district. */
export function spawnResidents(
  walkable: Point[],
  r: () => number = Math.random,
  /** Names already walking elsewhere in the city. */
  taken: string[] = [],
): Resident[] {
  const count = 3 + Math.floor(r() * 3);
  const names = RESIDENT_NAMES.filter((n) => !taken.includes(n));
  const out: Resident[] = [];
  for (let i = 0; i < count && walkable.length && names.length; i++) {
    const name = names.splice(Math.floor(r() * names.length), 1)[0];
    out.push({
      name,
      look: randomLook(r),
      position: { ...pick(walkable, r) },
      path: [],
      wait: r() * 3,
      facing: { x: 0, y: 1 },
    });
  }
  return out;
}
