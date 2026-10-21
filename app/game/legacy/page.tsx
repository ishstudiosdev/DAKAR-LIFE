"use client";
import dynamic from 'next/dynamic';
import {useGame} from '@/components/game-provider';
import {CharacterCreationV2} from '@/components/character-creation-v2';
const World3D=dynamic(()=>import('@/components/world-3d'),{ssr:false});
export default function LegacyCity(){
  const {player,hydrated}=useGame();
  if(!hydrated)return <main className="grid min-h-[100dvh] place-items-center bg-[#26372e] text-white">Opening Dakar…</main>;
  if(!player.joined)return <CharacterCreationV2/>;
  return <main className="relative h-[100dvh] overflow-hidden"><World3D/></main>;
}
