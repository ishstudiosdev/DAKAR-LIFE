import { BOUBOUS } from "./boubou-catalog";

export type ClothingItem = {
  id: string; name: string; description: string; outfit: string; outfitColor: string; price: number;
  gender?: "male" | "female"; design?: string; colorName?: string; editionSize?: number;
};
export type ClothingStock = Record<string, { remaining: number; editionSize: number }>;
export const CLOTHING: readonly ClothingItem[] = [
  { id: "iso-outfit-0", name: "Terracotta", description: "Un ensemble décontracté pour les rues de Dakar.", outfit: "streetwear", outfitColor: "#ca744a", price: 5000 },
  { id: "iso-outfit-1", name: "Teranga", description: "Un boubou vert, ample et élégant.", outfit: "boubou", outfitColor: "#4b8f82", price: 5000 },
  { id: "iso-outfit-2", name: "Soleil", description: "Une tenue sportive aux couleurs du soleil.", outfit: "sport", outfitColor: "#cfad56", price: 5000 },
  { id: "iso-outfit-3", name: "Plateau", description: "Une veste bleu nuit pour les grandes occasions.", outfit: "business", outfitColor: "#405474", price: 8500 },
  { id: "iso-outfit-4", name: "Médina Indigo", description: "Un boubou indigo profond aux finitions sobres.", outfit: "boubou", outfitColor: "#355f72", price: 12500 },
  { id: "iso-outfit-5", name: "Wax Soleil", description: "Une silhouette vive inspirée des tissus du marché.", outfit: "boubou", outfitColor: "#d28a38", price: 16000 },
  { id: "iso-outfit-6", name: "Corniche", description: "Un ensemble clair et détendu pour les sorties en bord de mer.", outfit: "streetwear", outfitColor: "#6f9a91", price: 11000 },
  { id: "iso-outfit-7", name: "Dakar 221", description: "Streetwear urbain conçu pour les longues journées en ville.", outfit: "streetwear", outfitColor: "#8b493f", price: 14500 },
  { id: "iso-outfit-8", name: "Lions", description: "Une tenue sportive verte pour les jours de match.", outfit: "sport", outfitColor: "#34724c", price: 18000 },
  { id: "iso-outfit-9", name: "Nuit d’Almadies", description: "Une tenue noire élégante pour les adresses les plus sélectes.", outfit: "business", outfitColor: "#292d35", price: 32000 },
  { id: "iso-outfit-10", name: "Ambassade", description: "Un costume bordeaux réservé aux rendez-vous importants.", outfit: "business", outfitColor: "#683d43", price: 48000 },
  { id: "iso-outfit-11", name: "Grand Boubou Or", description: "Une pièce cérémonielle qui affirme ton prestige.", outfit: "boubou", outfitColor: "#b88a3d", price: 65000 },
  { id: "iso-outfit-12", name: "Présidence", description: "Une tenue formelle ivoire pour les fonctions publiques.", outfit: "business", outfitColor: "#d2c7ae", price: 90000 },
  { id: "iso-outfit-13", name: "Teranga Royale", description: "Le grand boubou des soirées et célébrations majeures.", outfit: "boubou", outfitColor: "#6d4f83", price: 120000 },
  ...BOUBOUS.map(item => ({...item, outfit: item.id, outfitColor: item.cloth})),
] as const;

export function clothingQuote(id: string, inventory: string[], balance: number, stock?: ClothingStock) {
  const item = CLOTHING.find((p) => p.id === id);
  if (!item) return { ok: false as const, reason: "Cette tenue n’est plus disponible." };
  const owned = inventory.includes(id);
  if (!owned && item.editionSize && stock?.[id]?.remaining === 0)
    return { ok: false as const, reason: "Édition épuisée. Les propriétaires peuvent toujours la porter." };
  const cost = owned ? 0 : item.price;
  if (!Number.isFinite(balance) || balance < cost)
    return { ok: false as const, reason: `Il te manque ${Math.max(0, cost - balance).toLocaleString("fr-FR")} VCFA.` };
  return { ok: true as const, item, owned, cost };
}
