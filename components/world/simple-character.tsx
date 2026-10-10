"use client";

import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";

export type SimpleAppearance = {
  skinTone: string;
  outfitColor: string;
  hairStyle?: string;
  hairColor?: string;
};

type HairSpec = { shape: "box" | "sphere" | "cone"; args: [number, number, number]; y: number };

const hairGeometry: Record<string, HairSpec> = {
  afro: { shape: "sphere", args: [0.32, 12, 10], y: 1.62 },
  braids: { shape: "cone", args: [0.26, 0.5, 8], y: 1.58 },
  short: { shape: "box", args: [0.42, 0.18, 0.42], y: 1.52 },
  dreads: { shape: "cone", args: [0.28, 0.6, 10], y: 1.62 },
  bald: { shape: "sphere", args: [0.02, 4, 4], y: 1.4 },
};

export function SimpleCharacter({
  appearance,
  animation = "idle",
  phase = 0,
}: {
  appearance: SimpleAppearance;
  animation?: "idle" | "walk" | "talk";
  phase?: number;
}) {
  const body = useRef<THREE.Group>(null);
  const torso = useRef<THREE.Mesh>(null);

  useFrame(({ clock }) => {
    const t = clock.elapsedTime + phase;
    if (body.current) {
      if (animation === "walk") {
        body.current.position.y = Math.abs(Math.sin(t * 8)) * 0.1;
        body.current.rotation.z = Math.sin(t * 8) * 0.06;
      } else {
        body.current.position.y = 0;
        body.current.rotation.z = 0;
      }
    }
    if (torso.current) {
      const breathe = animation === "idle" ? 1 + Math.sin(t * 1.6) * 0.02 : 1;
      torso.current.scale.set(1, breathe, 1);
    }
  });

  const hair = hairGeometry[appearance.hairStyle ?? "short"] ?? hairGeometry.short;

  return (
    <group ref={body}>
      <mesh ref={torso} castShadow position={[0, 0.75, 0]}>
        <cylinderGeometry args={[0.32, 0.36, 0.9, 10]} />
        <meshStandardMaterial color={appearance.outfitColor} roughness={0.75} />
      </mesh>
      <mesh castShadow position={[0, 1.4, 0]}>
        <sphereGeometry args={[0.34, 14, 12]} />
        <meshStandardMaterial color={appearance.skinTone} roughness={0.7} />
      </mesh>
      {hair.shape === "box" && (
        <mesh position={[0, hair.y, 0]}>
          <boxGeometry args={hair.args} />
          <meshStandardMaterial color={appearance.hairColor ?? "#140c08"} />
        </mesh>
      )}
      {hair.shape === "sphere" && (
        <mesh position={[0, hair.y, 0]}>
          <sphereGeometry args={hair.args} />
          <meshStandardMaterial color={appearance.hairColor ?? "#140c08"} />
        </mesh>
      )}
      {hair.shape === "cone" && (
        <mesh position={[0, hair.y, 0]}>
          <coneGeometry args={hair.args} />
          <meshStandardMaterial color={appearance.hairColor ?? "#140c08"} />
        </mesh>
      )}
    </group>
  );
}
