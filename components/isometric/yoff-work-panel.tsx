"use client";

import { useState } from "react";
import { ArrowRight, Briefcase, CheckCircle, Clock, Compass, Drop, ShieldCheck, UserCircle, X } from "../icons";
import { careerLevel, requirementFor, roleFor, salaryFor, type Career } from "@/lib/careers";
import { yoffNextStation, type SeaCondition, type YoffStationId } from "@/lib/yoff-workplace";
import { money } from "../game-provider";

type Shift = { step: number; correct: number };
type Props = {
  career: Career; employed: boolean; playerLevel: number; careerXp: number; performance: number;
  skills: Record<string, number>; energy: number; nextShiftAt?: string | null; selection: string | null;
  shift: Shift | null; condition: SeaCondition; ready: boolean;
  onHire: () => void; onStart: () => void; onTravel: (station: YoffStationId) => void; onAnswer: (correct: boolean) => void;
};

const stations = {
  safety: { label: "Sécurité & météo", detail: "Prépare l’équipage avant de prendre la mer.", Icon: ShieldCheck },
  nets: { label: "Filets", detail: "Répare les mailles et protège la prochaine prise.", Icon: Compass },
  sorting: { label: "Tri de la prise", detail: "Glace et trie le poisson dès l’arrivée.", Icon: Drop },
} satisfies Record<YoffStationId, { label: string; detail: string; Icon: typeof Compass }>;

export function YoffWorkPanel(props: Props) {
  const [answer, setAnswer] = useState<number | null>(null);
  const requirement = requirementFor(props.career, props.playerLevel, props.skills);
  const expected = props.shift ? yoffNextStation(props.shift.step) : null;
  if (!props.shift) return <div>
    <p className="text-xs font-black uppercase tracking-[.16em] text-[#91c8c6]">Quai de Yoff · Équipage</p>
    <h2 className="mt-2 pr-8 text-2xl font-black">La pirogue de Mbaye</h2>
    <div className="mt-4 flex items-center gap-3 border-y border-white/10 py-4"><div className="grid h-11 w-11 place-items-center rounded-full bg-[#5e9d98] text-[#eaf7ef]"><UserCircle size={26} weight="fill" /></div><div><b className="block">Mbaye</b><span className="text-xs text-white/55">Patron de pirogue</span></div></div>
    <div className="mt-4 border-l-4 border-[#5e9d98] bg-black/15 p-3"><div className="flex items-center justify-between gap-3"><b>{props.condition.label}</b><span className="text-xs text-[#91c8c6]">Prime mer ×{props.condition.payMultiplier.toFixed(2)}</span></div><p className="mt-1 text-xs text-white/60">{props.condition.detail}</p></div>
    {props.energy < 40 && <div className="mt-3 rounded-xl border border-[#c98268]/45 bg-[#70453b]/55 p-3 text-sm"><b>Énergie basse : {Math.round(props.energy)}%</b><p className="mt-1 text-xs text-white/65">Une sortie en mer fatigué réduit la qualité et la valeur de la prise.</p></div>}
    {!props.employed ? <><p className="mt-4 text-sm text-white/75">« La mer ne pardonne pas l’improvisation. Montre-moi que tu écoutes l’équipage. »</p><div className="mt-4 flex items-center justify-between rounded-xl bg-black/15 p-3 text-sm"><span>{requirement.reason}</span><b className="text-[#91c8c6]">{money(props.career.baseSalary)}</b></div><button disabled={!requirement.ok} onClick={props.onHire} className="mt-3 w-full rounded-xl bg-[#5e9d98] px-4 py-3 font-black text-[#132c2b] active:scale-[.98] disabled:opacity-35">Passer l’entretien avec Mbaye</button></> : <>
      <div className="mt-4 grid grid-cols-2 gap-3 text-sm"><div className="rounded-xl bg-black/15 p-3"><span className="text-xs text-white/50">Poste</span><b className="mt-1 block">{roleFor(props.career, props.careerXp)}</b></div><div className="rounded-xl bg-black/15 p-3"><span className="text-xs text-white/50">Base du shift</span><b className="mt-1 block text-[#91c8c6]">{money(salaryFor(props.career, props.careerXp, props.performance))}</b></div></div>
      <div className="mt-3 flex items-center justify-between text-xs text-white/65"><span>Niveau pêche {careerLevel(props.careerXp)}</span><span>Performance {props.performance}%</span></div><div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/10"><div className="h-full origin-left rounded-full bg-[#5e9d98]" style={{ transform: `scaleX(${props.performance / 100})` }} /></div>
      <div className="mt-4 flex items-center gap-2 text-sm"><Clock size={18} /><span>{props.career.shiftLabel}</span></div><button disabled={!props.ready} onClick={props.onStart} className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-[#5e9d98] px-4 py-3 font-black text-[#132c2b] active:scale-[.98] disabled:opacity-35"><Briefcase size={19} weight="fill" />{props.ready ? "Enfiler la tenue et rejoindre l’équipage" : "Sortie déjà effectuée"}</button>
    </>}
  </div>;

  if (!expected) return null;
  const task = props.career.tasks[props.shift.step], meta = stations[expected], atStation = props.selection === expected, selectedCorrect = answer === task.answer;
  const StationIcon = meta.Icon;
  return <div aria-live="polite">
    <div className="flex items-center justify-between text-xs font-black uppercase tracking-[.16em] text-[#91c8c6]"><span>Sortie en mer · {props.condition.label}</span><span>{props.shift.step + 1} / 3</span></div><div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/10"><div className="h-full origin-left rounded-full bg-[#5e9d98] transition-transform" style={{ transform: `scaleX(${(props.shift.step + 1) / 3})` }} /></div>
    {!atStation ? <div className="mt-5"><StationIcon size={32} className="text-[#91c8c6]" /><h3 className="mt-3 text-xl font-black">Rejoins : {meta.label}</h3><p className="mt-1 text-sm text-white/65">{meta.detail}</p><button onClick={() => props.onTravel(expected)} className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-[#5e9d98] px-4 py-3 font-black text-[#132c2b] active:scale-[.98]">Marcher vers le poste <ArrowRight size={18} weight="bold" /></button></div> : <><div className="mt-4 flex items-center gap-3"><div className="grid h-10 w-10 place-items-center rounded-xl bg-[#5e9d98]/20 text-[#91c8c6]"><StationIcon size={23} /></div><div><b>{meta.label}</b><p className="text-xs text-white/50">{meta.detail}</p></div></div><h3 className="mt-5 text-xl font-black leading-tight">{task.prompt}</h3><div className="mt-4 grid gap-2">{task.choices.map((choice, index) => <button key={choice} disabled={answer !== null} onClick={() => setAnswer(index)} className={`rounded-xl border px-4 py-3 text-left text-sm font-bold active:scale-[.98] disabled:opacity-70 ${answer === index ? (selectedCorrect ? "border-[#78b98a] bg-[#315c40]" : "border-[#d88772] bg-[#713f35]") : "border-white/15 bg-white/8"}`}>{choice}</button>)}</div>{answer !== null && <div className={`mt-4 rounded-xl border p-3 text-sm ${selectedCorrect ? "border-[#78b98a]/40 bg-[#315c40]/55" : "border-[#d88772]/40 bg-[#713f35]/55"}`}><p className="flex items-center gap-2 font-black">{selectedCorrect ? <CheckCircle size={18} weight="fill" /> : <X size={18} weight="bold" />}{selectedCorrect ? "Bon réflexe" : "Mbaye intervient"}</p><p className="mt-1 text-white/70">{task.note}</p><button onClick={() => props.onAnswer(selectedCorrect)} className="mt-3 w-full rounded-xl bg-[#91c8c6] px-4 py-3 font-black text-[#132c2b] active:scale-[.98]">{props.shift.step === 2 ? "Débarquer la prise" : "Étape suivante"}</button></div>}</>}
  </div>;
}
