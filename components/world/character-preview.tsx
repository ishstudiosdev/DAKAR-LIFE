"use client";

import { Canvas, useFrame } from "@react-three/fiber";
import { ContactShadows, Float } from "@react-three/drei";
import { Component, Suspense, type ReactNode, useRef } from "react";
import * as THREE from "three";
import { SimpleCharacter, type SimpleAppearance } from "./simple-character";

class Canvas3DBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    if (this.state.failed) {
      return (
        <div className="grid h-full place-items-center rounded-2xl bg-[#2a1810] text-center text-sm text-[#c9a882]">
          Aperçu 3D indisponible sur cet appareil
        </div>
      );
    }
    return this.props.children;
  }
}

function RotatingPreview({ appearance }: { appearance: SimpleAppearance }) {
  const root = useRef<THREE.Group>(null);
  useFrame(({ clock }, dt) => {
    if (!root.current) return;
    root.current.rotation.y += dt * 0.22;
    root.current.position.y = -1.0 + Math.sin(clock.elapsedTime * 1.4) * 0.025;
  });
  return (
    <group ref={root} position={[0, -1.0, 0]}>
      <SimpleCharacter appearance={appearance} animation="idle" />
    </group>
  );
}

export function CharacterPreview({
  appearance,
  className,
}: {
  appearance: SimpleAppearance;
  className?: string;
}) {
  return (
    <div className={className}>
      <Canvas3DBoundary>
        <Canvas
          shadows
          dpr={[1, 1.5]}
          camera={{ position: [0, 0.8, 3.6], fov: 32 }}
          gl={{ antialias: true, toneMapping: THREE.ACESFilmicToneMapping, toneMappingExposure: 1.12 }}
        >
          <Suspense fallback={null}>
            <color attach="background" args={["#21130e"]} />
            <fog attach="fog" args={["#21130e", 6, 12]} />
            <ambientLight intensity={0.68} color="#ffd6aa" />
            <directionalLight
              position={[-3, 5, 4]}
              intensity={2.1}
              castShadow
              color="#ffd08a"
              shadow-mapSize={[1024, 1024]}
            />
            <pointLight position={[3, 1.5, -2]} intensity={5} distance={7} color="#2b9b86" />
            <Float speed={1.2} rotationIntensity={0.02} floatIntensity={0.05}>
              <RotatingPreview appearance={appearance} />
            </Float>
            <ContactShadows position={[0, -1.0, 0]} opacity={0.62} scale={4.2} blur={2.6} far={4} color="#080403" />
            <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, -1.05, 0]} receiveShadow>
              <circleGeometry args={[2.1, 48]} />
              <meshStandardMaterial color="#3a2116" roughness={0.82} />
            </mesh>
          </Suspense>
        </Canvas>
      </Canvas3DBoundary>
    </div>
  );
}
