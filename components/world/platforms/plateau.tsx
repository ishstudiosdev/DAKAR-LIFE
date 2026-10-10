"use client";

import { getPlatform } from "@/lib/world-data";
import { Island } from "../platform-base";
import { NpcWanderer } from "../npc-wanderer";

const platform = getPlatform("plateau");

const buildings: { position: [number, number, number]; height: number }[] = [
  { position: [-4, 0, -2], height: 5 },
  { position: [-1, 0, 2], height: 7.5 },
  { position: [2, 0, -1], height: 4.2 },
  { position: [4.5, 0, 3], height: 6 },
  { position: [0, 0, 5], height: 3.4 },
];

export function PlateauPlatform({ onClick }: { onClick: () => void }) {
  return (
    <group
      position={platform.position}
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
    >
      <Island radius={platform.radius} color={platform.color} />
      {buildings.map((b, i) => (
        <Building key={i} position={b.position} height={b.height} tallest={i === 1} />
      ))}
      <NpcWanderer platform={platform} seed={10} />
      <NpcWanderer platform={platform} seed={11} />
      <NpcWanderer platform={platform} seed={12} />
    </group>
  );
}

function Building({
  position,
  height,
  tallest,
}: {
  position: [number, number, number];
  height: number;
  tallest: boolean;
}) {
  return (
    <group position={position}>
      <mesh castShadow position={[0, height / 2, 0]}>
        <boxGeometry args={[2.4, height, 2.4]} />
        <meshStandardMaterial color="#8fa0b8" roughness={0.5} />
      </mesh>
      {tallest && (
        <mesh position={[0, height + 0.5, 0]}>
          <boxGeometry args={[0.08, 1, 0.6]} />
          <meshStandardMaterial color="#e8c468" />
        </mesh>
      )}
    </group>
  );
}
