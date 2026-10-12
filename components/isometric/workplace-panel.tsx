"use client";

import { useState } from "react";
import { Briefcase, Check, Clock, LockKey, UserCircle, X } from "@phosphor-icons/react";
import { careerLevel, requirementFor, roleFor, salaryFor, shiftReady, type Career } from "@/lib/careers";
import { money } from "../game-provider";

type Props = {
  career: Career;
  playerLevel: number;
  activeCareerId?: string;
  careerXp: number;
  performance: number;
  skills: Record<string, number>;
  nextShiftAt?: string | null;
  onHire: () => void;
  onStart: () => void;
  onFinish: (correct: number) => void;
  onUniform: (wearing: boolean) => void;
};

export function WorkplacePanel(props: Props) {
  const { career: item } = props;
  const employed = props.activeCareerId === item.id;
  const requirement = requirementFor(item, props.playerLevel, props.skills);
  const ready = shiftReady(props.nextShiftAt);
  const [task, setTask] = useState<number | null>(null);
  const [correct, setCorrect] = useState(0);
  const [feedback, setFeedback] = useState<{ ok: boolean; note: string } | null>(null);

  const choose = (choice: number) => {
    if (task === null || feedback) return;
    const current = item.tasks[task];
    const ok = choice === current.answer;
    setCorrect((score) => score + (ok ? 1 : 0));
    setFeedback({ ok, note: current.note });
  };

  const advance = () => {
    if (task === null) return;
    if (task + 1 >= item.tasks.length) {
      // `choose` commits the score before feedback renders this button, so the
      // latest `correct` already contains the final answer.
      props.onFinish(correct);
      props.onUniform(false);
      setTask(null);
      setFeedback(null);
      setCorrect(0);
    } else {
      setTask(task + 1);
      setFeedback(null);
    }
  };

  if (task !== null) {
    const current = item.tasks[task];
    return (
      <div aria-live="polite">
        <div className="flex items-center justify-between text-xs font-bold uppercase tracking-[.16em] text-[#e8c66d]">
          <span>Shift en cours</span><span>{task + 1} / {item.tasks.length}</span>
        </div>
        <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/10">
          <div className="h-full rounded-full bg-[#d9a647] transition-transform duration-500 origin-left" style={{ transform: `scaleX(${(task + 1) / item.tasks.length})` }} />
        </div>
        <h3 className="mt-5 text-xl font-black leading-tight">{current.prompt}</h3>
        <div className="mt-4 grid gap-2">
          {current.choices.map((choice, index) => (
            <button key={choice} onClick={() => choose(index)} disabled={!!feedback}
              className="focus-ring rounded-xl border border-white/15 bg-white/8 px-4 py-3 text-left text-sm font-bold transition active:scale-[.98] disabled:opacity-55">
              {choice}
            </button>
          ))}
        </div>
        {feedback && (
          <div className={`mt-4 rounded-xl border p-3 text-sm ${feedback.ok ? "border-[#78b98a]/40 bg-[#315c40]/55" : "border-[#d88772]/40 bg-[#713f35]/55"}`}>
            <p className="flex items-center gap-2 font-black">{feedback.ok ? <Check size={18} weight="bold" /> : <X size={18} weight="bold" />}{feedback.ok ? "Bien joué" : "À revoir"}</p>
            <p className="mt-1 text-white/70">{feedback.note}</p>
            <button onClick={advance} className="mt-3 w-full rounded-xl bg-[#e8c66d] px-4 py-3 font-black text-[#302617] active:scale-[.98]">
              {task + 1 === item.tasks.length ? "Terminer le shift" : "Tâche suivante"}
            </button>
          </div>
        )}
      </div>
    );
  }

  return (
    <div>
      <p className="text-xs font-bold uppercase tracking-[.16em] text-[#e8c66d]">Lieu de travail</p>
      <h2 className="mt-2 pr-8 text-2xl font-black">{item.workplace}</h2>
      <div className="mt-4 flex items-center gap-3 border-y border-white/10 py-4">
        <div className="grid h-11 w-11 shrink-0 place-items-center rounded-full bg-[#d9a647] text-[#302617]"><UserCircle size={26} weight="fill" /></div>
        <div><b className="block">{item.manager}</b><span className="text-xs text-white/55">{item.managerTitle}</span></div>
      </div>
      {!employed ? (
        <div className="mt-4">
          <p className="text-sm leading-relaxed text-white/75">« Dalal ak jàmm. Je recrute quelqu’un de fiable pour commencer comme {item.entryRole.toLowerCase()}. »</p>
          <div className="mt-4 flex items-center justify-between rounded-xl bg-black/15 p-3 text-sm">
            <span className="flex items-center gap-2">{requirement.ok ? <Check size={18} /> : <LockKey size={18} />}{requirement.reason}</span>
            <b className="text-[#e8c66d]">{money(item.baseSalary)}</b>
          </div>
          <button disabled={!requirement.ok} onClick={props.onHire} className="mt-3 w-full rounded-xl bg-[#d9a647] px-4 py-3 font-black text-[#302617] transition active:scale-[.98] disabled:cursor-not-allowed disabled:opacity-35">
            Passer l’entretien avec {item.manager}
          </button>
        </div>
      ) : (
        <div className="mt-4">
          <div className="grid grid-cols-2 gap-3 text-sm">
            <div className="rounded-xl bg-black/15 p-3"><span className="text-xs text-white/50">Poste</span><b className="mt-1 block">{roleFor(item, props.careerXp)}</b></div>
            <div className="rounded-xl bg-black/15 p-3"><span className="text-xs text-white/50">Paie estimée</span><b className="mt-1 block text-[#e8c66d]">{money(salaryFor(item, props.careerXp, props.performance))}</b></div>
          </div>
          <div className="mt-3 flex items-center justify-between text-xs text-white/65"><span>Niveau métier {careerLevel(props.careerXp)}</span><span>Performance {props.performance}%</span></div>
          <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/10"><div className="h-full bg-[#78b98a] transition-transform origin-left" style={{ transform: `scaleX(${props.performance / 100})` }} /></div>
          <div className="mt-4 flex items-center gap-2 text-sm"><Clock size={18} /><span>Horaire : {item.shiftLabel}</span></div>
          {!ready && props.nextShiftAt && <p className="mt-2 text-xs text-white/55">Prochain shift : {new Intl.DateTimeFormat("fr-FR", { weekday: "long", hour: "2-digit", minute: "2-digit" }).format(new Date(props.nextShiftAt))}</p>}
          <button disabled={!ready} onClick={() => { props.onUniform(true); props.onStart(); setTask(0); }} className="mt-4 flex w-full items-center justify-center gap-2 rounded-xl bg-[#d9a647] px-4 py-3 font-black text-[#302617] transition active:scale-[.98] disabled:opacity-35">
            <Briefcase size={19} weight="fill" />{ready ? `Enfiler ${item.uniform.label} et travailler` : "Shift déjà effectué"}
          </button>
        </div>
      )}
    </div>
  );
}
