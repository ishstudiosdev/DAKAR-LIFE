"use client";

import { CarProfile, Check, Drop, Gauge, Wrench } from "@phosphor-icons/react";
import { useEffect, useState } from "react";
import { VehiclePreview } from "./vehicle-preview";
import { money } from "../game-provider";
import { VEHICLES, repairPrice, refuelPrice, vehicleQuote } from "@/lib/garage";
import { resolveVehicleId } from "@/lib/vehicle-catalog";

export function GaragePanel({ inventory, balance, activeVehicle, vehicleColors, fuel, condition, garageSlots, initialSelection, busy, onBuy, onSelect, onRefuel, onRepair, onLeave, pendingId, serials }: {
  inventory: string[]; balance: number; activeVehicle?: string; vehicleColors: Record<string, string>;
  fuel: Record<string, number>; condition: Record<string, number>; garageSlots: number; initialSelection: string | null; busy: boolean;
  onBuy: (id: string, color: string) => void | Promise<void>; onSelect: (id: string, color: string) => void;
  pendingId?:string; serials?:Record<string,number>;
  onRefuel: (id: string) => void; onRepair: (id: string) => void; onLeave: () => void;
}) {
  const [selection, setSelection] = useState(resolveVehicleId(pendingId || (initialSelection?.startsWith("car-") ? initialSelection : activeVehicle ?? VEHICLES[0].id)));
  const item = VEHICLES.find((candidate) => candidate.id === selection) ?? VEHICLES[0];
  const owned = inventory.includes(item.id), selected = activeVehicle === item.id;
  const carFuel = fuel[item.id] ?? 100, carCondition = condition[item.id] ?? item.condition;
  const [stock,setStock]=useState<Record<string,{remaining:number|null;editionSize:number|null}>>();
  const [stockError,setStockError]=useState(''),[refresh,setRefresh]=useState(0),[category,setCategory]=useState('all');
  useEffect(()=>{
    let cancelled=false;const controller=new AbortController();
    const load=async()=>{try{
      const r=await fetch('/api/vehicles',{cache:'no-store',signal:controller.signal}),j=await r.json();
      if(cancelled)return;if(!r.ok||!j.available)throw Error(j.reason||'Stock indisponible.');setStock(j.stock);setStockError('');
    }catch(error){if(!cancelled){setStock(undefined);setStockError(error instanceof Error?error.message:'Stock indisponible.');}}};
    void load();const timer=setInterval(load,15000);return()=>{cancelled=true;controller.abort();clearInterval(timer);};
  },[refresh]);
  const paint=item.color;
  const quote = vehicleQuote(item.id, paint, inventory, balance, stock);
  const pending=pendingId===item.id,stockBlocked=!owned&&!stock;
  const ownedCount=VEHICLES.filter(car=>inventory.includes(car.id)).length;
  const housingBlocked=!owned&&(garageSlots<=0||ownedCount>=garageSlots);
  const visible=VEHICLES.filter(car=>category==='owned'?inventory.includes(car.id):car.colorKey==='light-blue'&&(category!=='limited'||car.topTier)&&(category!=='beginner'||!car.topTier));
  const base = "min-h-11 rounded-xl border px-3 py-3 text-left text-sm font-semibold transition active:scale-[.98] disabled:opacity-45";
  return <div className="flex min-h-0 max-h-[66dvh] flex-col">
    <div className="min-h-0 overflow-y-auto overscroll-contain pr-1">
      <p className="pr-10 text-xs font-semibold tracking-[.18em] text-[#d7bd78]">GARAGE MAMADOU · PLATEAU</p>
      <h2 className="mt-2 text-2xl font-bold tracking-tight">Choisis ta route</h2>
      <p className="mt-2 text-sm leading-relaxed text-white/68">« Jàmm rekk. On regarde la mécanique avant de parler du prix. »</p>
      <div className="mt-4"><VehiclePreview vehicle={item} color={paint} /></div>
      <p className="mt-3 text-sm text-[#e5c878]">5 modèles accessibles · 4 modèles prestige · 5 couleurs chacun</p>
      <p className="mt-2 text-xs text-white/75">Un seul véhicule par modèle. Prix croissants : bleu clair, violet, or, blanc, noir. Les quatre modèles prestige sont limités ; stock partagé sur ce serveur local.</p>
      <div className="mt-3 flex flex-wrap gap-2">{[['all','Tous'],['beginner','Première voiture'],['limited','Prestige limité'],['owned','Mon garage']].map(([key,label])=><button key={key} aria-pressed={category===key} onClick={()=>setCategory(key)} className={`${base} ${category===key?'border-[#d7bd78] bg-[#d7bd78]/16':'border-white/12'}`}>{label}</button>)}</div>
      {pendingId&&<button className={`${base} mt-2 w-full border-amber-200 text-amber-100`} onClick={()=>setSelection(pendingId)}>Reprendre mon achat · sans second débit</button>}

      <div className="mt-3 grid grid-cols-2 gap-2 pb-1">
        {visible.map((car) => <button key={car.id} aria-pressed={car.model===item.model} onClick={() => setSelection(VEHICLES.find(owned=>owned.model===car.model&&inventory.includes(owned.id))?.id??car.id)} className={`${base} ${car.model===item.model ? "border-[#d7bd78] bg-[#d7bd78]/16" : "border-white/12 bg-white/6"}`}>
          <span className="flex items-center gap-2"><CarProfile size={18} weight="duotone" />{category==='owned'?car.name:car.modelName||car.name}</span>
          <small className="mt-1 block font-normal text-white/55">{inventory.includes(car.id) ? "Dans ton garage" : money(car.price)}</small>
        </button>)}
      </div>
      {visible.length===0&&<p className="mt-3 text-sm text-white/60">Ton garage est encore vide.</p>}

      <div className="mt-4 flex items-start justify-between gap-3">
        <div><b>{item.name}</b><p className="text-xs text-white/58">{item.subtitle}</p></div>
        <span className="rounded-lg bg-white/8 px-2 py-1 text-xs"><Gauge className="mr-1 inline" size={14} />{item.speed * 8} km/h</span>
      </div>
      <div className="mt-3 grid grid-cols-2 gap-2 sm:grid-cols-3" aria-label="Choisir une couleur et son niveau">
        {VEHICLES.filter(car=>car.model===item.model).map(car=><button key={car.id} aria-pressed={item.id===car.id} onClick={()=>setSelection(car.id)} className={`${base} px-2 ${item.id===car.id?'border-[#d7bd78] bg-[#d7bd78]/16':'border-white/15'}`}>
          <span className="mb-2 block h-5 w-5 rounded-full border border-black/20" style={{background:car.color}}/>
          <span className="block text-xs">{car.colorName} · niveau {(car.tier??0)+1}</span><small className="mt-1 block text-xs">{money(car.price)}</small>
          <small className="mt-1 block text-xs text-[#e5c878]">{car.editionSize?(stock?.[car.id]?`${stock[car.id].remaining}/${car.editionSize} disponibles`:`${car.editionSize} exemplaires`):'Série accessible · non limitée'}</small>
        </button>)}
      </div>
      <p className="mt-3 text-xs text-white/80">{item.topTier?`${Math.round((1-(item.fuelRate??.55)/.55)*100)} % de carburant économisé · ${item.effect} · intensité ${item.effectLevel}/5`:'Entretien accessible · consommation standard · sans effet prestige'}</p>
      {item.editionSize&&<p className="mt-2 text-xs text-[#e5c878]">{serials?.[item.id]?`Ton exemplaire n° ${serials[item.id]}/${item.editionSize}`:`Édition de ${item.editionSize} exemplaires dans ce coloris`} · Couleur et avantages fixes.</p>}
      {stockError&&<p role="status" className="mt-2 text-xs text-[#ffc5ae]">{stockError} <button className="underline" onClick={()=>setRefresh(n=>n+1)}>Réessayer</button></p>}

      {owned && <div className="mt-4 grid grid-cols-2 gap-2">
        <div className="rounded-xl border border-white/10 bg-white/5 p-3"><Drop size={18} className="text-[#d7bd78]" /><b className="mt-2 block text-sm">Carburant {carFuel}%</b><button disabled={busy || carFuel >= 100 || balance < refuelPrice(carFuel)} onClick={() => onRefuel(item.id)} className="mt-2 text-xs text-[#e5c878]">Faire le plein · {money(refuelPrice(carFuel))}</button></div>
        <div className="rounded-xl border border-white/10 bg-white/5 p-3"><Wrench size={18} className="text-[#d7bd78]" /><b className="mt-2 block text-sm">État {carCondition}%</b><button disabled={busy || carCondition >= 100 || balance < repairPrice(carCondition)} onClick={() => onRepair(item.id)} className="mt-2 text-xs text-[#e5c878]">Réviser · {money(repairPrice(carCondition))}</button></div>
      </div>}
      <button disabled={busy} className={`${base} mt-3 w-full border-white/12 bg-white/7 text-center`} onClick={onLeave}>Retour dans le garage</button>
    </div>
    <div className="mt-3 shrink-0 border-t border-white/12 bg-[#303e33] pt-3">
      <p className="text-xs text-white/55">Solde {money(balance)}</p>
      <button disabled={busy || housingBlocked || stockBlocked || !!pendingId&&!pending || !pending&&(!quote.ok&&!owned || owned&&selected&&(vehicleColors[item.id]??item.color)===paint)} onClick={async () => {if(owned)onSelect(item.id,paint);else await onBuy(item.id,paint);setRefresh(n=>n+1);}} className="mt-3 min-h-12 w-full rounded-xl bg-[#d7bd78] px-4 py-3 font-bold text-[#29251c] transition active:scale-[.98] disabled:opacity-45">
        {busy?'Vérification…':pending?'Finaliser mon achat · déjà débité':stockBlocked?'Vérification du stock…':owned ? selected && (vehicleColors[item.id]??item.color)===paint ? <><Check className="mr-2 inline" size={18} weight="bold" />Véhicule actif</> : "Choisir ce véhicule et cette peinture" : `Acheter · ${money(item.price)}`}
      </button>
      {housingBlocked&&<p role="status" className="mt-2 text-sm text-[#ffc5ae]">{garageSlots<=0?"Achète d’abord un logement avec garage.":"Ton garage est plein. Améliore ton logement."}</p>}
      {!quote.ok && !owned && !pending && <p role="status" className="mt-2 text-sm text-[#ffc5ae]">{quote.reason}</p>}
    </div>
  </div>;
}
