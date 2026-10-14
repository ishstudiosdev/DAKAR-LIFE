"use client";
import { Shell } from "@/components/shell";
import { homes } from "@/lib/data";
import { housing, housingQuote, portfolioValue } from "@/lib/housing";
import { money, useGame } from "@/components/game-provider";
import { House, Star } from "@/components/icons";
import { CarProfile, UsersThree, Armchair, DoorOpen, TrendUp } from "@phosphor-icons/react";

export default function Homes() {
  const { player, update, spend, notify } = useGame();
  const owned = [...new Set(player.ownedHomes ?? ["Chambre de bonne", player.home])];
  const current = housing(player.home);
  return <Shell title="Ton patrimoine">
    <section className="mb-6 overflow-hidden rounded-3xl border border-[#d7bd78]/20 bg-[#20342b] p-5 shadow-2xl md:p-7">
      <div className="grid gap-6 md:grid-cols-[1.2fr_.8fr] md:items-end"><div>
        <p className="text-xs font-black uppercase tracking-[.2em] text-[#e8ba62]">Sama kër · ma progression</p>
        <h2 className="mt-2 text-2xl font-black text-[#fff3d5] md:text-3xl">De ta première chambre à la villa.</h2>
        <p className="mt-2 max-w-2xl text-sm leading-relaxed text-[#d8ceb8]">Chaque logement augmente ta capacité de meubles, le nombre d’invités et les pièces disponibles. Ton aménagement est sauvegardé séparément dans chaque propriété.</p>
      </div><div className="grid grid-cols-2 gap-3"><Stat icon={<TrendUp size={20}/>} label="Patrimoine" value={money(portfolioValue(owned))}/><Stat icon={<Armchair size={20}/>} label="Capacité actuelle" value={`${current.furnitureLimit} meubles`}/></div></div>
    </section>
    <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">{homes.map((h) => {
      const tier=housing(String(h.name)), quote=housingQuote(String(h.name),owned,player.balance), active=player.home===h.name;
      const progress=Math.min(100,Math.round(player.balance/Math.max(1,tier.purchasePrice)*100));
      return <article key={h.id} className={`panel group overflow-hidden transition duration-300 ${active?"border-[#d7bd78] shadow-[0_0_35px_rgba(215,189,120,.14)]":"hover:-translate-y-1"}`}>
        <div className="relative h-44 overflow-hidden bg-[#1d2b24] p-5"><div className="absolute inset-0 opacity-30" style={{backgroundImage:"linear-gradient(135deg,transparent 45%,#d39a4a22 45% 55%,transparent 55%),linear-gradient(45deg,transparent 45%,#fff1c610 45% 55%,transparent 55%)",backgroundSize:"46px 46px"}}/><House size={64} weight="duotone" className="relative transition-transform duration-300 group-hover:-translate-y-1" style={{color:Number(h.quality)>=4?"#e2b85f":"#8fae98"}}/><span className="absolute right-4 top-4 rounded-full bg-black/30 px-3 py-1 text-[10px] font-black uppercase tracking-widest text-[#eed396]">{tier.label}</span><span className="absolute bottom-4 left-5 flex gap-0.5">{Array.from({length:5}).map((_,i)=><Star key={i} size={13} weight={i<Number(h.quality)?"fill":"regular"} className="text-[#e8a045]"/>)}</span>{active&&<span className="absolute bottom-4 right-4 rounded-full bg-[#e8a045] px-3 py-1 text-[10px] font-black text-[#21170d]">CHEZ TOI</span>}</div>
        <div className="p-5"><p className="text-xs font-bold text-[#c9a882]">{h.hood} · {tier.area} m²</p><h2 className="mt-1 text-xl font-black">{h.name}</h2>
          <div className="mt-4 grid grid-cols-4 gap-2 text-center text-[10px] text-[#c9bca4]"><Mini icon={<DoorOpen size={18}/>} text={`${tier.rooms} pièces`}/><Mini icon={<Armchair size={18}/>} text={`${tier.furnitureLimit} objets`}/><Mini icon={<UsersThree size={18}/>} text={`${tier.guests} invités`}/><Mini icon={<CarProfile size={18}/>} text={`${tier.garage} garage`}/></div>
          <div className="mt-4 flex flex-wrap gap-1.5">{tier.features.map(feature=><span key={feature} className="rounded-full border border-white/10 bg-white/5 px-2.5 py-1 text-[10px] text-[#ddd2be]">{feature}</span>)}</div>
          {!quote.owned&&<div className="mt-4"><div className="flex justify-between text-[10px] text-[#aa9d88]"><span>Épargne</span><span>{progress}%</span></div><div className="mt-1 h-1.5 overflow-hidden rounded-full bg-black/25"><div className="h-full rounded-full bg-[#d9ac58] transition-all" style={{width:`${progress}%`}}/></div></div>}
          <div className="mt-5 flex items-end justify-between gap-3"><span><b>{quote.owned?money(Number(h.rent))+" / jour":money(tier.purchasePrice)}</b><small className="block text-[#c9a882]">{quote.owned?`${money(tier.propertyValue)} de valeur`:"prix d’acquisition"}</small></span><button disabled={active||!quote.ok} onClick={()=>{if(!quote.ok)return;if(!quote.owned){if(!spend(quote.cost))return;update({ownedHomes:[...new Set([...owned,String(h.name)])],home:String(h.name)});notify(`${h.name} acheté. Bienvenue chez toi !`)}else{update({home:String(h.name)});notify(`Tu habites maintenant à ${h.name}.`)}}} className="focus-ring rounded-xl bg-[#f0e5d1] px-4 py-2.5 text-xs font-black text-[#231b14] disabled:bg-[#253029] disabled:text-[#6f7a71]">{active?"Chez toi":quote.owned?"Emménager":"Acheter"}</button></div>{!quote.ok&&<p className="mt-3 text-xs text-[#e3a28b]">{quote.reason}</p>}
        </div></article>})}</div>
  </Shell>;
}
function Stat({icon,label,value}:{icon:React.ReactNode;label:string;value:string}){return <div className="rounded-2xl border border-white/10 bg-black/15 p-3"><span className="text-[#e8ba62]">{icon}</span><small className="mt-2 block text-[10px] uppercase tracking-wider text-[#b8ad99]">{label}</small><b className="mt-1 block text-sm text-[#fff3d5]">{value}</b></div>}
function Mini({icon,text}:{icon:React.ReactNode;text:string}){return <span className="flex flex-col items-center gap-1">{icon}{text}</span>}
