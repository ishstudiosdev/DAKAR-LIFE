"use client";
import { useState } from "react";
import { Archive, ArrowRight, Briefcase, Check, Clock, FileArrowUp, ListChecks, UsersThree, UserCircle, X } from "@phosphor-icons/react";
import { careerLevel, requirementFor, roleFor, salaryFor, shiftReady, type Career } from "@/lib/careers";
import { officeNextStation, type OfficeStationId } from "@/lib/office-workplace";
import { money } from "../game-provider";

type Shift = { step: number; correct: number };
type Props = { career: Career; employed: boolean; playerLevel: number; careerXp: number; performance: number; skills: Record<string,number>; nextShiftAt?: string|null; selection: string|null; shift: Shift|null; onHire:()=>void; onStart:()=>void; onTravel:(station:OfficeStationId)=>void; onAnswer:(correct:boolean)=>void };
const stations = {
  reception: { label: "Accueil & priorités", detail: "Lis les échéances avant de distribuer les dossiers.", Icon: ListChecks },
  archives: { label: "Salle des archives", detail: "Vérifie chaque pièce avant le classement.", Icon: Archive },
  meeting: { label: "Salle de réunion", detail: "Prépare l’ordre du jour pour l’équipe.", Icon: UsersThree },
  delivery: { label: "Service courrier", detail: "Trace et remets le dossier final au bon service.", Icon: FileArrowUp },
} satisfies Record<OfficeStationId,{label:string;detail:string;Icon:typeof Archive}>;

export function OfficeWorkPanel(props: Props) {
  const [answer,setAnswer]=useState<number|null>(null);
  const requirement=requirementFor(props.career,props.playerLevel,props.skills), ready=shiftReady(props.nextShiftAt);
  const expected=props.shift?officeNextStation(props.shift.step):null;
  if(!props.shift) return <div>
    <p className="text-xs font-black uppercase tracking-[.16em] text-[#9fc6d7]">Tour Diallo · 8e étage</p>
    <h2 className="mt-2 pr-8 text-2xl font-black">Direction des opérations</h2>
    <div className="mt-4 flex items-center gap-3 border-y border-white/10 py-4"><div className="grid h-11 w-11 place-items-center rounded-xl bg-[#315b72] text-[#e8f3f7]"><UserCircle size={27} weight="fill"/></div><div><b className="block">M. Diallo</b><span className="text-xs text-white/55">Directeur des opérations</span></div></div>
    {!props.employed?<><p className="mt-4 text-sm leading-relaxed text-white/75">« Ici, un dossier en retard bloque tout un service. Montre-moi que tu sais organiser, vérifier et livrer proprement. »</p><div className="mt-4 flex items-center justify-between rounded-xl bg-black/15 p-3 text-sm"><span>{requirement.reason}</span><b className="text-[#9fc6d7]">{money(props.career.baseSalary)}</b></div><button disabled={!requirement.ok} onClick={props.onHire} className="mt-3 w-full rounded-xl bg-[#9fc6d7] px-4 py-3 font-black text-[#183140] transition active:scale-[.98] disabled:opacity-35">Passer l’entretien avec M. Diallo</button></>:<>
      <div className="mt-4 grid grid-cols-2 gap-3 text-sm"><div className="rounded-xl bg-black/15 p-3"><span className="text-xs text-white/50">Poste</span><b className="mt-1 block">{roleFor(props.career,props.careerXp)}</b></div><div className="rounded-xl bg-black/15 p-3"><span className="text-xs text-white/50">Prochain salaire</span><b className="mt-1 block text-[#9fc6d7]">{money(salaryFor(props.career,props.careerXp,props.performance))}</b></div></div>
      <div className="mt-3 flex justify-between text-xs text-white/65"><span>Niveau bureau {careerLevel(props.careerXp)}</span><span>Performance {props.performance}%</span></div><div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/10"><div className="h-full origin-left rounded-full bg-[#75a6bb] transition-transform" style={{transform:`scaleX(${props.performance/100})`}}/></div>
      <div className="mt-4 flex items-center gap-2 text-sm"><Clock size={18}/><span>{props.career.shiftLabel}</span></div>{!ready&&props.nextShiftAt&&<p className="mt-2 text-xs text-white/55">Prochain shift : {new Intl.DateTimeFormat("fr-FR",{weekday:"long",hour:"2-digit",minute:"2-digit"}).format(new Date(props.nextShiftAt))}</p>}<button disabled={!ready} onClick={props.onStart} className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-[#9fc6d7] px-4 py-3 font-black text-[#183140] active:scale-[.98] disabled:opacity-35"><Briefcase size={19} weight="fill"/>{ready?"Mettre sa tenue et pointer":"Shift déjà effectué"}</button>
    </>}
  </div>;
  if(!expected)return null;
  const task=props.career.tasks[props.shift.step], meta=stations[expected], at=props.selection===expected, correct=answer===task.answer, Icon=meta.Icon;
  return <div aria-live="polite"><div className="flex items-center justify-between text-xs font-black uppercase tracking-[.16em] text-[#9fc6d7]"><span>Shift Tour Diallo</span><span>{props.shift.step+1} / 4</span></div><div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/10"><div className="h-full origin-left rounded-full bg-[#75a6bb] transition-transform" style={{transform:`scaleX(${(props.shift.step+1)/4})`}}/></div>
    {!at?<div className="mt-5"><Icon size={34} className="text-[#9fc6d7]"/><h3 className="mt-3 text-xl font-black">Rejoins : {meta.label}</h3><p className="mt-1 text-sm text-white/65">{meta.detail} Ton personnage doit rejoindre le poste.</p><button onClick={()=>props.onTravel(expected)} className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-[#9fc6d7] px-4 py-3 font-black text-[#183140] active:scale-[.98]">Marcher vers le poste <ArrowRight size={18} weight="bold"/></button></div>:<><div className="mt-4 flex items-center gap-3"><div className="grid h-10 w-10 place-items-center rounded-xl bg-[#75a6bb]/20 text-[#9fc6d7]"><Icon size={23}/></div><div><b>{meta.label}</b><p className="text-xs text-white/50">{meta.detail}</p></div></div><h3 className="mt-5 text-xl font-black leading-tight">{task.prompt}</h3><div className="mt-4 grid gap-2">{task.choices.map((choice,index)=><button key={choice} disabled={answer!==null} onClick={()=>setAnswer(index)} className={`rounded-xl border px-4 py-3 text-left text-sm font-bold active:scale-[.98] disabled:opacity-70 ${answer===index?(correct?"border-[#78b98a] bg-[#315c40]":"border-[#d88772] bg-[#713f35]"):"border-white/15 bg-white/8"}`}>{choice}</button>)}</div>{answer!==null&&<div className={`mt-4 rounded-xl border p-3 text-sm ${correct?"border-[#78b98a]/40 bg-[#315c40]/55":"border-[#d88772]/40 bg-[#713f35]/55"}`}><p className="flex items-center gap-2 font-black">{correct?<Check size={18}/>:<X size={18}/>} {correct?"Dossier traité":"M. Diallo corrige"}</p><p className="mt-1 text-white/70">{task.note}</p><button onClick={()=>props.onAnswer(correct)} className="mt-3 w-full rounded-xl bg-[#9fc6d7] px-4 py-3 font-black text-[#183140] active:scale-[.98]">{props.shift.step===3?"Remettre le dossier et terminer":"Poste suivant"}</button></div>}</>}
  </div>;
}
