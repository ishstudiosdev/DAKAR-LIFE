"use client";
import { useState } from "react";
import { Avatar, type AvatarAppearance } from "../avatar/avatar";
import { money } from "../game-provider";
import { CLOTHING, clothingQuote } from "@/lib/clothing-shop";

export function ClothingShopPanel({ appearance, inventory, balance, seller, onEquip, onLeave, onRestore, startingOutfit, initialSelection, openPreview = false }: {
  startingOutfit?: { outfit: string; outfitColor: string }; onRestore: () => void;
  initialSelection?: string | null; openPreview?: boolean;
  appearance: AvatarAppearance; inventory: string[]; balance: number; seller: string;
  onEquip: (id: string) => void; onLeave: () => void;
}) {
  const [entered, setEntered] = useState(openPreview);
  const [selection, setSelection] = useState<string>(initialSelection || CLOTHING[0].id);
  const item = CLOTHING.find((p) => p.id === selection)!;
  const quote = clothingQuote(item.id, inventory, balance);
  const equipped = appearance.outfit === item.outfit && appearance.outfitColor === item.outfitColor;
  const button = "min-h-11 rounded-xl px-4 py-3 text-sm font-semibold transition active:scale-[.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f3ce7d] disabled:opacity-50";
  return <div className="flex min-h-0 max-h-[52dvh] flex-col">
    <div className="min-h-0 overflow-y-auto overscroll-contain pr-1">
    <p className="pr-10 text-xs tracking-widest text-[#dac88e]">L’ATELIER DU QUARTIER</p>
    <h2 className="mt-2 text-2xl font-bold">Chez {seller}</h2>
    <p className="mt-2 text-sm text-white/75">« Dalal ak jàmm. Essaie tranquillement, tu choisis ensuite. »</p>
    {!entered ? <button className={button + " mt-5 w-full bg-[#e4bd6b] text-[#342b1e]"} onClick={() => setEntered(true)}>Entrer dans la cabine →</button> : <>
      <div className="relative mt-4 flex h-56 items-end justify-center overflow-hidden rounded-2xl border border-[#ecd3a1]/30 bg-[#d9bf96] pb-3" aria-label="Cabine d’essayage : aperçu sans achat">
        <div className="absolute inset-x-0 bottom-0 h-12 border-t border-[#9e7453] bg-[#b18460]" />
        <div className="absolute bottom-7 top-3 w-36 rounded-t-full border-4 border-[#916845] bg-[#f5ead7]" />
        <div className="absolute inset-y-0 left-0 w-12 border-r-4 border-[#654737] bg-[#a25f46]" />
        <div className="absolute inset-y-0 right-0 w-12 border-l-4 border-[#654737] bg-[#a25f46]" />
        <div className="relative"><Avatar appearance={{ ...appearance, outfit: item.outfit, outfitColor: item.outfitColor }} size={108} /></div>
        <span className="absolute bottom-2 left-2 rounded-md bg-[#342b1e]/85 px-2 py-1 text-[10px]">Aperçu · aucun débit</span>
      </div>
      <div className="mt-3 grid grid-cols-2 gap-2" aria-label="Choisir une tenue">
        {CLOTHING.map((p) => <button key={p.id} aria-pressed={selection === p.id} onClick={() => setSelection(p.id)} className={button + " border text-left " + (selection === p.id ? "border-[#e4bd6b] bg-[#e4bd6b]/15" : "border-white/15 bg-white/5 hover:bg-white/10")}>
          <span className="mr-2 inline-block h-3 w-3 rounded-full" style={{ background: p.outfitColor }} />{p.name}
          <span className="mt-1 block text-xs font-normal text-white/65">{inventory.includes(p.id) ? "Dans ta garde-robe" : money(p.price)}</span>
        </button>)}
      </div>
      <p className="mt-3 text-sm text-white/75">{item.description}</p>
      <p className="mt-2 text-xs text-white/55">Tes achats restent dans ta garde-robe. Les essayer ne change pas ta tenue actuelle.</p>
    </>}
    {startingOutfit && <button className={button + " mt-3 w-full bg-white/10"}
      disabled={appearance.outfit === startingOutfit.outfit && appearance.outfitColor === startingOutfit.outfitColor}
      onClick={onRestore}>Remettre ma tenue de départ · gratuit</button>}
    <button className={button + " mt-2 w-full bg-white/10 hover:bg-white/15"} onClick={onLeave}>Retour à la rue →</button>
    </div>
    {entered && <div className="shrink-0 border-t border-white/15 bg-[#303e33] pt-2" aria-live="polite">
      <p className="text-xs text-[#e4c784]">{item.name} · Solde : {money(balance)}</p>
      <button disabled={!quote.ok || equipped && inventory.includes(item.id)} className={button + " mt-3 w-full bg-[#e4bd6b] text-[#342b1e]"} onClick={() => onEquip(item.id)}>
        {equipped && inventory.includes(item.id) ? "Tenue portée" : inventory.includes(item.id) ? "Porter cette tenue · gratuit" : `Acheter et porter · ${money(item.price)}`}
      </button>
      {!quote.ok && <p role="status" className="mt-2 text-sm text-[#ffc5ae]">{quote.reason}</p>}
    </div>}
  </div>;
}
