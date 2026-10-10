"use client";

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { PerspectiveCamera } from "@react-three/drei";
import { Suspense, useRef } from "react";
import * as THREE from "three";
import { PLATFORMS, LOCKED_DISTRICTS, platformByName } from "@/lib/world-data";
import type { OnlinePlayer } from "@/lib/multiplayer";
import { SimpleCharacter, type SimpleAppearance } from "./simple-character";
import { LockedDistrictMarker } from "./locked-district-marker";
import { CentreVillePlatform } from "./platforms/centre-ville";
import { PlateauPlatform } from "./platforms/plateau";
import { SandagaPlatform } from "./platforms/sandaga";
import { AlmadiesPlatform } from "./platforms/almadies";
import { YoffPlatform } from "./platforms/yoff";
import { GrandTheatrePlatform } from "./platforms/grand-theatre";

const CAMERA_OFFSET = new THREE.Vector3(12, 15, 12);

export default function World6({
  appearance,
  playerPosition,
  walking,
  onlinePlayers = [],
  onPlatformClick,
  onLockedClick,
}: {
  appearance: SimpleAppearance;
  playerPosition: [number, number];
  walking: boolean;
  onlinePlayers?: OnlinePlayer[];
  onPlatformClick: (platformName: string) => void;
  onLockedClick: (districtName: string) => void;
}) {
  return (
    <Canvas
      shadows
      dpr={[1, 1.35]}
      gl={{
        antialias: true,
        powerPreference: "high-performance",
        toneMapping: THREE.ACESFilmicToneMapping,
        toneMappingExposure: 1.05,
      }}
      camera={{ near: 0.1, far: 200 }}
    >
      <Suspense fallback={null}>
        <color attach="background" args={["#e6ad68"]} />
        <fog attach="fog" args={["#e8b876", 40, 95]} />
        <ambientLight intensity={0.8} color="#ffd0a0" />
        <hemisphereLight intensity={0.85} color="#ffe2b5" groundColor="#385346" />
        <directionalLight
          castShadow
          position={[20, 28, 14]}
          intensity={3}
          color="#ffd08a"
          shadow-mapSize={[1024, 1024]}
          shadow-bias={-0.0002}
          shadow-camera-left={-40}
          shadow-camera-right={40}
          shadow-camera-top={40}
          shadow-camera-bottom={-40}
        />
        <PerspectiveCamera makeDefault position={[12, 15, 12]} fov={38} />
        <CameraRig playerPosition={playerPosition} />

        <CentreVillePlatform onClick={() => onPlatformClick("Centre Ville Park")} />
        <PlateauPlatform onClick={() => onPlatformClick("Plateau")} />
        <SandagaPlatform onClick={() => onPlatformClick("Sandaga Market")} />
        <AlmadiesPlatform onClick={() => onPlatformClick("Almadies")} />
        <YoffPlatform onClick={() => onPlatformClick("Yoff")} />
        <GrandTheatrePlatform onClick={() => onPlatformClick("Grand Theatre")} />
        <Bridges />

        {LOCKED_DISTRICTS.map((d) => (
          <LockedDistrictMarker key={d.name} district={d} onClick={onLockedClick} />
        ))}

        <HeroPlayer appearance={appearance} position={playerPosition} walking={walking} />
        <ConnectedPlayers players={onlinePlayers} />
      </Suspense>
    </Canvas>
  );
}

function CameraRig({ playerPosition }: { playerPosition: [number, number] }) {
  const { camera } = useThree();
  const look = useRef(new THREE.Vector3());
  useFrame((_, dt) => {
    const [x, z] = playerPosition;
    const desired = new THREE.Vector3(x, 0, z).add(CAMERA_OFFSET);
    camera.position.lerp(desired, 1 - Math.exp(-dt * 2.6));
    look.current.lerp(new THREE.Vector3(x, 1, z), 1 - Math.exp(-dt * 3.2));
    camera.lookAt(look.current);
  });
  return null;
}

function Bridges() {
  const hub = PLATFORMS.find((p) => p.id === "centre-ville")!;
  return (
    <>
      {PLATFORMS.filter((p) => p.id !== "centre-ville").map((p) => {
        const dx = p.position[0] - hub.position[0];
        const dz = p.position[2] - hub.position[2];
        const length = Math.hypot(dx, dz) - hub.radius - p.radius + 1;
        const midX = (hub.position[0] + p.position[0]) / 2;
        const midZ = (hub.position[2] + p.position[2]) / 2;
        const angle = Math.atan2(dx, dz);
        return (
          <mesh key={p.id} position={[midX, 0, midZ]} rotation={[0, angle, 0]} receiveShadow>
            <boxGeometry args={[3, 0.3, length]} />
            <meshStandardMaterial color="#c9a26a" roughness={0.9} />
          </mesh>
        );
      })}
    </>
  );
}

function HeroPlayer({
  appearance,
  position,
  walking,
}: {
  appearance: SimpleAppearance;
  position: [number, number];
  walking: boolean;
}) {
  const ref = useRef<THREE.Group>(null);
  const last = useRef(new THREE.Vector2(position[0], position[1]));
  useFrame((_, dt) => {
    if (!ref.current) return;
    const target = new THREE.Vector3(position[0], 0, position[1]);
    ref.current.position.lerp(target, 1 - Math.exp(-dt * 8));
    const dx = position[0] - last.current.x;
    const dz = position[1] - last.current.y;
    if (Math.abs(dx) + Math.abs(dz) > 0.001) {
      ref.current.rotation.y = Math.atan2(dx, dz);
      last.current.set(position[0], position[1]);
    }
  });
  return (
    <group ref={ref} position={[position[0], 0, position[1]]}>
      <SimpleCharacter appearance={appearance} animation={walking ? "walk" : "idle"} />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.025, 0]}>
        <ringGeometry args={[0.5, 0.6, 32]} />
        <meshBasicMaterial color="#ffdb22" toneMapped={false} />
      </mesh>
    </group>
  );
}

function ConnectedPlayers({ players }: { players: OnlinePlayer[] }) {
  return (
    <>
      {players.slice(0, 12).map((player, i) => (
        <NetworkPlayer key={player.id} player={player} fallback={i} />
      ))}
    </>
  );
}

function NetworkPlayer({ player, fallback }: { player: OnlinePlayer; fallback: number }) {
  const ref = useRef<THREE.Group>(null);
  const hub = platformByName("Centre Ville Park")!;
  const x = Number.isFinite(player.position_x) ? player.position_x : hub.position[0] + (fallback % 2 ? 2.6 : -2.6);
  const z = Number.isFinite(player.position_z) ? player.position_z : hub.position[2] + 10 - fallback * 2.7;
  useFrame((_, dt) => {
    if (ref.current) ref.current.position.lerp(new THREE.Vector3(x, 0, z), 1 - Math.exp(-dt * 5));
  });
  return (
    <group ref={ref} position={[x, 0, z]} scale={0.82}>
      <SimpleCharacter
        appearance={{
          skinTone: player.skin_tone,
          outfitColor: player.outfit_color,
          hairStyle: player.hair_style,
          hairColor: player.hair_color,
        }}
        animation="idle"
        phase={fallback * 0.8}
      />
      <mesh rotation={[-Math.PI / 2, 0, 0]} position={[0, 0.02, 0]}>
        <ringGeometry args={[0.52, 0.6, 24]} />
        <meshBasicMaterial color="#50e18a" toneMapped={false} />
      </mesh>
    </group>
  );
}
