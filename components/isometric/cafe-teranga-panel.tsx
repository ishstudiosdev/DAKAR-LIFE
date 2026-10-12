"use client";
import { CAFE_MENU, type CafeNeed } from "@/lib/cafe-teranga";
import { money } from "../game-provider";

type MenuItem = (typeof CAFE_MENU)[number];
export function CafeTerangaPanel({ balance, table, busy, onOrder, onWork, onLeave }: {
  balance: number; table: string | null; busy: boolean;
  onOrder: (item: MenuItem) => void; onWork: () => void; onLeave: () => void;
}) {
  const gainText = (gains: Partial<Record<CafeNeed, number>>) =>
    Object.entries(gains).map(([need, value]) => `+${value} ${need === "hunger" ? "faim" : need === "energy" ? "énergie" : need === "fun" ? "humeur" : "social"}`).join(" · ");
  const button = "min-h-11 rounded-xl border border-white/15 px-4 py-3 text-left transition active:scale-[.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#f3ce7d] disabled:opacity-45";
  return <div className="max-h-[52dvh] overflow-y-auto overscroll-contain pr-1">
    <p className="pr-10 text-xs tracking-widest text-[#e9c887]">CAFÉ TERANGA · CENTRE VILLE</p>
    <h2 className="mt-2 text-2xl font-bold">Awa te souhaite la bienvenue</h2>
    <p className="mt-2 text-sm text-white/70">« Dalal ak jàmm. Assieds-toi, je t’apporte quelque chose de bon. »</p>
    {table ? <p className="mt-3 rounded-lg bg-[#e4bd6b]/15 px-3 py-2 text-xs text-[#f4d996]">🪑 {table === "table-1" ? "Table fenêtre" : "Table du salon"} réservée pour toi</p> : <p className="mt-3 rounded-lg bg-white/8 px-3 py-2 text-xs text-white/70">Choisis une table dans la salle pour commander et t’asseoir.</p>}
    <div className="mt-4 grid gap-2">
      {CAFE_MENU.map((item) => <button key={item.id} className={button + " bg-white/7 hover:bg-white/12"} disabled={busy || !table || balance < item.price} onClick={() => onOrder(item)}>
        <span className="float-left mr-3 text-2xl" aria-hidden="true">{item.icon}</span>
        <b className="block">{item.name} · {money(item.price)}</b>
        <span className="block text-xs text-white/60">{item.description}</span>
        <span className="mt-1 block text-xs text-[#e7ca86]">{gainText(item.gains)} · 5 s</span>
      </button>)}
    </div>
    <p className="mt-3 text-xs text-white/55">Solde : {money(balance)} · La commande est débitée au lancement.</p>
    {!table && <button className={button + " mt-3 w-full bg-[#d6a85b] font-bold text-[#302617]"} disabled={busy} onClick={onWork}>Passer derrière le comptoir · travail · 8 s</button>}
    <button className={button + " mt-2 w-full bg-white/8 text-center"} disabled={busy} onClick={onLeave}>Retour à la salle →</button>
  </div>;
}
