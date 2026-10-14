import type { ClothingItem } from "./clothing-shop";
type Wardrobe = {
  balance: number; inventory: string[]; outfit: string; outfitColor: string;
  pendingClothing?: {id: string; cost: number}; clothingSerials?: Record<string, number>;
};
/** State transitions are persisted before sending/replaying a server receipt. */
export function beginClothingPurchase<T extends Wardrobe>(player: T, item: ClothingItem): T {
  if (player.pendingClothing) {
    if (player.pendingClothing.id !== item.id) throw Error("Un achat est déjà en attente.");
    return player;
  }
  if (player.inventory.includes(item.id)) return player;
  if (!Number.isFinite(player.balance) || player.balance < item.price) throw Error("Solde insuffisant.");
  return {...player, balance: player.balance - item.price, pendingClothing: {id: item.id, cost: item.price}};
}
export function finishClothingPurchase<T extends Wardrobe>(player: T, item: ClothingItem, serial: number): T {
  if (!Number.isInteger(serial) || serial < 1 || !item.editionSize || serial > item.editionSize)
    throw Error("Numéro d’édition invalide.");
  if (!player.inventory.includes(item.id) && player.pendingClothing?.id !== item.id)
    throw Error("Achat non réservé.");
  return {...player, pendingClothing: undefined, inventory: [...new Set([...player.inventory, item.id])],
    outfit: item.outfit, outfitColor: item.outfitColor, clothingSerials: {...player.clothingSerials, [item.id]: serial}};
}
export function refundClothingPurchase<T extends Wardrobe>(player: T, id: string): T {
  if (player.pendingClothing?.id !== id) return player;
  return {...player, balance: player.balance + player.pendingClothing.cost, pendingClothing: undefined};
}
