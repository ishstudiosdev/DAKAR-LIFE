"use client";

import { useEffect, useRef, useState } from "react";
import { useGame } from "@/components/game-provider";
import { ClothingShopPanel } from "@/components/isometric/clothing-shop-panel";
import { FurnitureShopPanel } from "@/components/isometric/furniture-shop-panel";
import { CafeTerangaPanel } from "@/components/isometric/cafe-teranga-panel";
import { SalonPanel } from "@/components/isometric/salon-panel";
import { GaragePanel } from "@/components/isometric/garage-panel";
import type { AvatarAppearance } from "@/components/avatar/avatar";
import { clothingQuote } from "@/lib/clothing-shop";
import { furnitureQuote } from "@/lib/furniture-shop";
import { cafeNeedsAfter, type CafeNeed } from "@/lib/cafe-teranga";
import { refuelPrice, repairPrice, vehicle } from "@/lib/garage";
import type { SalonLook } from "@/lib/salon";
import type { QuestEvent } from "@/lib/first-day";

export const THREE_D_SHOPS = new Set(["fashion", "furniture", "cafe", "salon", "car"]);

export function World3DShops({ placeId, onLeave, onGoHome, onQuestEvent, onWork }: { placeId: string; onLeave: () => void; onGoHome: () => void; onQuestEvent: (event: QuestEvent) => void; onWork: () => void }) {
  const game = useGame(); const { player, update, notify, spend } = game;
  const appearance = player as AvatarAppearance;
  const [selection, setSelection] = useState<string | null>(null);
  const [cafeTable, setCafeTable] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const purchasePending = useRef(false);
  const servicePending = useRef(false);
  useEffect(() => { setSelection(null); setCafeTable(null); }, [placeId]);
  // Release only after the new inventory is visible; stale rapid clicks cannot spend twice.
  useEffect(() => { purchasePending.current = false; }, [player.inventory]);
  const buyClothing = async (id: string) => {
    if (id.startsWith("boubou-")) { const owned = player.inventory.includes(id); if (await game.purchaseLimitedClothing(id) && !owned) onQuestEvent({ type: "bought-outfit" }); return; }
    const quote = clothingQuote(id, player.inventory, player.balance);
    if (!quote.ok) { notify(quote.reason); return; }
    const look = { outfit: quote.item.outfit, outfitColor: quote.item.outfitColor };
    if (!quote.owned) {
      if (purchasePending.current) return;
      purchasePending.current = true;
      if (!spend(quote.cost)) { purchasePending.current = false; return; }
    }
    update((current) => ({ ...look, inventory: quote.owned ? current.inventory : [...current.inventory, id] }));
    notify(quote.owned ? `Tu portes ${quote.item.name}.` : `${quote.item.name} ajouté à ta garde-robe.`);
    if (!quote.owned) onQuestEvent({ type: "bought-outfit" });
  };
  const buyFurniture = (id: string) => {
    if (purchasePending.current) return;
    const quote = furnitureQuote(id, player.inventory, player.balance);
    if (!quote.ok) { notify(quote.reason); return; }
    purchasePending.current = true;
    if (!spend(quote.product.price)) { purchasePending.current = false; return; }
    update((current) => ({ inventory: [...current.inventory, id] }));
    notify(`${quote.product.name} ajouté à tes affaires.`);
  };
  const orderCafe = (item: { name: string; price: number; gains: Partial<Record<CafeNeed, number>> }) => {
    if (servicePending.current || busy) return;
    servicePending.current = true;
    if (!spend(item.price)) { servicePending.current = false; return; }
    setBusy(true);
    setTimeout(() => {
      update((current) => cafeNeedsAfter(current, item.gains));
      notify(`${item.name} servi chez Awa.`);
      onQuestEvent({ type: "ate", atHome: false });
      servicePending.current = false;
      setBusy(false);
    }, 5000);
  };
  const bookSalon = (look: SalonLook, price: number) => {
    if (servicePending.current || busy) return;
    servicePending.current = true;
    if (!spend(price)) { servicePending.current = false; return; }
    setBusy(true);
    setTimeout(() => { update(look); notify("Ton nouveau look est prêt."); servicePending.current = false; setBusy(false); }, 5000);
  };
  const content = placeId === "fashion" ? <ClothingShopPanel
    appearance={appearance} inventory={player.inventory} balance={player.balance} seller="Ndeye"
    startingOutfit={player.startingOutfit} onRestore={() => { if (player.startingOutfit) update(player.startingOutfit); }}
    onEquip={buyClothing} onLeave={onLeave} busy={game.clothingBusy}
    pendingId={player.pendingClothing?.id} serials={player.clothingSerials}
  /> : placeId === "furniture" ? <FurnitureShopPanel
    selection={selection} inventory={player.inventory} balance={player.balance}
    onBrowse={setSelection} onBuy={buyFurniture} onCatalogue={() => setSelection(null)} onHome={onGoHome}
  /> : placeId === "cafe" ? <><div className="mb-3 flex gap-2 text-xs"><button aria-pressed={cafeTable === "table-1"} onClick={() => setCafeTable("table-1")} className="rounded-lg bg-white/10 px-3 py-2 aria-pressed:bg-[#b89355]">Table fenêtre</button><button aria-pressed={cafeTable === "table-2"} onClick={() => setCafeTable("table-2")} className="rounded-lg bg-white/10 px-3 py-2 aria-pressed:bg-[#b89355]">Table du salon</button></div><CafeTerangaPanel
    balance={player.balance} table={cafeTable} busy={busy} onOrder={orderCafe}
    onWork={onWork} onLeave={onLeave}
  /></> : placeId === "salon" ? <SalonPanel
    appearance={appearance} balance={player.balance} busy={busy} initialStation={null}
    onBook={bookSalon} onLeave={onLeave}
  /> : placeId === "car" ? <GaragePanel
    inventory={player.inventory} balance={player.balance} activeVehicle={player.activeVehicle}
    vehicleColors={player.vehicleColors ?? {}} fuel={player.vehicleFuel ?? {}} condition={player.vehicleCondition ?? {}}
    initialSelection={null} busy={busy} pendingId={player.pendingVehicle?.id} serials={player.vehicleSerials}
    onBuy={async (id) => { await game.purchaseLimitedVehicle(id); }}
    onSelect={(id) => { if (!player.inventory.includes(id)) return; update({ activeVehicle: id, vehicleColors: { ...player.vehicleColors, [id]: vehicle(id).color } }); notify(`${vehicle(id).name} prête pour la route.`); }}
    onRefuel={(id) => { const cost = refuelPrice(player.vehicleFuel?.[id] ?? 100); if (spend(cost)) update({ vehicleFuel: { ...player.vehicleFuel, [id]: 100 } }); }}
    onRepair={(id) => { const cost = repairPrice(player.vehicleCondition?.[id] ?? vehicle(id).condition); if (spend(cost)) update({ vehicleCondition: { ...player.vehicleCondition, [id]: 100 } }); }}
    onLeave={onLeave}
  /> : null;
  return <div className="absolute inset-0 z-20 grid place-items-center bg-[#111914]/65 p-3 backdrop-blur-sm">
    <section role="dialog" aria-modal="true" aria-label="Dakar Life shop" className="relative max-h-[88dvh] w-[min(94vw,560px)] overflow-y-auto rounded-2xl border border-white/15 bg-[#303e33] p-5 text-white shadow-2xl">
      <button onClick={onLeave} disabled={busy} className="absolute right-4 top-4 z-10 rounded-lg bg-white/10 px-3 py-1 text-xl hover:bg-white/20 disabled:opacity-45" aria-label="Close shop">×</button>
      {content}
    </section>
  </div>;
}
