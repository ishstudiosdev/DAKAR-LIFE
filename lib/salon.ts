import type { Footprint, Point } from "./isometric-world";

export type HairStyle = "afro" | "braids" | "short" | "dreads" | "bald";
export type FacialHair = "none" | "moustache" | "goatee" | "beard";
export type SalonAccessory = "none" | "glasses" | "chain" | "cap" | "earrings";
export type SalonLook = {
  hairStyle: HairStyle;
  hairColor: string;
  facialHair: FacialHair;
  accessory: SalonAccessory;
};

export const SALON_HAIR_STYLES: ReadonlyArray<{ id: HairStyle; name: string; price: number }> = [
  { id: "short", name: "Coupe nette", price: 2200 },
  { id: "afro", name: "Afro sculpté", price: 3500 },
  { id: "braids", name: "Tresses Dakar", price: 5000 },
  { id: "dreads", name: "Locks libres", price: 4800 },
  { id: "bald", name: "Crâne rasé", price: 1800 },
];
export const SALON_HAIR_COLORS = ["#120b08", "#3d2414", "#7a2a1d", "#c99a3e", "#9a9a9a"] as const;
export const SALON_FACIAL_HAIR: ReadonlyArray<{ id: FacialHair; name: string; price: number }> = [
  { id: "none", name: "Visage net", price: 700 },
  { id: "moustache", name: "Moustache", price: 1200 },
  { id: "goatee", name: "Bouc précis", price: 1600 },
  { id: "beard", name: "Barbe pleine", price: 2200 },
];
export const SALON_ACCESSORIES: ReadonlyArray<{ id: SalonAccessory; name: string; price: number }> = [
  { id: "none", name: "Sans accessoire", price: 0 },
  { id: "glasses", name: "Lunettes", price: 1800 },
  { id: "earrings", name: "Boucles dorées", price: 1400 },
  { id: "chain", name: "Chaîne fine", price: 2100 },
  { id: "cap", name: "Casquette", price: 1900 },
];

export const SALON_SPAWN: Point = { x: 5, y: 8.7 };
export const SALON_EXIT: Point = { x: 5, y: 9 };
export const SALON_FIXTURES: Array<Footprint & { id: string }> = [
  { id: "wash", x: 0.6, y: 0.7, w: 2.5, d: 1.8 },
  { id: "counter", x: 6.4, y: 0.7, w: 3, d: 1.7 },
  { id: "chair-one", x: 1.2, y: 4, w: 2, d: 2 },
  { id: "chair-two", x: 6.4, y: 4, w: 2, d: 2 },
];
export const SALON_OBSTACLES: Footprint[] = [
  ...SALON_FIXTURES,
  { x: 0, y: 0, w: 10, d: 0.2 },
];
export const SALON_STOPS: Record<string, Point> = {
  marieme: { x: 5.9, y: 2.8 },
  chair: { x: 3.8, y: 5 },
  mirror: { x: 5, y: 7 },
  exit: SALON_EXIT,
};

export function salonPrice(current: SalonLook, next: SalonLook): number {
  let price = 0;
  if (current.hairStyle !== next.hairStyle)
    price += SALON_HAIR_STYLES.find((style) => style.id === next.hairStyle)?.price ?? 0;
  if (current.hairColor !== next.hairColor) price += 1200;
  if (current.facialHair !== next.facialHair)
    price += SALON_FACIAL_HAIR.find((style) => style.id === next.facialHair)?.price ?? 0;
  if (current.accessory !== next.accessory)
    price += SALON_ACCESSORIES.find((item) => item.id === next.accessory)?.price ?? 0;
  return price;
}

export function salonQuote(current: SalonLook, next: SalonLook, balance: number) {
  const price = salonPrice(current, next);
  if (!price) return { ok: false as const, price, reason: "Choisis un nouveau look avant de réserver." };
  if (!Number.isFinite(balance) || balance < price)
    return { ok: false as const, price, reason: "Ton solde ne couvre pas cette transformation." };
  return { ok: true as const, price, look: next };
}
