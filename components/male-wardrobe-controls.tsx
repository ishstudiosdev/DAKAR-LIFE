"use client";
import {maleOutfitSlot,setMaleOutfitSlot} from '@/lib/male-customization';
const SLOTS=[
  {label:'Haut',options:[['male-original','T-shirt original'],['male-indigo','T-shirt indigo ajusté']]},
  {label:'Pantalon',options:[['original','Jogger jaune'],['tapered','Jogger fuselé ardoise']]},
  {label:'Chaussures',options:[['original','Baskets originales'],['cream','Baskets crème']]},
] as const;
export function MaleWardrobeControls({outfit,onChange}:{outfit:string;onChange:(value:string)=>void}){
  return <div className="space-y-4">{SLOTS.map((slot,index)=><fieldset key={slot.label}>
    <legend className="mb-2 font-bold">{slot.label}</legend><div className="flex flex-wrap gap-2">{slot.options.map(([id,label])=>{
      const current=maleOutfitSlot(outfit,index);const active=current===id||(index===0&&id==='male-original'&&current==='original');
      return <button type="button" key={id} aria-pressed={active} onClick={()=>onChange(setMaleOutfitSlot(outfit,index,id))} className={`min-h-11 rounded-xl px-3 py-3 ${active?'bg-[#e8a045] text-black':'bg-white/10'}`}>{label}</button>;
    })}</div></fieldset>)}</div>;
}
