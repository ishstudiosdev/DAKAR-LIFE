"use client";

import { Instances, Instance } from "@react-three/drei";
import { getPlatform } from "@/lib/world-data";
import { Island } from "../platform-base";
import { NpcWanderer } from "../npc-wanderer";

const platform = getPlatform("almadies");

const palmPositions: [number, number, number][] = [
  [-5, 0, -4], [5, 0, -4], [-5, 0, 4], [5, 0, 4],
];
const buildingPositions: [number, number, number][] = [
  [-2, 0, -1], [0, 0, 2], [2.5, 0, -2],
];

export function AlmadiesPlatform({ onClick }: { onClick: () => void }) {
  return (
    <group
      position={platform.position}
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
    >
      <Island radius={platform.radius} color={platform.color} />
      {buildingPositions.map((p, i) => (
        <ModernBuilding key={i} position={p} height={3 + i} />
      ))}
      <Instances limit={4}>
        <cylinderGeometry args={[0.14, 0.22, 4.4, 8]} />
        <meshStandardMaterial color="#73502e" roughness={1} />
        {palmPositions.map((p, i) => (
          <Instance key={i} position={[p[0], 2.2, p[2]]} />
        ))}
      </Instances>
      {palmPositions.map((p, i) => (
        <mesh key={i} position={[p[0], 4.6, p[2]]}>
          <icosahedronGeometry args={[0.7, 1]} />
          <meshStandardMaterial color="#2c7a49" />
        </mesh>
      ))}
      <NpcWanderer platform={platform} seed={30} />
      <NpcWanderer platform={platform} seed={31} />
      <NpcWanderer platform={platform} seed={32} />
    </group>
  );
}

function ModernBuilding({ position, height }: { position: [number, number, number]; height: number }) {
  return (
    <mesh castShadow position={[position[0], height / 2, position[2]]}>
      <boxGeometry args={[2, height, 2]} />
      <meshStandardMaterial color="#eaf4f1" roughness={0.3} metalness={0.1} />
    </mesh>
  );
}
