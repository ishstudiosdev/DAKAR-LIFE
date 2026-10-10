"use client";

import { getPlatform } from "@/lib/world-data";
import { Island } from "../platform-base";
import { NpcWanderer } from "../npc-wanderer";

const platform = getPlatform("grand-theatre");

// Stage lights stay visibly lit at all times via a high emissiveIntensity —
// no actual PointLight is added here (per the perf budget: one directional
// light for the whole scene), so this is purely a material trick.
const lightColors = ["#ff5fb0", "#ffd34d", "#5fe0ff", "#9a6bff"];

export function GrandTheatrePlatform({ onClick }: { onClick: () => void }) {
  return (
    <group
      position={platform.position}
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
    >
      <Island radius={platform.radius} color={platform.color} />
      <mesh castShadow position={[0, 3, -1]}>
        <boxGeometry args={[6, 6, 5]} />
        <meshStandardMaterial color="#5b3178" roughness={0.6} />
      </mesh>
      <mesh position={[0, 5.5, 1.55]}>
        <planeGeometry args={[5, 2.2]} />
        <meshStandardMaterial color="#e8c468" emissive="#ffe08a" emissiveIntensity={1.4} />
      </mesh>
      {lightColors.map((color, i) => (
        <mesh key={color} position={[-3 + i * 2, 0.3, 4.5]}>
          <sphereGeometry args={[0.3, 10, 8]} />
          <meshStandardMaterial color={color} emissive={color} emissiveIntensity={1.6} toneMapped={false} />
        </mesh>
      ))}
      <mesh position={[0, 0.2, 3]}>
        <boxGeometry args={[8, 0.3, 4]} />
        <meshStandardMaterial color="#3a2050" roughness={0.7} />
      </mesh>
      <NpcWanderer platform={platform} seed={50} />
      <NpcWanderer platform={platform} seed={51} />
      <NpcWanderer platform={platform} seed={52} />
    </group>
  );
}
