"use client";
import { BatteryMedium, Drop, ForkKnife, Smiley, UsersThree, X } from '@phosphor-icons/react';
import { GameplayHelp } from "./gameplay-help";
import type { Needs } from '@/lib/needs-decay';
import { eligibleForMealAid, NEED_LABELS, needConsequence, needsCondition } from '@/lib/needs-effects';

const meters = [
  {key:'hunger',Icon:ForkKnife,color:'#df9560'}, {key:'energy',Icon:BatteryMedium,color:'#6cadd1'},
  {key:'fun',Icon:Smiley,color:'#b78dc6'}, {key:'social',Icon:UsersThree,color:'#7bb484'}, {key:'hygiene',Icon:Drop,color:'#70bcb0'},
] as const;
export function NeedsStatus({needs,balance,inside,busy,open,onToggle,onRecover}:{
  needs:Needs;balance:number;inside:boolean;busy:boolean;open:boolean;onToggle:()=>void;onRecover:(key:keyof Needs)=>void;
}) {
  const condition=needsCondition(needs),aid=eligibleForMealAid(needs,balance);
  const labels:Record<keyof Needs,string>={
    hunger:inside ? aid?'Repas solidaire · gratuit':'Préparer un encas · 500 VCFA':'Rentrer pour manger',
    energy:inside?'Se reposer · gratuit':'Rentrer se reposer',hygiene:inside?'Se laver · gratuit':'Rentrer se laver',
    fun:'Faire une pause · gratuit',social:'Appeler un proche · gratuit',
  };
  return <>
    {open&&<section id="needs-details" aria-labelledby="needs-title" className="absolute inset-x-3 bottom-40 z-50 max-h-[55dvh] overflow-y-auto rounded-2xl bg-[#303e33] p-4 text-[#fff8e7] shadow-xl sm:left-5 sm:right-auto sm:w-[390px]">
      <div className="flex items-start justify-between gap-3">
        <div><h2 id="needs-title" className="text-lg font-bold">Prendre soin de toi</h2><p className="mt-1 text-sm text-[#e3dcc7]">{condition.summary}</p></div>
        <button type="button" aria-label="Fermer les besoins" onClick={onToggle} className="focus-ring flex min-h-11 min-w-11 items-center justify-center rounded-xl hover:bg-white/10"><X size={20}/></button>
      </div>
      <p className="mt-3 text-xs leading-relaxed text-[#e3dcc7]">Sous 40, le rendement baisse. Sous 20, les effets s’accentuent. Sous 10 en faim ou énergie, les nouveaux shifts sont bloqués.</p>
      <p className="mt-2 text-xs font-semibold tabular-nums">Prochain shift : {Math.ceil(8*condition.durationMultiplier)} s · Marche : {Math.round(condition.walkMultiplier*100)} %</p>
      <dl className="mt-3 divide-y divide-white/15">
        {meters.map(({key})=><div key={key} className="py-3">
          <dt className="flex justify-between text-sm font-semibold"><span>{NEED_LABELS[key]}</span><span className="tabular-nums">{Math.round(needs[key])}/100</span></dt>
          <dd><p className="mt-1 text-xs leading-relaxed text-[#e3dcc7]">{needConsequence(key,needs[key])}</p>
            <button type="button" disabled={busy||needs[key]>=100} onClick={()=>onRecover(key)} className="focus-ring mt-2 min-h-11 rounded-xl bg-[#f4ce70] px-3 py-2 text-xs font-bold text-[#302617] hover:bg-[#ffe29a] disabled:cursor-not-allowed disabled:opacity-50">{labels[key]}</button>
          </dd>
        </div>)}
      </dl>
      <p className="pt-2 text-xs leading-relaxed text-[#e3dcc7]">Un shift consomme 12 énergie, 8 faim, 4 humeur, 3 hygiène et 2 social. Si tu manques d’argent et que ta faim est sous 20, un repas solidaire est disponible chez toi. Les besoins ne baissent pas dans un onglet masqué.</p>
    </section>}
    <footer className="absolute inset-x-3 bottom-3 z-40 rounded-2xl bg-[#3f4538]/95 p-3 text-[#fff8e7] shadow-xl sm:left-1/2 sm:w-[560px] sm:-translate-x-1/2">
      <div className="flex items-center gap-1"><GameplayHelp topic="needs"/>
      <button type="button" onClick={onToggle} aria-expanded={open} aria-controls="needs-details" className="focus-ring mb-1 flex min-h-11 w-full items-center justify-between gap-2 rounded-lg px-1 text-left hover:bg-white/5">
        <span role="status" className="text-xs font-bold">{condition.title}</span><span className="text-right text-[11px] text-[#e3dcc7]">{condition.canWork?`${Math.round(condition.payMultiplier*100)} % salaire · ${Math.round(condition.xpMultiplier*100)} % XP`:'Travail suspendu'} · Détails</span>
      </button></div>
      <div className="grid grid-cols-5 gap-3">{meters.map(({key,Icon,color})=><button type="button" key={key} onClick={onToggle} aria-label={`${NEED_LABELS[key]} : ${Math.round(needs[key])} sur 100. ${needConsequence(key,needs[key])}`} className="focus-ring min-h-11 rounded-lg text-left hover:bg-white/5">
        <span className="mb-2 flex items-center justify-between"><Icon size={18} style={{color}}/><span className="text-[10px] tabular-nums text-[#e3dcc7]">{Math.round(needs[key])}</span></span>
        <span className="block h-1.5 overflow-hidden rounded-full bg-black/20"><span style={{width:`${needs[key]}%`,background:needs[key]<20?'#ec6d61':color}} className="block h-full rounded-full"/></span>
        <span className="mt-1 block text-[9px] text-[#e3dcc7]">{NEED_LABELS[key]}</span>
      </button>)}</div>
    </footer>
  </>;
}
