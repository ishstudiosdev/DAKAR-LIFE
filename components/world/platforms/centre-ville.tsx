"use client";

import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import { Instances, Instance } from "@react-three/drei";
import * as THREE from "three";
import { getPlatform } from "@/lib/world-data";
import { Island } from "../platform-base";
import { NpcWanderer } from "../npc-wanderer";

const platform = getPlatform("centre-ville");

const treePositions: [number, number, number][] = [
  [-6, 0, -5], [6, 0, -5], [-6, 0, 5], [6, 0, 5], [-3.5, 0, 7], [3.5, 0, -7],
];
const benchPositions: [number, number, number][] = [
  [-3, 0, -2], [3, 0, -2], [-3, 0, 2], [3, 0, 2],
];
const lightPositions: [number, number, number][] = [
  [-5, 0, 0], [5, 0, 0], [0, 0, -5], [0, 0, 5],
];

export function CentreVillePlatform({ onClick }: { onClick: () => void }) {
  return (
    <group
      position={platform.position}
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
    >
      <Island radius={platform.radius} color={platform.color} />
      <Fountain />
      <Instances limit={6}>
        <coneGeometry args={[0.6, 2.1, 10]} />
        <meshStandardMaterial color="#2c7a49" roughness={0.85} />
        {treePositions.map((p, i) => (
          <Instance key={i} position={p} />
        ))}
      </Instances>
      <Instances limit={4}>
        <boxGeometry args={[1.2, 0.5, 0.5]} />
        <meshStandardMaterial color="#8a5b37" roughness={0.8} />
        {benchPositions.map((p, i) => (
          <Instance key={i} position={[p[0], 0.25, p[2]]} />
        ))}
      </Instances>
      <Instances limit={4}>
        <cylinderGeometry args={[0.07, 0.09, 1.6, 8]} />
        <meshStandardMaterial color="#e8c468" emissive="#ffdca0" emissiveIntensity={0.8} />
        {lightPositions.map((p, i) => (
          <Instance key={i} position={[p[0], 0.8, p[2]]} />
        ))}
      </Instances>
      <NpcWanderer platform={platform} seed={0} />
      <NpcWanderer platform={platform} seed={1} />
      <NpcWanderer platform={platform} seed={2} />
      <NpcWanderer platform={platform} seed={3} />
    </group>
  );
}

function Fountain() {
  const water = useRef<THREE.Mesh>(null);
  useFrame(({ clock }) => {
    if (water.current) {
      water.current.position.y = 0.42 + Math.sin(clock.elapsedTime * 2) * 0.02;
    }
  });
  return (
    <group>
      <mesh castShadow position={[0, 0.2, 0]}>
        <cylinderGeometry args={[1.6, 1.8, 0.4, 20]} />
        <meshStandardMaterial color="#e8c468" roughness={0.6} />
      </mesh>
      <mesh ref={water} position={[0, 0.42, 0]}>
        <cylinderGeometry args={[1.3, 1.3, 0.05, 20]} />
        <meshStandardMaterial color="#6fc7d8" emissive="#3fa0b8" emissiveIntensity={0.4} />
      </mesh>
      <mesh position={[0, 1, 0]}>
        <cylinderGeometry args={[0.1, 0.15, 1.2, 8]} />
        <meshStandardMaterial color="#d4a94a" />
      </mesh>
    </group>
  );
}
