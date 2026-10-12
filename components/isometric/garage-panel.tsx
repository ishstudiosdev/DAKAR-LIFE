"use client";

import { CarProfile, Check, Drop, Gauge, Wrench } from "@phosphor-icons/react";
import { useState } from "react";
import { money } from "../game-provider";
import { VEHICLES, VEHICLE_COLORS, repairPrice, refuelPrice, vehicleQuote } from "@/lib/garage";

function CarPreview({ color, premium = false }: { color: string; premium?: boolean }) {
  return <div className="relative h-32 overflow-hidden rounded-2xl bg-[#d8ccb7]" aria-label="Aperçu du véhicule">
    <div className="absolute inset-x-0 bottom-0 h-10 bg-[#777a75]" />
    <div className="absolute bottom-5 left-1/2 h-9 w-44 -translate-x-1/2 rounded-[24px_34px_10px_10px] border-2 border-[#413a33]" style={{ backgroundColor: color }} />
    <div className="absolute bottom-[3.25rem] left-1/2 h-8 w-24 -translate-x-1/2 skew-x-[-12deg] rounded-t-xl border-2 border-[#413a33] bg-[#93aeb5]" />
    <div className="absolute bottom-3 left-1/2 h-7 w-7 -translate-x-[64px] rounded-full border-[6px] border-[#292b29] bg-[#9d9a8e]" />
    <div className="absolute bottom-3 right-1/2 h-7 w-7 translate-x-[64px] rounded-full border-[6px] border-[#292b29] bg-[#9d9a8e]" />
    {premium && <div className="absolute bottom-[4.35rem] left-[calc(50%+28px)] h-1 w-7 rounded-full bg-[#e6c76d]" />}
  </div>;
}

export function GaragePanel({ inventory, balance, activeVehicle, vehicleColors, fuel, condition, initialSelection, busy, onBuy, onSelect, onRefuel, onRepair, onLeave }: {
  inventory: string[]; balance: number; activeVehicle?: string; vehicleColors: Record<string, string>;
  fuel: Record<string, number>; condition: Record<string, number>; initialSelection: string | null; busy: boolean;
  onBuy: (id: string, color: string) => void; onSelect: (id: string, color: string) => void;
  onRefuel: (id: string) => void; onRepair: (id: string) => void; onLeave: () => void;
}) {
  const [selection, setSelection] = useState(initialSelection?.startsWith("car-") ? initialSelection : activeVehicle ?? VEHICLES[0].id);
  const item = VEHICLES.find((candidate) => candidate.id === selection) ?? VEHICLES[0];
  const [color, setColor] = useState(vehicleColors[item.id] ?? item.color);
  const owned = inventory.includes(item.id), selected = activeVehicle === item.id;
  const carFuel = fuel[item.id] ?? 100, carCondition = condition[item.id] ?? item.condition;
  const quote = vehicleQuote(item.id, color, inventory, balance);
  const base = "min-h-11 rounded-xl border px-3 py-3 text-left text-sm font-semibold transition active:scale-[.98] disabled:opacity-45";
  return <div className="flex min-h-0 max-h-[56dvh] flex-col">
    <div className="min-h-0 overflow-y-auto overscroll-contain pr-1">
      <p className="pr-10 text-xs font-semibold tracking-[.18em] text-[#d7bd78]">GARAGE MAMADOU · PLATEAU</p>
      <h2 className="mt-2 text-2xl font-bold tracking-tight">Choisis ta route</h2>
      <p className="mt-2 text-sm leading-relaxed text-white/68">« Jàmm rekk. On regarde la mécanique avant de parler du prix. »</p>
      <div className="mt-4"><CarPreview color={color} premium={item.id === "car-sahel"} /></div>

      <div className="mt-3 flex gap-2 overflow-x-auto pb-1">
        {VEHICLES.map((car) => <button key={car.id} onClick={() => { setSelection(car.id); setColor(vehicleColors[car.id] ?? car.color); }} className={`${base} min-w-36 ${selection === car.id ? "border-[#d7bd78] bg-[#d7bd78]/16" : "border-white/12 bg-white/6"}`}>
          <span className="flex items-center gap-2"><CarProfile size={18} weight="duotone" />{car.name}</span>
          <small className="mt-1 block font-normal text-white/55">{inventory.includes(car.id) ? "Dans ton garage" : money(car.price)}</small>
        </button>)}
      </div>

      <div className="mt-4 flex items-start justify-between gap-3">
        <div><b>{item.name}</b><p className="text-xs text-white/58">{item.subtitle}</p></div>
        <span className="rounded-lg bg-white/8 px-2 py-1 text-xs"><Gauge className="mr-1 inline" size={14} />{item.speed * 8} km/h</span>
      </div>
      <div className="mt-3 flex gap-2" aria-label="Choisir la peinture">
        {VEHICLE_COLORS.map((paint) => <button key={paint} aria-label={`Peinture ${paint}`} aria-pressed={color === paint} onClick={() => setColor(paint)} className={`h-10 w-10 rounded-full border-4 transition active:scale-95 ${color === paint ? "border-[#efd58f] scale-105" : "border-white/15"}`} style={{ backgroundColor: paint }} />)}
      </div>

      {owned && <div className="mt-4 grid grid-cols-2 gap-2">
        <div className="rounded-xl border border-white/10 bg-white/5 p-3"><Drop size={18} className="text-[#d7bd78]" /><b className="mt-2 block text-sm">Carburant {carFuel}%</b><button disabled={busy || carFuel >= 100 || balance < refuelPrice(carFuel)} onClick={() => onRefuel(item.id)} className="mt-2 text-xs text-[#e5c878]">Faire le plein · {money(refuelPrice(carFuel))}</button></div>
        <div className="rounded-xl border border-white/10 bg-white/5 p-3"><Wrench size={18} className="text-[#d7bd78]" /><b className="mt-2 block text-sm">État {carCondition}%</b><button disabled={busy || carCondition >= 100 || balance < repairPrice(carCondition)} onClick={() => onRepair(item.id)} className="mt-2 text-xs text-[#e5c878]">Réviser · {money(repairPrice(carCondition))}</button></div>
      </div>}
      <button className={`${base} mt-3 w-full border-white/12 bg-white/7 text-center`} onClick={onLeave}>Retour dans le garage</button>
    </div>
    <div className="mt-3 shrink-0 border-t border-white/12 bg-[#303e33] pt-3">
      <p className="text-xs text-white/55">Solde {money(balance)}</p>
      <button disabled={busy || (!quote.ok && !owned) || (owned && selected && vehicleColors[item.id] === color)} onClick={() => owned ? onSelect(item.id, color) : onBuy(item.id, color)} className="mt-3 min-h-12 w-full rounded-xl bg-[#d7bd78] px-4 py-3 font-bold text-[#29251c] transition active:scale-[.98] disabled:opacity-45">
        {owned ? selected ? <><Check className="mr-2 inline" size={18} weight="bold" />Véhicule actif</> : "Choisir comme véhicule actif" : `Acheter · ${money(item.price)}`}
      </button>
      {!quote.ok && !owned && <p role="status" className="mt-2 text-sm text-[#ffc5ae]">{quote.reason}</p>}
    </div>
  </div>;
}
