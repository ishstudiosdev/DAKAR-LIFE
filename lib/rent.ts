import { homes } from "./data";
import { housing } from "./housing";

export function rentFor(homeName: string): number {
  const home = homes.find((h) => h.name === homeName);
  return home ? Number(home.rent) : 0;
}
export function garageSlots(homeName:string){return housing(homeName).garage}

export type RentResult = {
  /** VCFA actually taken from the balance. */
  paid: number;
  /** Full rent that was due today. */
  due: number;
  lastRentDate: string;
};

/**
 * Rent is charged at most once per real day (`today` is YYYY-MM-DD), on the
 * first load of that day. Move-in day is free, and missed days are not
 * back-charged. A short balance pays what it can and never goes negative.
 * Returns null when nothing changes.
 */
export function settleRent(
  homeName: string,
  balance: number,
  lastRentDate: string | null,
  today: string,
): RentResult | null {
  if (lastRentDate === today) return null;
  if (!lastRentDate) return { paid: 0, due: 0, lastRentDate: today };
  const due = rentFor(homeName);
  return {
    paid: Math.max(0, Math.min(balance, due)),
    due,
    lastRentDate: today,
  };
}
