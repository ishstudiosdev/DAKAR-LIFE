import type { Footprint, Point } from "./isometric-world";
import { VEHICLE_EDITIONS, CAR_COLORS, resolveVehicleId, type CarBody } from "./vehicle-catalog";

export type VehicleId = string;
export type Vehicle = {
  id: VehicleId;
  name: string;
  subtitle: string;
  price: number;
  speed: number;
  condition: number;
  color: string;
  body?: CarBody;
  model?: string; modelName?: string; colorName?: string; editionSize?: number;
  topTier?:boolean; tier?:number; colorKey?:string; fuelRate?:number; effect?:string; effectLevel?:number;
  upkeep: number;
};

export const VEHICLES: readonly Vehicle[] = VEHICLE_EDITIONS;
export const VEHICLE_COLORS = CAR_COLORS.map(c=>c.hex);

export const GARAGE_SPAWN: Point = { x: 5, y: 8.7 };
export const GARAGE_EXIT: Point = { x: 5, y: 9 };
export const GARAGE_FIXTURES: Array<Footprint & { id: string }> = [
  { id: "office", x: 6.7, y: 0.6, w: 2.7, d: 1.8 },
  { id: "lift", x: 0.5, y: 0.6, w: 2.6, d: 2 },
  { id: "car-504", x: 0.7, y: 4.1, w: 2.3, d: 1.5 },
  { id: "car-ndar", x: 3.85, y: 4.1, w: 2.3, d: 1.5 },
  { id: "car-sahel", x: 7, y: 4.1, w: 2.3, d: 1.5 },
];
export const GARAGE_OBSTACLES: Footprint[] = [...GARAGE_FIXTURES, { x: 0, y: 0, w: 10, d: 0.2 }];
export const GARAGE_STOPS: Record<string, Point> = {
  mamadou: { x: 6.1, y: 2.8 },
  "car-504": { x: 1.85, y: 6.2 },
  "car-ndar": { x: 5, y: 6.2 },
  "car-sahel": { x: 8.15, y: 6.2 },
  service: { x: 4.7, y: 3.1 },
  exit: GARAGE_EXIT,
};

export const vehicle = (id?: string | null) => VEHICLES.find((item) => item.id === resolveVehicleId(id || "")) ?? VEHICLES[0];
export const ownedVehicles = (inventory: string[]) => VEHICLES.filter((item) => inventory.some(id=>resolveVehicleId(id)===item.id));
export const ownsVehicle = (inventory: string[]) => ownedVehicles(inventory).length > 0;
export const fuelUsed = (tiles: number, car?:Vehicle) => Math.max(1, Math.ceil(tiles * (car?.fuelRate ?? .55)));
export const refuelPrice = (fuel: number) => Math.ceil(Math.max(0, 100 - fuel) * 220 / 100) * 100;
export const repairPrice = (condition: number) => Math.ceil(Math.max(0, 100 - condition) * 650 / 100) * 100;

export function vehicleQuote(id: string, color: string, inventory: string[], balance: number, stock?: Record<string, {remaining:number|null}>) {
  const item = VEHICLES.find((candidate) => candidate.id === resolveVehicleId(id));
  if (!item) return { ok: false as const, reason: "Ce véhicule n’est plus disponible." };
  if (color !== item.color) return {ok:false as const, reason:"Chaque couleur possède son propre prix et ses propres avantages."};
  if (inventory.some(owned=>resolveVehicleId(owned)===item.id)) return { ok: true as const, owned: true as const, item, color, cost: 0 };
  if (ownedVehicles(inventory).some(owned=>owned.model===item.model)) return {ok:false as const,reason:"Tu possèdes déjà ce modèle. Un seul véhicule par modèle, toutes couleurs confondues."};
  if (item.editionSize && stock?.[id]?.remaining === 0) return {ok:false as const, reason:"Cette édition est épuisée."};
  if (!Number.isFinite(balance) || balance < item.price)
    return { ok: false as const, reason: "Il te manque des VCFA pour ce véhicule." };
  return { ok: true as const, owned: false as const, item, color, cost: item.price };
}
