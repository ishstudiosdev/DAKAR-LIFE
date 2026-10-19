"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { MapTrifold, Briefcase, Storefront, Trophy, UserCircle, Plus } from "./icons";
import { money, useGame } from "./game-provider";
import { isWorld3DReturn, worldReturnHref } from "@/lib/world-return";

const nav = [["/game", "Carte", MapTrifold], ["/jobs", "Travail", Briefcase], ["/shop", "Boutique", Storefront], ["/leaderboard", "Classement", Trophy]] as const;

export function Shell({ children, title, action }: { children: React.ReactNode; title?: string; action?: React.ReactNode }) {
  const path = usePathname();
  const { player } = useGame();
  const [from3D, setFrom3D] = useState(false);
  useEffect(() => setFrom3D(isWorld3DReturn(window.location.search)), [path]);
  return <div className="min-h-[100dvh] pb-24 md:pb-8">
    <header className="sticky top-0 z-40 border-b border-[#4a3020] bg-[#1a0f0a]/92 backdrop-blur-xl">
      <div className="mx-auto flex h-16 max-w-7xl items-center gap-5 px-4">
        <Link href={worldReturnHref("/game", from3D)} className="focus-ring font-[family-name:var(--font-heading)] text-xl font-black tracking-[-.06em] text-[#f5e6d3]">DAKAR<span className="text-[#e8a045]">LIFE</span></Link>
        <nav className="ml-5 hidden items-center gap-1 md:flex">{nav.map(([href, label, Icon]) => <Link key={href} href={worldReturnHref(href, from3D)} className={`focus-ring flex items-center gap-2 rounded-xl px-3 py-2 text-sm font-semibold transition-colors ${path === href ? "bg-[#e8a045]/16 text-[#e8a045]" : "text-[#c9a882] hover:bg-white/5 hover:text-[#f5e6d3]"}`}><Icon size={17} />{label}</Link>)}</nav>
        <div className="ml-auto flex items-center gap-2"><Link href={worldReturnHref("/topup", from3D)} className="focus-ring flex items-center gap-2 rounded-xl border border-[#4a3020] bg-[#2a1810] px-3 py-2 text-xs font-bold text-[#e8a045] transition-colors hover:border-[#e8a045]/40"><span className="num">{money(player.balance)}</span><Plus size={14} /></Link><Link href={worldReturnHref("/profile", from3D)} aria-label="Profil" className="focus-ring rounded-full bg-[#2d6a4f] p-2 text-[#f5e6d3]"><UserCircle size={20} weight="fill" /></Link></div>
      </div>
    </header>
    <main className="mx-auto max-w-7xl px-4 py-6">{(title || action) && <div className="mb-6 flex items-center justify-between"><div><p className="mb-1 text-xs font-bold uppercase tracking-[.18em] text-[#52b788]">Dakar, Sénégal</p><h1 className="font-[family-name:var(--font-heading)] text-2xl font-black tracking-tight text-[#f5e6d3] md:text-3xl">{title}</h1></div>{action}</div>}{children}</main>
    <nav className="fixed inset-x-0 bottom-0 z-40 grid grid-cols-4 border-t border-[#4a3020] bg-[#1a0f0a]/95 px-2 pb-[env(safe-area-inset-bottom)] backdrop-blur-xl md:hidden">{nav.map(([href, label, Icon]) => <Link key={href} href={worldReturnHref(href, from3D)} className={`focus-ring flex min-h-16 flex-col items-center justify-center gap-1 text-[10px] font-semibold ${path === href ? "text-[#e8a045]" : "text-[#c9a882]"}`}><Icon size={22} weight={path === href ? "fill" : "regular"} />{label}</Link>)}</nav>
  </div>;
}
