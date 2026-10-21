"use client";
import { useGame } from "@/components/game-provider";
import { CharacterCreationV2 } from "@/components/character-creation-v2";
import dynamic from "next/dynamic";
const DakarCity = dynamic(() => import("@/components/dakar-city"), { ssr: false });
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
      <DakarCity />
    </main>
  );
}
