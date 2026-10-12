"use client";

import { useEffect, useState } from "react";
import { Briefcase, CalendarDots, ChartLineUp, Coins, House, X } from "@phosphor-icons/react";
import { career, careerForJob, roleFor, salaryFor } from "@/lib/careers";
import { dailyExpenses, expenseTotal } from "@/lib/daily-expenses";
import { rentFor } from "@/lib/rent";
import { money, type Player } from "../game-provider";

type Props = { player: Player; onClose: () => void; onFindWork: () => void };

export function GamePhone({ player, onClose, onFindWork }: Props) {
  const [tab, setTab] = useState<"home" | "calendar" | "budget">("home");
  const current = career(player.careerId) ?? careerForJob(player.job);
  const living = dailyExpenses(!!player.activeVehicle);
  const dailyTotal = expenseTotal(living) + rentFor(player.home);
  useEffect(() => {
    const close = (event: KeyboardEvent) => event.key === "Escape" && onClose();
    window.addEventListener("keydown", close);
    return () => window.removeEventListener("keydown", close);
  }, [onClose]);

  return (
    <div className="absolute inset-0 z-[70] grid place-items-center bg-[#17130f]/60 p-3 backdrop-blur-sm" role="dialog" aria-modal="true" aria-label="Téléphone DakarLife">
      <div className="relative flex h-[min(720px,92dvh)] w-[min(390px,94vw)] flex-col overflow-hidden rounded-[2.4rem] border-[6px] border-[#292722] bg-[#efe1c6] text-[#302617] shadow-2xl">
        <div className="flex items-center justify-between bg-[#39483d] px-5 py-3 text-xs font-bold text-[#fff5df]"><span>DakarLife</span><span>{new Intl.DateTimeFormat("fr-FR", { hour: "2-digit", minute: "2-digit" }).format(new Date())}</span></div>
        <button onClick={onClose} aria-label="Fermer le téléphone" className="absolute right-3 top-11 grid h-10 w-10 place-items-center rounded-full bg-[#302617]/10 transition active:scale-[.96]"><X size={20} weight="bold" /></button>
        <div className="min-h-0 flex-1 overflow-y-auto p-5 pt-7">
          {tab === "home" && <>
            <p className="text-xs font-black uppercase tracking-[.17em] text-[#8d6235]">Sama téléphone</p>
            <h2 className="mt-2 text-3xl font-black tracking-[-.04em]">Bonjour, {player.username}</h2>
            <div className="mt-6 rounded-2xl bg-[#39483d] p-5 text-[#fff5df]"><p className="text-xs text-white/60">Solde disponible</p><p className="mt-1 text-2xl font-black text-[#f0c963]">{money(player.balance)}</p></div>
            {current ? <div className="mt-4 border-y border-[#bba989] py-4"><div className="flex items-start justify-between gap-3"><div><p className="text-xs text-[#806f55]">Prochain shift</p><b className="mt-1 block">{current.workplace}</b><span className="text-sm">{current.shiftLabel}</span></div><CalendarDots size={28} className="text-[#9b6c34]" /></div></div> : <button onClick={onFindWork} className="mt-4 w-full rounded-2xl bg-[#c9893e] p-4 text-left font-black text-[#21180e] active:scale-[.98]">Trouver mon premier emploi</button>}
            <p className="mt-6 text-xs font-black uppercase tracking-[.14em] text-[#8d6235]">Raccourcis</p>
            <div className="mt-3 grid grid-cols-2 gap-2"><button onClick={() => setTab("calendar")} className="rounded-2xl bg-white/55 p-4 text-left active:scale-[.98]"><CalendarDots size={25} /><b className="mt-7 block">Calendrier</b></button><button onClick={() => setTab("budget")} className="rounded-2xl bg-white/55 p-4 text-left active:scale-[.98]"><ChartLineUp size={25} /><b className="mt-7 block">Budget</b></button></div>
          </>}
          {tab === "calendar" && <>
            <p className="text-xs font-black uppercase tracking-[.17em] text-[#8d6235]">Calendrier</p><h2 className="mt-2 text-3xl font-black">Mes shifts</h2>
            {current ? <div className="mt-6"><div className="flex gap-4 border-l-4 border-[#c9893e] bg-white/55 p-4"><div className="grid h-11 w-11 place-items-center rounded-xl bg-[#39483d] text-white"><Briefcase size={22} /></div><div><b>{roleFor(current, player.careerXp ?? 0)}</b><p className="text-sm text-[#756650]">{current.workplace}</p><p className="mt-2 text-sm font-bold">{player.nextShiftAt ? new Intl.DateTimeFormat("fr-FR", { weekday: "long", day: "numeric", month: "short", hour: "2-digit", minute: "2-digit" }).format(new Date(player.nextShiftAt)) : "Disponible maintenant"}</p></div></div><p className="mt-5 text-sm text-[#756650]">Présente-toi directement à {current.manager}. Ta tenue de travail sera équipée au début du shift.</p></div> : <div className="mt-10 text-center"><CalendarDots size={44} className="mx-auto text-[#9b8b72]" /><b className="mt-4 block">Aucun shift planifié</b><button onClick={onFindWork} className="mt-4 rounded-xl bg-[#c9893e] px-5 py-3 font-black">Voir les carrières</button></div>}
          </>}
          {tab === "budget" && <>
            <p className="text-xs font-black uppercase tracking-[.17em] text-[#8d6235]">Budget quotidien</p><h2 className="mt-2 text-3xl font-black">Chaque franc compte</h2>
            <div className="mt-6 divide-y divide-[#c8b99e] border-y border-[#c8b99e]">
              <div className="flex items-center justify-between py-4"><span className="flex items-center gap-2"><House size={19} />Loyer · {player.home}</span><b>{money(rentFor(player.home))}</b></div>
              {living.map((line) => <div key={line.id} className="flex items-center justify-between py-3 text-sm"><span>{line.label}</span><b>{money(line.amount)}</b></div>)}
            </div>
            <div className="mt-4 flex items-center justify-between rounded-2xl bg-[#39483d] p-4 text-white"><span>Dépenses / jour</span><b className="text-[#f0c963]">{money(dailyTotal)}</b></div>
            {current && <div className="mt-3 flex items-center justify-between rounded-2xl bg-[#d7c59f] p-4"><span>Revenu / shift</span><b>{money(salaryFor(current, player.careerXp ?? 0, player.careerPerformance ?? 50))}</b></div>}
            <p className="mt-4 text-sm text-[#756650]">{current && salaryFor(current, player.careerXp ?? 0, player.careerPerformance ?? 50) >= dailyTotal ? "Ton prochain shift couvre tes charges. Le reste peut financer tes projets." : "Tes dépenses dépassent ton revenu prévu. Progresse dans ton métier ou choisis un logement moins cher."}</p>
          </>}
        </div>
        <nav className="grid grid-cols-3 border-t border-[#c7b697] bg-[#e4d3b4] p-2" aria-label="Navigation du téléphone">
          {([["home", Coins, "Accueil"], ["calendar", CalendarDots, "Calendrier"], ["budget", ChartLineUp, "Budget"]] as const).map(([id, Icon, label]) => <button key={id} onClick={() => setTab(id)} className={`flex flex-col items-center gap-1 rounded-xl py-2 text-[10px] font-bold ${tab === id ? "bg-[#39483d] text-white" : "text-[#665b49]"}`}><Icon size={20} weight={tab === id ? "fill" : "regular"} />{label}</button>)}
        </nav>
      </div>
    </div>
  );
}
