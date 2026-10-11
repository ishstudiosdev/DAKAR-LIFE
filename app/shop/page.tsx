"use client";
import { useState } from "react";
import { Shell } from "@/components/shell";
import { shopItems } from "@/lib/data";
import { money, useGame } from "@/components/game-provider";
import { ShoppingBagOpen, Sparkle, Tag } from "@/components/icons";
import { isSandagaSaleActive, isTabaskiActive, tabaskiItems } from "@/lib/events";

type Filter = "Tout" | "Repas" | "Style" | "Tech" | "Loisir" | "Tabaski";
const FILTERS: Filter[] = ["Tout", "Repas", "Style", "Tech", "Loisir"];
// Drinks live under Repas so every item stays reachable from a filter.
const FILTER_CATEGORIES: Record<Exclude<Filter, "Tout">, string[]> = {
  Repas: ["Repas", "Boisson"],
  Style: ["Style"],
  Tech: ["Tech"],
  Loisir: ["Loisir"],
  Tabaski: ["Tabaski"],
};

export default function Shop() {
  const { player, update, spend, notify } = useGame();
  const saleActive = isSandagaSaleActive();
  const tabaskiActive = isTabaskiActive();
  const items = tabaskiActive ? [...shopItems, ...tabaskiItems] : shopItems;
  const [filter, setFilter] = useState<Filter>("Tout");
  const filters: Filter[] = tabaskiActive ? [...FILTERS, "Tabaski"] : FILTERS;
  const visible =
    filter === "Tout"
      ? items
      : items.filter((x) => FILTER_CATEGORIES[filter].includes(String(x.category)));

  const buy = (x: (typeof items)[number]) => {
    const price = saleActive ? Math.round(Number(x.price) * 0.7) : Number(x.price);
    if (spend(price)) {
      update({
        inventory: [...player.inventory, String(x.name)],
        hunger: Math.min(100, player.hunger + (x.category === "Repas" ? Number(x.boost) : 0)),
        energy: Math.min(100, player.energy + (x.category === "Boisson" ? Number(x.boost) : 0)),
        fun: Math.min(100, player.fun + (x.category === "Loisir" ? Number(x.boost) : 0)),
      });
      notify(`${x.name} ajouté à ton inventaire`);
    }
  };

  return (
    <Shell
      title="Le marché"
      action={
        saleActive ? (
          <span className="flex items-center gap-2 rounded-xl bg-[#e8a045] px-3 py-2 text-xs font-black text-black">
            <Tag size={15} weight="fill" /> Braderie Sandaga · -30%
          </span>
        ) : undefined
      }
    >
      {tabaskiActive && (
        <div className="panel mb-5 flex items-center gap-3 p-4">
          <span className="text-2xl">🐏</span>
          <div>
            <p className="font-black">C'est Tabaski !</p>
            <p className="text-sm text-[#c9a882]">
              Des articles en édition limitée sont arrivés au marché.
            </p>
          </div>
        </div>
      )}
      <div className="mb-5 grid grid-cols-2 gap-2 sm:flex">
        {filters.map((x) => (
          <button
            key={x}
            onClick={() => setFilter(x)}
            aria-pressed={filter === x}
            className={`focus-ring rounded-xl px-4 py-2.5 text-xs font-bold ${filter === x ? "bg-[#52b788] text-black" : "bg-white/5 text-[#c9a882]"}`}
          >
            {x}
          </button>
        ))}
      </div>
      <div className="grid grid-cols-2 gap-3 md:grid-cols-3 lg:grid-cols-4">
        {visible.map((x) => {
          const price = saleActive ? Math.round(Number(x.price) * 0.7) : Number(x.price);
          return (
            <article key={x.id} className="panel overflow-hidden">
              <div className="flex aspect-square items-center justify-center bg-[radial-gradient(circle,#2b4233,transparent_65%)]">
                <ShoppingBagOpen size={64} weight="duotone" className="text-[#e8a045]" />
              </div>
              <div className="p-4">
                <p className="text-[10px] uppercase tracking-wider text-[#c9a882]">
                  {x.category}
                </p>
                <h2 className="mt-1 font-black">{x.name}</h2>
                {Number(x.boost) > 0 && (
                  <p className="mt-1 flex items-center gap-1 text-xs text-[#52b788]">
                    <Sparkle size={13} /> +{x.boost} besoin
                  </p>
                )}
                <button
                  onClick={() => buy(x)}
                  className="focus-ring mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-white px-3 py-2.5 text-xs font-black text-black"
                >
                  {saleActive && (
                    <span className="text-[#a8835f] line-through">{money(Number(x.price))}</span>
                  )}
                  {money(price)}
                </button>
              </div>
            </article>
          );
        })}
      </div>
    </Shell>
  );
}
