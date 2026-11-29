import type { Player } from "../components/game-provider";
import { ownedVehicles, vehicle } from "./garage";
import type { Point } from "./dakar-city-layout";

export const STARTER_ID = "car-edition-sunu-light-blue";
export const SANDAGA_PARKING = { x: -53, z: 179, yaw: -Math.PI / 2 };
export const CAFE_PARKING = { x: -95, z: 179 };
export const DELIVERY_PAY = 3000;
export type Parking = Point & { yaw: number };
export type StarterTrip = { stage: "carrying" | "paid"; parked: Parking };

export function starterEdition(player: Player) {
  return ownedVehicles(player.inventory).find(item => item.model === "sunu") ?? vehicle(STARTER_ID);
}

export function canTakeKeys(player: Player) {
  return !player.pendingVehicle || vehicle(player.pendingVehicle.id).model !== "sunu";
}

export function takeStarterKeys(player: Player): Partial<Player> {
  if (player.starterTrip || !canTakeKeys(player)) return {};
  const item = starterEdition(player);
  const owned = ownedVehicles(player.inventory).some(car => car.id === item.id);
  return {
    starterTrip: { stage: "carrying", parked: { ...SANDAGA_PARKING } },
    inventory: owned ? player.inventory : [...player.inventory, item.id],
    activeVehicle: player.activeVehicle ?? item.id,
    vehicleColors: { ...player.vehicleColors, [item.id]: player.vehicleColors?.[item.id] ?? item.color },
    vehicleFuel: { ...player.vehicleFuel, [item.id]: player.vehicleFuel?.[item.id] ?? 100 },
    vehicleCondition: { ...player.vehicleCondition, [item.id]: player.vehicleCondition?.[item.id] ?? item.condition },
  };
}

export function atCafeCurb(p: Point) {
  return Math.hypot(p.x - CAFE_PARKING.x, p.z - CAFE_PARKING.z) <= 4;
}

// Called only after the driving controller has found a safe dismount.
export function parkStarter(player: Player, parked: Parking): Partial<Player> {
  const trip = player.starterTrip;
  if (!trip) return {};
  const delivered = trip.stage === "carrying" && atCafeCurb(parked);
  return {
    starterTrip: { stage: delivered ? "paid" : trip.stage, parked },
    ...(delivered ? { balance: player.balance + DELIVERY_PAY } : {}),
  };
}
