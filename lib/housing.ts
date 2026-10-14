import { homes } from "./data";

export type HousingTier = {
  name: string; purchasePrice: number; garage: number; guests: number; floors: number;
  furnitureLimit: number; label: string; rooms: number; area: number;
  propertyValue: number; features: string[]; nextGoal: string;
};

const META: Record<string, Omit<HousingTier, "name">> = {
  "Chambre de bonne": { purchasePrice: 0, garage: 0, guests: 1, floors: 1, furnitureLimit: 5, label: "Départ", rooms: 1, area: 18, propertyValue: 15000, features: ["Coin nuit", "Douche simple", "Kitchenette"], nextGoal: "Une chambre à partager" },
  "Chambre en colocation": { purchasePrice: 45000, garage: 0, guests: 2, floors: 1, furnitureLimit: 7, label: "Accessible", rooms: 2, area: 32, propertyValue: 60000, features: ["Deux couchages", "Salon partagé", "Cuisine commune"], nextGoal: "Ton premier studio" },
  Studio: { purchasePrice: 125000, garage: 0, guests: 2, floors: 1, furnitureLimit: 10, label: "Indépendant", rooms: 2, area: 45, propertyValue: 165000, features: ["Espace indépendant", "Cuisine équipée", "Coin bureau"], nextGoal: "Un appartement avec balcon" },
  Appartement: { purchasePrice: 480000, garage: 1, guests: 4, floors: 1, furnitureLimit: 16, label: "Confort", rooms: 4, area: 92, propertyValue: 620000, features: ["Balcon", "Deux chambres", "Garage privé"], nextGoal: "La villa de prestige" },
  Villa: { purchasePrice: 1800000, garage: 2, guests: 8, floors: 2, furnitureLimit: 28, label: "Prestige", rooms: 7, area: 240, propertyValue: 2400000, features: ["Deux niveaux", "Terrasse", "Suite principale", "Double garage"], nextGoal: "Construire ton héritage" },
};

export const HOUSING: HousingTier[] = homes.map((home) => ({ name: String(home.name), ...META[String(home.name)] }));
export const housing = (name: string) => HOUSING.find((home) => home.name === name) ?? HOUSING[0];
export const housingIndex = (name: string) => Math.max(0, HOUSING.findIndex((home) => home.name === name));
export const nextHousing = (name: string) => HOUSING[Math.min(HOUSING.length - 1, housingIndex(name) + 1)];
export const portfolioValue = (owned: string[]) => Array.from(new Set(owned)).reduce((sum, name) => sum + housing(name).propertyValue, 0);

export function housingQuote(name: string, owned: string[], balance: number) {
  const home = housing(name);
  if (owned.includes(name) || home.purchasePrice === 0) return { ok: true as const, owned: true as const, home, cost: 0 };
  if (balance < home.purchasePrice) return { ok: false as const, reason: `Il te manque ${(home.purchasePrice - balance).toLocaleString("fr-FR")} VCFA.`, home };
  return { ok: true as const, owned: false as const, home, cost: home.purchasePrice };
}
