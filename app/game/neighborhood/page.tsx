"use client";

import dynamic from "next/dynamic";
import { useGame } from "@/components/game-provider";
import { CharacterCreationV2 } from "@/components/character-creation-v2";

const NeighborhoodWorld = dynamic(() => import("@/components/neighborhood-world"), { ssr: false });

export default function NeighborhoodPage() {
  const { hydrated, player } = useGame();
  if (!hydrated) return <main className="grid h-[100dvh] place-items-center bg-[#20362f] text-white">Loading your character…</main>;
  if (!player.joined) return <CharacterCreationV2 />;
  return <NeighborhoodWorld />;
}
