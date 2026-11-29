"use client";
import { useEffect, useState } from "react";
import type { AvatarAppearance } from "@/lib/avatar-appearance";
import { ModelPreview } from "../model-preview";
import { money } from "../game-provider";
import { CLOTHING, clothingQuote, type ClothingStock } from "@/lib/clothing-shop";

export function ClothingShopPanel({ appearance, inventory, balance, seller, onEquip, onLeave, onRestore, startingOutfit, initialSelection, openPreview = false, busy = false, pendingId, serials }: {
  startingOutfit?: { outfit: string; outfitColor: string }; onRestore: () => void;
  initialSelection?: string | null; openPreview?: boolean;
  appearance: AvatarAppearance; inventory: string[]; balance: number; seller: string;
  onEquip: (id: string) => void | Promise<void>; onLeave: () => void;
  busy?: boolean; pendingId?: string; serials?: Record<string, number>;
}) {
  const [entered, setEntered] = useState(openPreview);
  const [selection, setSelection] = useState<string>(pendingId || initialSelection || CLOTHING[0].id);
  const [category, setCategory] = useState("all");
  const [stock, setStock] = useState<ClothingStock>();
  const [stockError, setStockError] = useState("");
  const [refresh, setRefresh] = useState(0);
  useEffect(() => {
    let cancelled = false;
    const controller = new AbortController();
    const load = async () => {
      try {
        const response = await fetch("/api/clothing", {cache: "no-store", signal: controller.signal});
        const result = await response.json();
        if (cancelled) return;
        if (!response.ok || !result.available) throw Error(result.reason || "Stock indisponible.");
        setStock(result.stock); setStockError("");
      } catch (error) {
        if (!cancelled) { setStock(undefined); setStockError(error instanceof Error ? error.message : "Stock indisponible."); }
      }
    };
    void load();
    const timer = setInterval(load, 15000);
    return () => { cancelled = true; controller.abort(); clearInterval(timer); };
  }, [refresh]);
  const item = CLOTHING.find((p) => p.id === selection) || CLOTHING[0];
  const quote = clothingQuote(item.id, inventory, balance, stock);
  const owned = inventory.includes(item.id), pending = pendingId === item.id;
  const stockBlocked = !!item.editionSize && !owned && !stock;
  const visible = CLOTHING.filter(p => category === "all" || (category === "owned" ? inventory.includes(p.id) : category === "classic" ? !p.editionSize : p.gender === category));
  const equipped = appearance.outfit === item.outfit && appearance.outfitColor === item.outfitColor;
  const button = "min-h-11 rounded-xl px-4 py-3 text-sm font-semibold transition active:scale-[.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f3ce7d] disabled:opacity-50";
  return <div className="flex min-h-0 max-h-[66dvh] flex-col">
    <div className="min-h-0 overflow-y-auto overscroll-contain pr-1">
    <p className="pr-10 text-xs tracking-widest text-[#dac88e]">L’ATELIER DU QUARTIER</p>
    <h2 className="mt-2 text-2xl font-bold">Chez {seller}</h2>
    <p className="mt-2 text-sm text-white/75">« Dalal ak jàmm. Essaie tranquillement, tu choisis ensuite. »</p>
    <p className="mt-3 text-sm text-[#e4c784]">Collection brodée : 6 boubous, 18 éditions limitées pour hommes et femmes.</p>
    {!entered ? <button className={button + " mt-5 w-full bg-[#e4bd6b] text-[#342b1e]"} onClick={() => setEntered(true)}>Entrer dans la cabine →</button> : <>
      <div className="mt-4 h-[230px] overflow-hidden rounded-2xl"><ModelPreview compact skinTone={appearance.skinTone} hairStyle={appearance.hairStyle} accessory={appearance.accessory} outfit={appearance.outfit} facialFeatures={appearance.facialFeatures} /></div>
      <p className="mt-2 text-xs text-[#e4c784]">Aperçu du modèle 3D actuel. Cette tenue ne peut pas encore être affichée sur le modèle ; achats et essayages suspendus.</p>
      <div className="mt-3 flex flex-wrap gap-1" aria-label="Collections">
        {[["all", "Tout"], ["male", "Hommes"], ["female", "Femmes"], ["classic", "Classiques"], ["owned", "Ma garde-robe"]].map(([key, label]) =>
          <button key={key} aria-pressed={category === key} className={button + (category === key ? " bg-[#e4bd6b] text-[#342b1e]" : " bg-white/10")} onClick={() => setCategory(key)}>{label}</button>)}
      </div>
      {pendingId && <button className={button + " mt-2 w-full bg-amber-100 text-amber-950"} onClick={() => setSelection(pendingId)}>Reprendre mon achat en attente · sans second débit</button>}
      <div className="mt-3 grid grid-cols-2 gap-2" aria-label="Choisir une tenue">
        {visible.map((p) => <button key={p.id} aria-pressed={selection === p.id} onClick={() => setSelection(p.id)} className={button + " border text-left " + (selection === p.id ? "border-[#e4bd6b] bg-[#e4bd6b]/15" : "border-white/15 bg-white/5 hover:bg-white/10")}>
          <span className="mr-2 inline-block h-3 w-3 rounded-full" style={{ background: p.outfitColor }} />{p.name}
          <span className="mt-1 block text-xs font-normal text-white/65">{inventory.includes(p.id) ? "Dans ta garde-robe" : money(p.price)}</span>
          {p.editionSize && <span className="mt-1 block text-[11px] font-normal text-[#e4c784]">{stock?.[p.id] ? `${stock[p.id].remaining}/${p.editionSize} disponibles` : `Édition de ${p.editionSize} pièces`}</span>}
        </button>)}
      </div>
      <p className="mt-3 text-sm text-white/75">{item.description}</p>
      {item.editionSize && <p className="mt-2 text-xs text-[#e4c784]">{item.gender === "male" ? "Coupe homme" : "Coupe femme"} · {owned && serials?.[item.id] ? `Ton exemplaire n° ${serials[item.id]}/${item.editionSize}` : `${item.editionSize} exemplaires au total pour ce coloris`} · Un exemplaire par garde-robe.</p>}
      {visible.length === 0 && <p className="mt-3 text-sm text-white/65">Ta garde-robe est encore vide.</p>}
      {stockError && <p role="status" className="mt-2 text-xs text-[#ffc5ae]">{stockError} <button className="underline" onClick={() => setRefresh(n => n + 1)}>Réessayer</button></p>}
      <p className="mt-2 text-xs text-white/55">Tes achats restent dans ta garde-robe. Les essayer ne change pas ta tenue actuelle.</p>
    </>}
    {startingOutfit && <button className={button + " mt-3 w-full bg-white/10"}
      disabled={busy || appearance.outfit === startingOutfit.outfit && appearance.outfitColor === startingOutfit.outfitColor}
      onClick={onRestore}>Remettre ma tenue de départ · gratuit</button>}
    <button disabled={busy} className={button + " mt-2 w-full bg-white/10 hover:bg-white/15"} onClick={onLeave}>Retour à la rue →</button>
    </div>
    {entered && <div className="shrink-0 border-t border-white/15 bg-[#303e33] pt-2" aria-live="polite">
      <p className="text-xs text-[#e4c784]">{item.name} · Solde : {money(balance)}</p>
      <button disabled className={button + " mt-3 w-full bg-[#e4bd6b] text-[#342b1e]"} onClick={async () => {await onEquip(item.id); setRefresh(n => n + 1);}}>
        {busy ? "Vérification de ton achat…" : pending ? "Finaliser mon achat · déjà débité" : equipped && owned ? "Tenue portée" : owned ? "Porter cette tenue · gratuit" : stockBlocked ? "Vérification du stock…" : `Acheter et porter · ${money(item.price)}`}
      </button>
      {!quote.ok && !pending && <p role="status" className="mt-2 text-sm text-[#ffc5ae]">{quote.reason}</p>}
    </div>}
  </div>;
}
