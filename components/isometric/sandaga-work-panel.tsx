"use client";

import { useState } from "react";
import { ArrowRight, Briefcase, Check, Clock, Package, ShoppingCart, UserCircle, X } from "@phosphor-icons/react";
import { careerLevel, requirementFor, roleFor, salaryFor, shiftReady, type Career } from "@/lib/careers";
import { sandagaNextStation, type SandagaStationId } from "@/lib/sandaga-workplace";
import { money } from "../game-provider";

type Shift = { step: number; correct: number };
type Props = {
  career: Career;
  employed: boolean;
  playerLevel: number;
  careerXp: number;
  performance: number;
  skills: Record<string, number>;
  nextShiftAt?: string | null;
  selection: string | null;
  shift: Shift | null;
  onHire: () => void;
  onStart: () => void;
  onTravel: (station: SandagaStationId) => void;
  onAnswer: (correct: boolean) => void;
};

const stationMeta = {
  customer: { label: "Conseil client", detail: "Écoute, conseille et protège la confiance.", Icon: UserCircle },
  checkout: { label: "Caisse", detail: "Compte juste, encaisse vite, garde ton calme.", Icon: ShoppingCart },
  stock: { label: "Réassort", detail: "Range les arrivages avant le prochain rush.", Icon: Package },
} satisfies Record<SandagaStationId, { label: string; detail: string; Icon: typeof Package }>;

export function SandagaWorkPanel(props: Props) {
  const [answer, setAnswer] = useState<number | null>(null);
  const requirement = requirementFor(props.career, props.playerLevel, props.skills);
  const ready = shiftReady(props.nextShiftAt);
  const expected = props.shift ? sandagaNextStation(props.shift.step) : null;

  if (!props.shift) {
    return <div>
      <p className="text-xs font-black uppercase tracking-[.16em] text-[#e8c66d]">Marché Sandaga · Équipe</p>
      <h2 className="mt-2 pr-8 text-2xl font-black">Le comptoir de Fatou</h2>
      <div className="mt-4 flex items-center gap-3 border-y border-white/10 py-4"><div className="grid h-11 w-11 place-items-center rounded-full bg-[#d9a647] text-[#302617]"><UserCircle size={26} weight="fill" /></div><div><b className="block">Fatou</b><span className="text-xs text-white/55">Cheffe des étals</span></div></div>
      {!props.employed ? <>
        <p className="mt-4 text-sm leading-relaxed text-white/75">« Ici, on vend avec le sourire et on compte sans se tromper. Montre-moi que tu es fiable. »</p>
        <div className="mt-4 flex items-center justify-between rounded-xl bg-black/15 p-3 text-sm"><span>{requirement.reason}</span><b className="text-[#e8c66d]">{money(props.career.baseSalary)}</b></div>
        <button disabled={!requirement.ok} onClick={props.onHire} className="mt-3 w-full rounded-xl bg-[#d9a647] px-4 py-3 font-black text-[#302617] transition active:scale-[.98] disabled:opacity-35">Passer l’entretien avec Fatou</button>
      </> : <>
        <div className="mt-4 grid grid-cols-2 gap-3 text-sm"><div className="rounded-xl bg-black/15 p-3"><span className="text-xs text-white/50">Poste</span><b className="mt-1 block">{roleFor(props.career, props.careerXp)}</b></div><div className="rounded-xl bg-black/15 p-3"><span className="text-xs text-white/50">Prochain salaire</span><b className="mt-1 block text-[#e8c66d]">{money(salaryFor(props.career, props.careerXp, props.performance))}</b></div></div>
        <div className="mt-3 flex items-center justify-between text-xs text-white/65"><span>Niveau métier {careerLevel(props.careerXp)}</span><span>Performance {props.performance}%</span></div>
        <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/10"><div className="h-full origin-left rounded-full bg-[#78b98a] transition-transform" style={{ transform: `scaleX(${props.performance / 100})` }} /></div>
        <div className="mt-4 flex items-center gap-2 text-sm"><Clock size={18} /><span>{props.career.shiftLabel}</span></div>
        {!ready && props.nextShiftAt && <p className="mt-2 text-xs text-white/55">Prochain shift : {new Intl.DateTimeFormat("fr-FR", { weekday: "long", hour: "2-digit", minute: "2-digit" }).format(new Date(props.nextShiftAt))}</p>}
        <button disabled={!ready} onClick={props.onStart} className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-[#d9a647] px-4 py-3 font-black text-[#302617] transition active:scale-[.98] disabled:opacity-35"><Briefcase size={19} weight="fill" />{ready ? "Enfiler le tablier et prendre son poste" : "Shift déjà effectué"}</button>
      </>}
    </div>;
  }

  const task = props.career.tasks[props.shift.step];
  if (!expected) return null;
  const meta = stationMeta[expected];
  const atStation = props.selection === expected;
  const selectedCorrect = answer === task.answer;
  return <div aria-live="polite">
    <div className="flex items-center justify-between text-xs font-black uppercase tracking-[.16em] text-[#e8c66d]"><span>Shift Sandaga</span><span>{props.shift.step + 1} / 3</span></div>
    <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/10"><div className="h-full origin-left rounded-full bg-[#d9a647] transition-transform duration-500" style={{ transform: `scaleX(${(props.shift.step + 1) / 3})` }} /></div>
    {!atStation ? <div className="mt-5"><meta.Icon size={32} className="text-[#e8c66d]" /><h3 className="mt-3 text-xl font-black">Rejoins : {meta.label}</h3><p className="mt-1 text-sm text-white/65">{meta.detail} Ton personnage doit s’y rendre avant de commencer.</p><button onClick={() => props.onTravel(expected)} className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-[#d9a647] px-4 py-3 font-black text-[#302617] active:scale-[.98]">Marcher vers le poste <ArrowRight size={18} weight="bold" /></button></div> : <>
      <div className="mt-4 flex items-center gap-3"><div className="grid h-10 w-10 place-items-center rounded-xl bg-[#d9a647]/20 text-[#e8c66d]"><meta.Icon size={23} /></div><div><b>{meta.label}</b><p className="text-xs text-white/50">{meta.detail}</p></div></div>
      <h3 className="mt-5 text-xl font-black leading-tight">{task.prompt}</h3>
      <div className="mt-4 grid gap-2">{task.choices.map((choice, index) => <button key={choice} disabled={answer !== null} onClick={() => setAnswer(index)} className={`rounded-xl border px-4 py-3 text-left text-sm font-bold transition active:scale-[.98] disabled:opacity-70 ${answer === index ? (selectedCorrect ? "border-[#78b98a] bg-[#315c40]" : "border-[#d88772] bg-[#713f35]") : "border-white/15 bg-white/8"}`}>{choice}</button>)}</div>
      {answer !== null && <div className={`mt-4 rounded-xl border p-3 text-sm ${selectedCorrect ? "border-[#78b98a]/40 bg-[#315c40]/55" : "border-[#d88772]/40 bg-[#713f35]/55"}`}><p className="flex items-center gap-2 font-black">{selectedCorrect ? <Check size={18} weight="bold" /> : <X size={18} weight="bold" />}{selectedCorrect ? "Bien joué" : "À revoir"}</p><p className="mt-1 text-white/70">{task.note}</p><button onClick={() => props.onAnswer(selectedCorrect)} className="mt-3 w-full rounded-xl bg-[#e8c66d] px-4 py-3 font-black text-[#302617] active:scale-[.98]">{props.shift.step === 2 ? "Terminer le shift" : "Poste suivant"}</button></div>}
    </>}
  </div>;
}
