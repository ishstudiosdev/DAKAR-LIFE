"use client";

import { useRef, useState } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import { SimpleCharacter, type SimpleAppearance } from "./simple-character";
import type { Platform } from "@/lib/world-data";

const palette: SimpleAppearance[] = [
  { skinTone: "#70402b", outfitColor: "#d99f28", hairStyle: "braids", hairColor: "#150d09" },
  { skinTone: "#965b3b", outfitColor: "#1d7657", hairStyle: "short", hairColor: "#140c08" },
  { skinTone: "#4d291d", outfitColor: "#cc5d43", hairStyle: "afro", hairColor: "#100a08" },
  { skinTone: "#815035", outfitColor: "#3274a0", hairStyle: "bald" },
  { skinTone: "#9b5e3c", outfitColor: "#8d3d2f", hairStyle: "dreads", hairColor: "#1a0f08" },
];

function randomPointIn(platform: Platform): THREE.Vector3 {
  const angle = Math.random() * Math.PI * 2;
  const dist = Math.random() * Math.max(0.5, platform.radius - 1.5);
  return new THREE.Vector3(
    platform.position[0] + Math.cos(angle) * dist,
    0,
    platform.position[2] + Math.sin(angle) * dist,
  );
}

export function NpcWanderer({ platform, seed }: { platform: Platform; seed: number }) {
  const ref = useRef<THREE.Group>(null);
  const target = useRef(randomPointIn(platform));
  const start = useRef(target.current.clone());
  const [walking, setWalking] = useState(false);
  const idleUntil = useRef(0);

  useFrame(({ clock }, dt) => {
    if (!ref.current) return;
    const pos = ref.current.position;
    if (clock.elapsedTime < idleUntil.current) {
      if (walking) setWalking(false);
      return;
    }
    const dist = pos.distanceTo(target.current);
    if (dist < 0.15) {
      idleUntil.current = clock.elapsedTime + 2 + Math.random() * 3;
      target.current = randomPointIn(platform);
      if (walking) setWalking(false);
      return;
    }
    if (!walking) setWalking(true);
    pos.lerp(target.current, 1 - Math.exp(-dt * 1.4));
    const dx = target.current.x - pos.x;
    const dz = target.current.z - pos.z;
    if (Math.abs(dx) + Math.abs(dz) > 0.001) {
      ref.current.rotation.y = Math.atan2(dx, dz);
    }
  });

  return (
    <group ref={ref} position={start.current} scale={0.82}>
      <SimpleCharacter
        appearance={palette[seed % palette.length]}
        animation={walking ? "walk" : "idle"}
        phase={seed}
      />
    </group>
  );
}
