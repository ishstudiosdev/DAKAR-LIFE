'use client';
import { activitiesAt, quoteCityActivity, type CityActivity, type CityProgress } from '@/lib/city-activities';
import { GameplayHelp } from "./gameplay-help";
import { money } from '../game-provider';

export function CityActivityList({placeId,player,now,busy,onStart}:{placeId:string;player:CityProgress;now:number;busy:boolean;onStart:(a:CityActivity)=>void}) {
  const activities=activitiesAt(placeId);
  if(!activities.length)return null;
  return <section className="mt-4 space-y-2" aria-label="Activités du quartier">
    <div className="flex items-center justify-between"><span className="text-sm font-bold">Les missions du quartier</span><GameplayHelp topic="activities"/></div>
    {activities.map(a=>{const q=quoteCityActivity(player,a,now);return <button key={a.id} disabled={busy||!q.allowed}
      onClick={()=>onStart(a)} className="w-full rounded-xl border border-[#6ee2ce]/30 bg-[#123d49] p-3 text-left transition hover:bg-[#1b5261] disabled:opacity-55">
      <b className="block text-sm text-[#fff0ba]">{a.title}</b>
      <span className="mt-1 block text-xs leading-relaxed text-white/75">{a.description}</span>
      <span className="mt-2 block text-xs font-bold text-[#82eac7]">+{money(q.money)} · +{q.xp} XP · +{q.status} statut · {Math.ceil(q.duration/1000)} s</span>
      {q.reason&&<span className="mt-2 block text-xs text-[#ffda96]">{q.reason}</span>}
    </button>})}
    <p className="text-[11px] text-white/55">Coût : 8 énergie, 5 faim, 3 hygiène. Bonus humeur et social. Nouvelle mission 2 min après la récompense.</p>
  </section>;
}
