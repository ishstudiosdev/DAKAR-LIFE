"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useGame } from "@/components/game-provider";

const World3D = dynamic(() => import("@/components/world-3d"), { ssr: false });

export default function World3DPage() {
  const { player, hydrated } = useGame();
  return <main className="relative h-[100dvh] overflow-hidden bg-[#c9d0c9] text-white">
    {hydrated && player.joined ? <World3D /> : <div className="grid h-full place-items-center text-[#1b2923]">{hydrated ? <Link href="/game" className="rounded-xl bg-white px-5 py-3">Create your character first →</Link> : "Loading Dakar…"}</div>}
    <header className="pointer-events-none absolute left-4 right-4 top-4 flex items-start justify-between gap-3 sm:left-6 sm:right-6 sm:top-6">
      <div className="rounded-xl border border-white/15 bg-[#16201c]/85 px-4 py-3 shadow-xl backdrop-blur-md">
        <p className="text-[10px] font-semibold uppercase tracking-[.2em] text-[#e7bd8d]">World migration · playable work in progress</p>
        <h1 className="mt-1 text-lg font-semibold">Dakar Life 3D</h1>
        {hydrated && <p className="text-xs text-white/65">{player.username || "Player"} · {player.balance.toLocaleString("fr-FR")} FCFA · {player.xp} XP</p>}
      </div>
      <Link className="pointer-events-auto rounded-xl border border-white/15 bg-[#16201c]/85 px-4 py-3 text-xs font-semibold shadow-xl hover:bg-[#2b3a32]" href="/game?heure=14">Original 2D game ↗</Link>
    </header>
  </main>;
}
