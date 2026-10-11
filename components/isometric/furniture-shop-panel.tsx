"use client";
import { DECOR } from "@/lib/home-layout";
import { DECOR_DESCRIPTIONS, furnitureQuote } from "@/lib/furniture-shop";
import { money } from "../game-provider";

type Props = {
  selection: string | null;
  inventory: string[];
  balance: number;
  onBrowse: (id: string) => void;
  onBuy: (id: string) => void;
  onHome: () => void;
  onCatalogue: () => void;
};
export function FurnitureShopPanel(p: Props) {
  const item = DECOR.find((item) => item.id === p.selection);
  const button =
    "w-full rounded-xl border border-white/15 bg-white/8 px-4 py-3 text-left text-sm transition hover:bg-white/15 active:scale-[.98] focus-visible:outline-2 focus-visible:outline-[#e8c66d] disabled:opacity-50";
  if (!item)
    return (
      <>
        <p className="text-xs tracking-widest text-[#dac88e]">
          MAISON & TERANGA
        </p>
        <h2 className="mt-2 pr-10 text-2xl font-bold">Chez Moussa</h2>
        <p className="mt-2 text-sm text-white/70">
          « Dalal ak jàmm. Choisis une pièce, on va la regarder ensemble. »
        </p>
        <div className="mt-5 grid gap-2">
          {DECOR.map((product) => (
            <button
              key={product.id}
              className={button}
              onClick={() => p.onBrowse(product.id)}
            >
              <span className="float-left mr-3 text-2xl" aria-hidden="true">
                {product.icon}
              </span>
              <b className="block">Voir {product.name}</b>
              <span className="text-xs text-[#e4c784]">
                {p.inventory.includes(product.id)
                  ? "Déjà dans tes affaires"
                  : money(product.price)}{" "}
                · {product.w} × {product.d} cases
              </span>
            </button>
          ))}
        </div>
        <p className="mt-4 text-xs text-white/55">
          Tu peux aussi toucher les meubles dans la boutique. Un exemplaire de
          chaque modèle par personne.
        </p>
      </>
    );
  const owned = p.inventory.includes(item.id),
    quote = furnitureQuote(item.id, p.inventory, p.balance);
  return (
    <>
      <p className="text-xs tracking-widest text-[#dac88e]">
        MOUSSA TE PRÉSENTE
      </p>
      <h2 className="mt-2 pr-9 text-2xl font-bold">{item.name}</h2>
      <div className="mt-4 flex items-center gap-4 rounded-2xl bg-[#ebd4a6]/10 p-4">
        <span className="text-4xl" aria-hidden="true">
          {item.icon}
        </span>
        <div>
          <b className="block text-xl text-[#f3d176]">{money(item.price)}</b>
          <span className="text-xs text-white/65">
            {item.w} × {item.d} cases · rotation possible
          </span>
        </div>
      </div>
      <p className="mt-4 text-sm leading-relaxed text-white/80">
        {DECOR_DESCRIPTIONS[item.id]}
      </p>
      <p className="mt-3 text-xs text-[#dccc9e]">
        Le meuble en surbrillance est ton aperçu dans la boutique. Utilise les
        flèches de caméra pour le voir sous un autre angle.
      </p>
      <div className="mt-5 grid gap-2">
        <button
          className={button + " !bg-[#e4bd6b] !text-[#342b1e] font-bold"}
          disabled={!quote.ok}
          onClick={() => p.onBuy(item.id)}
        >
          {owned ? "Déjà dans tes affaires" : `Acheter · ${money(item.price)}`}
        </button>
        {!quote.ok && !owned && (
          <p role="status" className="text-sm text-[#efb29b]">
            {quote.reason}
          </p>
        )}
        <p className="text-xs text-white/60">
          {owned
            ? "Disponible dans Aménager chez toi."
            : "Ajouté à ta réserve après achat. Aucun placement automatique, aucun frais de livraison."}
        </p>
        {owned && (
          <button className={button} onClick={p.onHome}>
            Rentrer pour aménager →
          </button>
        )}
        <button className={button} onClick={p.onCatalogue}>
          ← Voir les autres meubles
        </button>
      </div>
    </>
  );
}
