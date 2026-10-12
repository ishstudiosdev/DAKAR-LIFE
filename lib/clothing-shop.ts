export const CLOTHING = [
  { id: "iso-outfit-0", name: "Terracotta", description: "Un ensemble décontracté pour les rues de Dakar.", outfit: "streetwear", outfitColor: "#ca744a", price: 5000 },
  { id: "iso-outfit-1", name: "Teranga", description: "Un boubou vert, ample et élégant.", outfit: "boubou", outfitColor: "#4b8f82", price: 5000 },
  { id: "iso-outfit-2", name: "Soleil", description: "Une tenue sportive aux couleurs du soleil.", outfit: "sport", outfitColor: "#cfad56", price: 5000 },
  { id: "iso-outfit-3", name: "Plateau", description: "Une veste bleu nuit pour les grandes occasions.", outfit: "business", outfitColor: "#405474", price: 8500 },
] as const;

export function clothingQuote(id: string, inventory: string[], balance: number) {
  const item = CLOTHING.find((p) => p.id === id);
  if (!item) return { ok: false as const, reason: "Cette tenue n’est plus disponible." };
  const owned = inventory.includes(id);
  const cost = owned ? 0 : item.price;
  if (!Number.isFinite(balance) || balance < cost)
    return { ok: false as const, reason: `Il te manque ${Math.max(0, cost - balance).toLocaleString("fr-FR")} VCFA.` };
  return { ok: true as const, item, owned, cost };
}
