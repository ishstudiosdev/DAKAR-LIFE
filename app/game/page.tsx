"use client";
import { useGame } from "@/components/game-provider";
import { CharacterCreationV2 } from "@/components/character-creation-v2";
import dynamic from "next/dynamic";
const World3D = dynamic(() => import("@/components/world-3d"), { ssr: false });
export default function Game() {
  const { player, hydrated } = useGame();
  if (!hydrated)
    return (
      <main className="grid min-h-[100dvh] place-items-center bg-[#1a0f0a]">
        <div className="text-center">
          <p className="text-2xl font-black">
            DAKAR<span className="text-[#e8a045]">LIFE</span>
          </p>
          <div className="mx-auto mt-4 h-1 w-28 overflow-hidden rounded-full bg-white/10">
            <div className="h-full w-1/2 animate-pulse bg-[#e8a045]" />
          </div>
        </div>
      </main>
    );
  if (!player.joined) return <CharacterCreationV2 />;
  return (
    <main className="relative h-[100dvh] overflow-hidden bg-[#c9d0c9] text-white">
      <World3D />
      <header className="pointer-events-none absolute left-4 top-4 sm:left-6 sm:top-6">
        <div className="rounded-xl border border-white/15 bg-[#16201c]/85 px-4 py-3 shadow-xl backdrop-blur-md">
          <p className="text-[10px] font-semibold uppercase tracking-[.2em] text-[#e7bd8d]">Dakar Life</p>
          <h1 className="mt-1 text-lg font-semibold">Explore Dakar in 3D</h1>
          <p className="text-xs text-white/65">{player.username || "Player"} · {player.balance.toLocaleString("fr-FR")} FCFA · {player.xp} XP</p>
        </div>
      </header>
    </main>
  );
}
