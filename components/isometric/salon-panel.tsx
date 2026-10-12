"use client";

import { Check, Scissors, Sparkle, UserFocus } from "@phosphor-icons/react";
import { useState } from "react";
import { Avatar, type AvatarAppearance } from "../avatar/avatar";
import { money } from "../game-provider";
import {
  SALON_ACCESSORIES,
  SALON_FACIAL_HAIR,
  SALON_HAIR_COLORS,
  SALON_HAIR_STYLES,
  salonQuote,
  type SalonLook,
} from "@/lib/salon";

export function SalonPanel({ appearance, balance, busy, initialStation, onBook, onLeave }: {
  appearance: AvatarAppearance;
  balance: number;
  busy: boolean;
  initialStation: string | null;
  onBook: (look: SalonLook, price: number) => void;
  onLeave: () => void;
}) {
  const current: SalonLook = {
    hairStyle: appearance.hairStyle ?? "short",
    hairColor: appearance.hairColor ?? "#120b08",
    facialHair: appearance.facialHair ?? "none",
    accessory: appearance.accessory ?? "none",
  };
  const [look, setLook] = useState<SalonLook>(current);
  const [section, setSection] = useState<"hair" | "beard" | "extras">(
    initialStation === "mirror" ? "extras" : "hair",
  );
  const quote = salonQuote(current, look, balance);
  const button = "min-h-11 rounded-xl border px-3 py-3 text-left text-sm font-semibold transition duration-200 active:scale-[.98] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#d9b264] disabled:opacity-45";
  const selected = "border-[#d9b264] bg-[#d9b264]/18 text-[#ffe9b5]";
  const idle = "border-white/12 bg-white/6 text-white/78 hover:bg-white/10";

  return <div className="flex min-h-0 max-h-[56dvh] flex-col">
    <div className="min-h-0 overflow-y-auto overscroll-contain pr-1">
      <p className="pr-10 text-xs font-semibold tracking-[.18em] text-[#d9b264]">SALON MARIÈME · CENTRE VILLE</p>
      <h2 className="mt-2 text-2xl font-bold tracking-tight">Ton prochain look</h2>
      <p className="mt-2 text-sm leading-relaxed text-white/68">« Dalal ak jàmm. Regarde-toi bien, on ne coupe rien avant ton accord. »</p>

      <div className="relative mt-4 grid min-h-52 grid-cols-[1fr_1.15fr] overflow-hidden rounded-2xl border border-white/12 bg-[#d8bd93] shadow-[inset_0_1px_0_rgba(255,255,255,.16)]">
        <div className="flex flex-col justify-between bg-[#8b5745] p-4 text-[#fff0d3]">
          <Scissors size={28} weight="duotone" />
          <div><small className="block text-[10px] uppercase tracking-[.16em] opacity-70">Aperçu miroir</small><b className="mt-1 block text-sm">Aucun débit avant confirmation</b></div>
        </div>
        <div className="relative flex items-end justify-center overflow-hidden pb-2">
          <div className="absolute inset-x-4 bottom-3 top-3 rounded-t-full border-4 border-[#8e6849] bg-[#f3e5ca]" />
          <div className="relative"><Avatar appearance={{ ...appearance, ...look }} size={104} /></div>
        </div>
      </div>

      <div className="mt-3 grid grid-cols-3 gap-1 rounded-xl bg-[#202c25]/70 p-1" role="tablist" aria-label="Services du salon">
        {([['hair', 'Coiffure', Scissors], ['beard', 'Barbe', UserFocus], ['extras', 'Détails', Sparkle]] as const).map(([id, label, Icon]) =>
          <button key={id} role="tab" aria-selected={section === id} onClick={() => setSection(id)} className={`flex min-h-11 items-center justify-center gap-1 rounded-lg text-xs font-bold transition active:scale-[.98] ${section === id ? 'bg-[#d9b264] text-[#2b251c]' : 'text-white/65'}`}><Icon size={16} weight="bold" />{label}</button>
        )}
      </div>

      {section === "hair" && <>
        <div className="mt-3 grid grid-cols-2 gap-2">
          {SALON_HAIR_STYLES.map((style) => <button key={style.id} aria-pressed={look.hairStyle === style.id} className={`${button} ${look.hairStyle === style.id ? selected : idle}`} onClick={() => setLook((value) => ({ ...value, hairStyle: style.id }))}>
            <span className="flex items-center justify-between gap-2">{style.name}{look.hairStyle === style.id && <Check size={16} weight="bold" />}</span>
            <small className="mt-1 block font-normal opacity-65">{money(style.price)}</small>
          </button>)}
        </div>
        <p className="mt-4 text-xs font-semibold uppercase tracking-[.14em] text-white/55">Couleur</p>
        <div className="mt-2 flex flex-wrap gap-3">
          {SALON_HAIR_COLORS.map((color) => <button key={color} aria-label={`Choisir la couleur ${color}`} aria-pressed={look.hairColor === color} onClick={() => setLook((value) => ({ ...value, hairColor: color }))} className={`h-11 w-11 rounded-full border-4 transition active:scale-95 ${look.hairColor === color ? 'border-[#e7c97f] scale-105' : 'border-white/15'}`} style={{ backgroundColor: color }} />)}
        </div>
      </>}

      {section === "beard" && <div className="mt-3 grid grid-cols-2 gap-2">
        {SALON_FACIAL_HAIR.map((style) => <button key={style.id} aria-pressed={look.facialHair === style.id} className={`${button} ${look.facialHair === style.id ? selected : idle}`} onClick={() => setLook((value) => ({ ...value, facialHair: style.id }))}>
          <span className="flex items-center justify-between gap-2">{style.name}{look.facialHair === style.id && <Check size={16} weight="bold" />}</span>
          <small className="mt-1 block font-normal opacity-65">{money(style.price)}</small>
        </button>)}
      </div>}

      {section === "extras" && <div className="mt-3 grid grid-cols-2 gap-2">
        {SALON_ACCESSORIES.map((item) => <button key={item.id} aria-pressed={look.accessory === item.id} className={`${button} ${look.accessory === item.id ? selected : idle}`} onClick={() => setLook((value) => ({ ...value, accessory: item.id }))}>
          <span className="flex items-center justify-between gap-2">{item.name}{look.accessory === item.id && <Check size={16} weight="bold" />}</span>
          <small className="mt-1 block font-normal opacity-65">{item.price ? money(item.price) : 'Gratuit'}</small>
        </button>)}
      </div>}
      <button className={`${button} mt-3 w-full ${idle} text-center`} disabled={busy} onClick={onLeave}>Retour dans le salon</button>
    </div>

    <div className="mt-3 shrink-0 border-t border-white/12 bg-[#303e33] pt-3">
      <div className="flex items-center justify-between text-xs"><span className="text-white/60">Solde {money(balance)}</span><b className="text-[#e8c776]">Service {money(quote.price)}</b></div>
      <button className="mt-3 min-h-12 w-full rounded-xl bg-[#d9b264] px-4 py-3 font-bold text-[#292219] transition active:scale-[.98] disabled:opacity-45" disabled={!quote.ok || busy} onClick={() => quote.ok && onBook(quote.look, quote.price)}>
        {busy ? "Marième termine le look…" : "Réserver le fauteuil"}
      </button>
      {!quote.ok && <p role="status" className="mt-2 text-sm text-[#ffc5ae]">{quote.reason}</p>}
    </div>
  </div>;
}
