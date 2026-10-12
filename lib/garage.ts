import type { Footprint, Point } from "./isometric-world";

export type VehicleId = "car-504" | "car-ndar" | "car-sahel";
export type Vehicle = {
  id: VehicleId;
  name: string;
  subtitle: string;
  price: number;
  speed: number;
  condition: number;
  color: string;
};

export const VEHICLES: readonly Vehicle[] = [
  { id: "car-504", name: "Sunu 504", subtitle: "Solide, simple, faite pour Dakar", price: 350000, speed: 12, condition: 78, color: "#e1d2ad" },
  { id: "car-ndar", name: "Ndar Compact", subtitle: "Agile en ville et sobre à la pompe", price: 625000, speed: 14, condition: 92, color: "#668f83" },
  { id: "car-sahel", name: "Sahel X7", subtitle: "Spacieuse, rapide et prête pour la corniche", price: 1150000, speed: 16, condition: 100, color: "#a75f4d" },
] as const;
export const VEHICLE_COLORS = ["#e1d2ad", "#668f83", "#a75f4d", "#36566f", "#d6a83f"] as const;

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

export const vehicle = (id?: string | null) => VEHICLES.find((item) => item.id === id) ?? VEHICLES[0];
export const ownedVehicles = (inventory: string[]) => VEHICLES.filter((item) => inventory.includes(item.id));
export const ownsVehicle = (inventory: string[]) => ownedVehicles(inventory).length > 0;
export const fuelUsed = (tiles: number) => Math.max(1, Math.ceil(tiles * 0.55));
export const refuelPrice = (fuel: number) => Math.ceil(Math.max(0, 100 - fuel) * 220 / 100) * 100;
export const repairPrice = (condition: number) => Math.ceil(Math.max(0, 100 - condition) * 650 / 100) * 100;

export function vehicleQuote(id: string, color: string, inventory: string[], balance: number) {
  const item = VEHICLES.find((candidate) => candidate.id === id);
  if (!item) return { ok: false as const, reason: "Ce véhicule n’est plus disponible." };
  if (inventory.includes(id)) return { ok: true as const, owned: true as const, item, color, cost: 0 };
  if (!Number.isFinite(balance) || balance < item.price)
    return { ok: false as const, reason: "Il te manque des VCFA pour ce véhicule." };
  return { ok: true as const, owned: false as const, item, color, cost: item.price };
}
