"use client";
import { AnimatePresence, motion } from "motion/react";
import { money } from "../game-provider";
import {
  FIRST_DAY_STEPS,
  GREETINGS_NEEDED,
  questComplete,
  type FirstDay,
} from "@/lib/first-day";

/** The first-day checklist, top left. Can be minimised, never closed. */
export function QuestTracker({
  day,
  hint,
  action,
  onToggle,
}: {
  day: FirstDay;
  /** Extra guidance for the current step, e.g. "Achète d'abord un meuble…". */
  hint?: string;
  /** A shortcut button for the current step (e.g. open the travel menu). */
  action?: { label: string; onClick: () => void };
  onToggle: () => void;
}) {
  const total = FIRST_DAY_STEPS.length;
  const current = FIRST_DAY_STEPS[day.step];
  const done = day.step;
  if (day.minimized)
    return (
      <button
        onClick={onToggle}
        aria-label="Afficher la première journée"
        className="flex max-w-[calc(100vw-1.5rem)] items-center gap-2 rounded-2xl border border-[#f3ce7d]/50 bg-[#2f3b31]/95 px-3 py-2 text-left text-xs font-bold text-[#fff5df] shadow-lg"
      >
        <span className="grid h-6 w-6 place-items-center rounded-full bg-[#e4bd6b] text-[#342b1e]">
          {done}/{total}
        </span>
        <span className="truncate">{current.title}</span>
        <span aria-hidden className="text-[#f3ce7d]">▾</span>
      </button>
    );
  return (
    <section
      aria-label="Ta première journée à Dakar"
      className="w-[min(300px,calc(100vw-1.5rem))] rounded-2xl border border-[#f3ce7d]/50 bg-[#2f3b31]/95 p-3 text-[#fff5df] shadow-xl backdrop-blur"
    >
      <div className="flex items-start gap-2">
        <div className="min-w-0 flex-1">
          <p className="text-[10px] font-bold tracking-widest text-[#f3ce7d]">
            TA PREMIÈRE JOURNÉE · {done}/{total}
          </p>
          <p className="mt-1 text-sm font-bold">📍 {current.objective}</p>
          {current.id === "rencontre" && (
            <p className="mt-1 text-xs text-white/70">
              {day.greeted.length}/{GREETINGS_NEEDED} bonjours
            </p>
          )}
          {hint && <p className="mt-1 text-xs text-[#ffe3a3]">{hint}</p>}
        </div>
        <button
          onClick={onToggle}
          aria-label="Réduire"
          className="grid h-7 w-7 shrink-0 place-items-center rounded-full bg-white/10 text-sm"
        >
          ▴
        </button>
      </div>
      {action && (
        <button
          onClick={action.onClick}
          className="mt-2 w-full rounded-xl bg-[#e4bd6b] px-3 py-2 text-xs font-bold text-[#342b1e]"
        >
          {action.label}
        </button>
      )}
      <div className="mt-2 h-1.5 overflow-hidden rounded-full bg-white/10">
        <div
          className="h-full rounded-full bg-[#7fc48e] transition-all duration-700"
          style={{ width: `${(done / total) * 100}%` }}
        />
      </div>
      <ol className="mt-2 grid grid-cols-2 gap-x-2 gap-y-1 text-[11px]">
        {FIRST_DAY_STEPS.map((s, i) => (
          <li
            key={s.id}
            className={
              i < done
                ? "text-[#9fdcab]"
                : i === done
                  ? "font-bold text-[#f3ce7d]"
                  : "text-white/45"
            }
          >
            {i < done ? "✓" : i === done ? "▸" : "○"} {s.title}
          </li>
        ))}
      </ol>
    </section>
  );
}

/** First words of the day, shown once before step 1. */
export function QuestIntro({ name, onStart }: { name: string; onStart: () => void }) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="absolute inset-0 z-[80] grid place-items-center bg-black/55 p-4 backdrop-blur-sm"
    >
      <motion.div
        initial={{ scale: 0.85, y: 20 }}
        animate={{ scale: 1, y: 0 }}
        role="dialog"
        aria-label="Ta première journée à Dakar"
        className="max-w-sm rounded-3xl border border-[#f3ce7d]/40 bg-[#2f3b31] p-6 text-center text-[#fff5df] shadow-2xl"
      >
        <p className="text-4xl">☀️</p>
        <h2 className="mt-3 text-2xl font-black">Bonjour {name || "toi"} !</h2>
        <p className="mt-3 text-sm leading-relaxed text-white/80">
          C&apos;est ta première journée à Dakar. On va te montrer comment ça
          marche.
        </p>
        <p className="mt-3 rounded-xl bg-white/5 p-3 text-sm">
          📍 {FIRST_DAY_STEPS[0].objective}
        </p>
        <button
          onClick={onStart}
          className="mt-5 w-full rounded-2xl bg-[#e4bd6b] p-3.5 font-black text-[#342b1e]"
        >
          C&apos;est parti !
        </button>
      </motion.div>
    </motion.div>
  );
}

/** The end-of-day celebration with the day's totals. */
export function QuestSummary({
  day,
  xpGained,
  onContinue,
}: {
  day: FirstDay;
  xpGained: number;
  onContinue: () => void;
}) {
  return (
    <AnimatePresence>
      {questComplete(day) && !day.finished && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          className="absolute inset-0 z-[85] grid place-items-center bg-black/65 p-4 backdrop-blur-sm"
        >
          <motion.div
            initial={{ scale: 0.7, y: 30 }}
            animate={{ scale: 1, y: 0 }}
            transition={{ type: "spring", damping: 16 }}
            role="dialog"
            aria-label="Fin de ta première journée"
            className="w-full max-w-sm rounded-3xl border border-[#f3ce7d]/50 bg-[#2f3b31] p-6 text-center text-[#fff5df] shadow-2xl"
          >
            <p className="text-5xl">🎉</p>
            <h2 className="mt-3 text-2xl font-black leading-tight">
              Tu as survécu ta première journée à Dakar !
            </h2>
            <div className="mt-5 grid grid-cols-2 gap-3">
              <div className="rounded-2xl bg-white/5 p-3">
                <p className="text-xl font-black text-[#ffd34d]">{money(day.earned)}</p>
                <p className="text-xs text-white/60">gagnés aujourd&apos;hui</p>
              </div>
              <div className="rounded-2xl bg-white/5 p-3">
                <p className="text-xl font-black text-[#9fdcab]">+{xpGained} XP</p>
                <p className="text-xs text-white/60">d&apos;expérience</p>
              </div>
            </div>
            <p className="mt-5 text-xs font-bold tracking-widest text-[#f3ce7d]">
              SUCCÈS DÉBLOQUÉS
            </p>
            <ul className="mt-2 space-y-1.5 text-sm">
              {day.achievements.map((a) => (
                <li key={a} className="rounded-xl bg-white/5 px-3 py-2">
                  🏅 {a}
                </li>
              ))}
            </ul>
            <button
              onClick={onContinue}
              className="mt-6 w-full rounded-2xl bg-[#e4bd6b] p-3.5 font-black text-[#342b1e]"
            >
              Continuer ma vie à Dakar
            </button>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
