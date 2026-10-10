"use client";

export function Island({ radius, color }: { radius: number; color: string }) {
  return (
    <group>
      <mesh receiveShadow rotation={[-Math.PI / 2, 0, 0]}>
        <circleGeometry args={[radius, 24]} />
        <meshStandardMaterial color={color} roughness={1} />
      </mesh>
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -0.3, 0]}>
        <ringGeometry args={[radius, radius + 0.6, 24]} />
        <meshStandardMaterial color="#1e4a35" roughness={1} />
      </mesh>
    </group>
  );
}
