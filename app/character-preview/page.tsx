"use client";

import { CharacterCreationV2 } from "@/components/character-creation-v2";
import { useGame } from "@/components/game-provider";

export default function CharacterPreviewPage() {
  const { hydrated } = useGame();
  if (!hydrated) return <main className="grid min-h-dvh place-items-center bg-[#1a0f0a] text-white">Chargement du personnage…</main>;
  return <CharacterCreationV2 previewOnly />;
}
