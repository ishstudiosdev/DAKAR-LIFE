"use client";

import { getPlatform } from "@/lib/world-data";
import { Island } from "../platform-base";
import { NpcWanderer } from "../npc-wanderer";

const platform = getPlatform("yoff");

const housePositions: [number, number, number][] = [
  [-4, 0, -3], [-1.5, 0, -4], [1.5, 0, -3.5], [4, 0, -2.5], [0, 0, -1],
];
const boatPositions: [number, number, number][] = [
  [-3, 0, 3], [3, 0, 3.5],
];

export function YoffPlatform({ onClick }: { onClick: () => void }) {
  return (
    <group
      position={platform.position}
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
    >
      <Island radius={platform.radius} color={platform.color} />
      {housePositions.map((p, i) => (
        <House key={i} position={p} />
      ))}
      {boatPositions.map((p, i) => (
        <Boat key={i} position={p} />
      ))}
      <NpcWanderer platform={platform} seed={40} />
      <NpcWanderer platform={platform} seed={41} />
      <NpcWanderer platform={platform} seed={42} />
    </group>
  );
}

function House({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      <mesh castShadow position={[0, 0.6, 0]}>
        <boxGeometry args={[1.3, 1.2, 1.3]} />
        <meshStandardMaterial color="#8a5b37" roughness={0.9} />
      </mesh>
      <mesh castShadow position={[0, 1.4, 0]} rotation={[0, Math.PI / 4, 0]}>
        <coneGeometry args={[1.1, 0.7, 4]} />
        <meshStandardMaterial color="#2f6a8f" roughness={0.8} />
      </mesh>
    </group>
  );
}

function Boat({ position }: { position: [number, number, number] }) {
  return (
    <group position={position}>
      <mesh castShadow position={[0, 0.25, 0]}>
        <boxGeometry args={[0.6, 0.4, 2]} />
        <meshStandardMaterial color="#c9833f" roughness={0.85} />
      </mesh>
      <mesh position={[0, 0.9, 0]}>
        <cylinderGeometry args={[0.03, 0.03, 1.2, 6]} />
        <meshStandardMaterial color="#4a3a28" />
      </mesh>
    </group>
  );
}
