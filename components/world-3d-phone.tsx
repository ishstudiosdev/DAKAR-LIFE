"use client";

import Link from "next/link";
import { useGame, levelFor } from "@/components/game-provider";
import { getJobSalary } from "@/lib/job-salary";
import { rentFor } from "@/lib/rent";
import { worldReturnHref } from "@/lib/world-return";
import { statusProgress } from "@/lib/city-activities";

const apps = [
  { href: "/jobs", icon: "▣", name: "Carrières", color: "#65947d" },
  { href: "/shop", icon: "◇", name: "Boutique", color: "#bc825f" },
  { href: "/home", icon: "⌂", name: "Logements", color: "#ad8860" },
  { href: "/chat", icon: "◉", name: "Messages", color: "#6698ad" },
  { href: "/election", icon: "✦", name: "Élections", color: "#b5986c" },
  { href: "/profile", icon: "◎", name: "Profil", color: "#967ba4" },
  { href: "/leaderboard?view=collection", icon: "◇", name: "Prestige", color: "#78663e" },
  { href: "/leaderboard", icon: "▥", name: "Classement", color: "#8d9068" },
] as const;

export function World3DPhone({ onClose }: { onClose: () => void }) {
  const { player } = useGame();
  const reputation = statusProgress(player.reputation);
  const today = new Intl.DateTimeFormat("fr-FR", { weekday: "long", day: "numeric", month: "long" }).format(new Date());
  return <div className="absolute inset-0 z-30 flex items-center justify-center bg-[#0d1715]/65 p-3 backdrop-blur-sm">
    <section role="dialog" aria-modal="true" aria-label="Mango phone" className="flex h-[min(90dvh,710px)] w-[min(92vw,360px)] flex-col overflow-hidden rounded-[2.25rem] border-[7px] border-[#202923] bg-[#efe9d8] text-[#20352d] shadow-2xl">
      <div className="flex items-center justify-between bg-[#253a31] px-6 py-3 text-[11px] font-semibold tracking-[.14em] text-[#f2ddae]"><span>MANGO · DAKAR</span><span>●●● 100%</span></div>
      <div className="flex-1 overflow-y-auto p-5">
        <p className="text-xs capitalize text-[#6d7466]">{today}</p>
        <h2 className="mt-1 text-3xl font-semibold tracking-tight">Jàmm rekk, {player.username || "ami"}.</h2>
        <div className="mt-5 grid grid-cols-2 gap-3 rounded-2xl bg-[#d9e1d0] p-4 text-xs">
          <div><span className="block text-[#627163]">Portefeuille</span><strong className="text-base">{player.balance.toLocaleString("fr-FR")} VCFA</strong></div>
          <div><span className="block text-[#627163]">Niveau</span><strong className="text-base">{levelFor(player.xp)}</strong></div>
          <div><span className="block text-[#627163]">Métier</span><strong>{player.job}</strong></div>
          <div><span className="block text-[#627163]">Salaire de base</span><strong>{getJobSalary(player.job).toLocaleString("fr-FR")} VCFA</strong></div>
        </div>
        <div className="mt-3 rounded-2xl bg-[#ead9bd] p-4 text-xs"><span className="block font-semibold text-[#735939]">Dépense quotidienne</span>Loyer de {player.home} · {rentFor(player.home).toLocaleString("fr-FR")} VCFA</div>
        <div className="mt-3 rounded-2xl bg-[#d9e1d0] p-4 text-xs"><span className="block font-semibold text-[#365a4d]">Statut à Dakar</span><strong className="mt-1 block text-sm">★ {reputation.score} · {reputation.title}</strong><div role="progressbar" aria-label="Progression du statut" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(reputation.progress * 100)} className="mt-2 h-1.5 overflow-hidden rounded-full bg-[#a9bba8]"><span className="block h-full bg-[#437c67]" style={{ width: `${reputation.progress * 100}%` }} /></div><p className="mt-2 text-[#627163]">{reputation.next ? `Prochain titre à ${reputation.next} de statut. Les missions des quartiers font progresser ce rang.` : "Tu es une icône de Dakar !"}</p></div>
        <h3 className="mt-6 text-[10px] font-bold uppercase tracking-[.22em] text-[#6b776a]">Applications</h3>
        <div className="mt-3 grid grid-cols-3 gap-4">
          {apps.map((app) => <Link key={app.href} href={worldReturnHref(app.href, true)} className="text-center text-[11px] font-semibold"><span className="mx-auto mb-1 grid h-14 w-14 place-items-center rounded-2xl text-2xl text-white shadow-sm" style={{ backgroundColor: app.color }}>{app.icon}</span>{app.name}</Link>)}
        </div>
        <p className="mt-6 text-[11px] leading-relaxed text-[#758074]">Ces applications utilisent ton compte et ta progression Dakar Life. Reviens en arrière pour reprendre la visite en 3D.</p>
      </div>
      <button className="m-4 rounded-xl bg-[#253a31] px-4 py-3 text-sm font-semibold text-white" onClick={onClose}>Close phone · back to Dakar</button>
    </section>
  </div>;
}
