"use client";

import { getPlatform } from "@/lib/world-data";
import { Island } from "../platform-base";
import { NpcWanderer } from "../npc-wanderer";

const platform = getPlatform("sandaga");

const stallPositions: [number, number, number][] = [
  [-5, 0, -5], [-2.5, 0, -5.5], [0, 0, -5], [2.5, 0, -5.5], [5, 0, -5],
  [-5, 0, 2], [-2, 0, 2.5], [1, 0, 2], [4, 0, 2.5],
];
const awningColors = ["#e6ad27", "#d14e3b", "#24785b", "#e8c064"];

export function SandagaPlatform({ onClick }: { onClick: () => void }) {
  return (
    <group
      position={platform.position}
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
    >
      <Island radius={platform.radius} color={platform.color} />
      {stallPositions.map((p, i) => (
        <Stall key={i} position={p} color={awningColors[i % awningColors.length]} />
      ))}
      <NpcWanderer platform={platform} seed={20} />
      <NpcWanderer platform={platform} seed={21} />
      <NpcWanderer platform={platform} seed={22} />
      <NpcWanderer platform={platform} seed={23} />
      <NpcWanderer platform={platform} seed={24} />
    </group>
  );
}

function Stall({ position, color }: { position: [number, number, number]; color: string }) {
  return (
    <group position={position}>
      <mesh castShadow position={[0, 0.5, 0]}>
        <boxGeometry args={[1.4, 1, 1]} />
        <meshStandardMaterial color="#77502f" roughness={0.9} />
      </mesh>
      <mesh castShadow position={[0, 1.05, 0]}>
        <boxGeometry args={[1.7, 0.12, 1.3]} />
        <meshStandardMaterial color={color} roughness={0.75} />
      </mesh>
    </group>
  );
}
