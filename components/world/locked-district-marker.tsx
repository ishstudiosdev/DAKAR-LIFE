"use client";

import { useRef } from "react";
import { useFrame } from "@react-three/fiber";
import * as THREE from "three";
import type { LockedDistrict } from "@/lib/world-data";

export function LockedDistrictMarker({
  district,
  onClick,
}: {
  district: LockedDistrict;
  onClick: (name: string) => void;
}) {
  const marker = useRef<THREE.Mesh>(null);

  useFrame(({ clock }) => {
    if (marker.current) {
      marker.current.position.y =
        1.1 + Math.sin(clock.elapsedTime * 0.6 + district.position[0]) * 0.08;
    }
  });

  return (
    <group
      position={district.position}
      onClick={(e) => {
        e.stopPropagation();
        onClick(district.name);
      }}
    >
      <mesh receiveShadow>
        <cylinderGeometry args={[2.4, 2.8, 0.6, 10]} />
        <meshStandardMaterial color={district.color} roughness={1} transparent opacity={0.45} />
      </mesh>
      <mesh ref={marker}>
        <octahedronGeometry args={[0.4, 0]} />
        <meshStandardMaterial color="#2a241e" transparent opacity={0.7} />
      </mesh>
    </group>
  );
}
