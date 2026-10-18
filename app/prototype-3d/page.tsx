"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { useGame } from "@/components/game-provider";

const SandagaPrototype = dynamic(() => import("@/components/sandaga-3d"), { ssr: false });

export default function Prototype3DPage() {
  const { player, hydrated } = useGame();
  return (
    <main className="relative h-[100dvh] overflow-hidden bg-[#d8c7a7] text-[#fff9ef]">
      <SandagaPrototype />
      <div className="pointer-events-none absolute inset-x-0 top-0 flex items-start justify-between gap-4 p-4 sm:p-7">
        <div className="rounded-2xl border border-white/15 bg-[#171b19]/85 px-5 py-4 shadow-2xl backdrop-blur-md">
          <p className="text-[10px] font-semibold uppercase tracking-[.32em] text-[#e6ad68]">Visual direction study · 01</p>
          <h1 className="mt-1 text-xl font-semibold tracking-tight sm:text-2xl">Sandaga, in 3D</h1>
          <p className="mt-1 max-w-sm text-xs text-white/65">One street to test scale, atmosphere and movement. The existing game is unchanged.</p>
        </div>
        <Link href="/game?heure=14" className="pointer-events-auto rounded-xl border border-white/20 bg-[#171b19]/85 px-4 py-3 text-xs font-semibold shadow-xl backdrop-blur-md hover:bg-[#252c27]">← Back to 2D game</Link>
      </div>
      <Link href="/world-3d" className="absolute right-4 top-24 rounded-xl border border-white/20 bg-[#171b19]/85 px-4 py-3 text-xs font-semibold shadow-xl backdrop-blur-md hover:bg-[#252c27] sm:right-7 sm:top-28">Explore the full 3D map →</Link>
      {hydrated && <div className="pointer-events-none absolute right-4 top-40 rounded-xl border border-white/15 bg-[#171b19]/85 px-4 py-3 text-right text-xs shadow-xl backdrop-blur-md sm:right-7 sm:top-44">
        <div className="font-semibold text-[#f5c28b]">{player.username || "Dakar Life"}</div>
        <div className="mt-1 text-white/75">{player.balance.toLocaleString("fr-FR")} FCFA · {player.xp} XP</div>
        <div className="mt-1 text-[10px] text-white/50">Shared with your saved game</div>
      </div>}
      <div className="pointer-events-none absolute bottom-36 left-4 rounded-xl border border-white/15 bg-[#171b19]/85 px-4 py-3 text-[11px] shadow-xl backdrop-blur-md sm:left-7">
        <div className="font-semibold text-[#f5c28b]">Sandaga test route</div>
        <div className="mt-1 text-white/70">Market · Atelier Ndeye · Home</div>
      </div>
      <div className="pointer-events-none absolute bottom-4 left-1/2 w-[min(94vw,560px)] -translate-x-1/2 rounded-2xl border border-white/15 bg-[#171b19]/85 px-5 py-3 text-center text-xs text-white/80 shadow-2xl backdrop-blur-md">
        <span className="font-semibold text-[#f5c28b]">WASD / arrows</span> walk <span className="mx-2 text-white/30">·</span> <span className="font-semibold text-[#f5c28b]">drag</span> orbit <span className="mx-2 text-white/30">·</span> <span className="font-semibold text-[#f5c28b]">scroll</span> zoom
      </div>
    </main>
  );
}
