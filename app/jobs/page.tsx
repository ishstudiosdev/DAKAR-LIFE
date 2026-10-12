"use client";

import Link from "next/link";
import { Briefcase, CheckCircle, Clock, LockKey, MapPin, TrendUp } from "@phosphor-icons/react";
import { Shell } from "@/components/shell";
import { levelFor, money, useGame } from "@/components/game-provider";
import { CAREERS, career, careerForJob, careerLevel, requirementFor, roleFor, salaryFor, skillLabel } from "@/lib/careers";

export default function Jobs() {
  const { player } = useGame();
  const current = career(player.careerId) ?? careerForJob(player.job);
  return <Shell title="Carrières à Dakar">
    <section className="panel mb-5 overflow-hidden p-0">
      <div className="grid gap-5 bg-[#25392d] p-5 md:grid-cols-[1fr_auto] md:items-end">
        <div><p className="text-xs font-black uppercase tracking-[.16em] text-[#d9a647]">Sama liggéey</p><h2 className="mt-2 text-2xl font-black">{current ? roleFor(current, player.careerXp ?? 0) : "En recherche"}</h2><p className="mt-1 text-sm text-[#c9a882]">{current ? `${current.workplace} · ${current.manager}` : "Rencontre un manager dans la ville pour te faire embaucher."}</p></div>
        {current && <div className="text-left md:text-right"><p className="text-xs text-[#c9a882]">Prochain salaire estimé</p><b className="text-xl text-[#e8a045]">{money(salaryFor(current, player.careerXp ?? 0, player.careerPerformance ?? 50))}</b></div>}
      </div>
      {current && <div className="grid grid-cols-3 divide-x divide-white/10 px-5 py-4 text-sm"><div><span className="text-xs text-[#c9a882]">Niveau métier</span><b className="mt-1 block">{careerLevel(player.careerXp ?? 0)}</b></div><div className="pl-4"><span className="text-xs text-[#c9a882]">Performance</span><b className="mt-1 block">{player.careerPerformance ?? 50}%</b></div><div className="pl-4"><span className="text-xs text-[#c9a882]">Horaire</span><b className="mt-1 block">{current.shiftLabel}</b></div></div>}
    </section>
    <div className="grid gap-3 md:grid-cols-2">
      {CAREERS.map((item) => {
        const requirement = requirementFor(item, levelFor(player.xp), player.careerSkills ?? {});
        const active = current?.id === item.id;
        return <article key={item.id} className={`panel overflow-hidden p-0 ${active ? "border-[#d9a647]" : ""}`}>
          <div className="flex items-start justify-between gap-3 p-5 pb-4"><div><p className="text-xs font-black uppercase tracking-[.14em] text-[#52b788]">{skillLabel(item.skill)}</p><h3 className="mt-1 text-xl font-black">{item.name}</h3><p className="mt-1 text-sm text-[#c9a882]">Départ : {item.entryRole}</p></div>{active ? <CheckCircle size={24} weight="fill" className="text-[#d9a647]" /> : requirement.ok ? <Briefcase size={24} className="text-[#8fb79b]" /> : <LockKey size={22} className="text-[#9c8c76]" />}</div>
          <div className="grid grid-cols-2 border-y border-white/10 text-sm"><div className="p-4"><span className="flex items-center gap-1 text-xs text-[#c9a882]"><MapPin size={14} />Lieu</span><b className="mt-1 block">{item.workplace}</b></div><div className="border-l border-white/10 p-4"><span className="flex items-center gap-1 text-xs text-[#c9a882]"><Clock size={14} />Shift</span><b className="mt-1 block">{item.shiftLabel}</b></div></div>
          <div className="p-5 pt-4"><div className="flex items-center justify-between"><span className="text-sm text-[#c9a882]">Salaire de départ</span><b className="text-[#e8a045]">{money(item.baseSalary)}</b></div><div className="mt-3 flex items-center justify-between text-sm"><span className="flex items-center gap-2">{requirement.ok ? <TrendUp size={17} /> : <LockKey size={17} />}{requirement.reason}</span>{active && <span className="rounded-full bg-[#d9a647]/15 px-2 py-1 text-xs font-bold text-[#e8c66d]">Emploi actuel</span>}</div><Link href="/game" className="focus-ring mt-4 block rounded-xl bg-white/8 px-4 py-3 text-center text-sm font-black transition active:scale-[.98]">Aller rencontrer {item.manager}</Link></div>
        </article>;
      })}
    </div>
  </Shell>;
}
