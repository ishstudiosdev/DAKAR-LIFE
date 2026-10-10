"use client";

import { useFrame } from "@react-three/fiber";
import { useMemo, useRef } from "react";
import * as THREE from "three";

export type CharacterAppearance = {
  skinTone: string;
  hairStyle?: string;
  hairColor?: string;
  eyeShape?: string;
  faceShape?: string;
  bodyBuild?: string;
  accessory?: string;
  height?: string;
  outfit?: string;
  outfitColor: string;
};

type CharacterProps = {
  appearance: CharacterAppearance;
  animation?: "idle" | "walk" | "talk";
  phase?: number;
  quality?: "hero" | "crowd";
};

const heights: Record<string, number> = { short: 0.9, medium: 1, tall: 1.1 };
const builds: Record<string, number> = { slim: 0.88, normal: 1, athletic: 1.1, strong: 1.2 };

export function StylizedCharacter({ appearance, animation = "idle", phase = 0, quality = "hero" }: CharacterProps) {
  const body = useRef<THREE.Group>(null);
  const leftArm = useRef<THREE.Group>(null);
  const rightArm = useRef<THREE.Group>(null);
  const leftLeg = useRef<THREE.Group>(null);
  const rightLeg = useRef<THREE.Group>(null);
  const head = useRef<THREE.Group>(null);
  const scaleY = heights[appearance.height ?? "medium"] ?? 1;
  const scaleX = builds[appearance.bodyBuild ?? "normal"] ?? 1;
  useFrame(({ clock }) => {
    const t = clock.elapsedTime + phase;
    const walking = animation === "walk";
    const stride = walking ? Math.sin(t * 8.5) * 0.72 : 0;
    const arm = walking ? -stride * 0.82 : animation === "talk" ? Math.sin(t * 4) * 0.18 - 0.28 : Math.sin(t * 1.6) * 0.025;
    if (leftLeg.current) leftLeg.current.rotation.x = stride;
    if (rightLeg.current) rightLeg.current.rotation.x = -stride;
    if (leftArm.current) leftArm.current.rotation.x = arm;
    if (rightArm.current) rightArm.current.rotation.x = -arm;
    if (body.current) body.current.position.y = walking ? Math.abs(Math.sin(t * 8.5)) * 0.055 : Math.sin(t * 1.7) * 0.018;
    if (head.current) head.current.rotation.y = animation === "talk" ? Math.sin(t * 1.4) * 0.12 : Math.sin(t * 0.65) * 0.035;
  });
  return (
    <group ref={body} scale={[scaleX, scaleY, scaleX]}>
      <Leg refObject={leftLeg} x={-0.17} outfit={appearance.outfit} phase={phase} />
      <Leg refObject={rightLeg} x={0.17} outfit={appearance.outfit} phase={phase + Math.PI} />
      <Torso appearance={appearance} />
      <Arm refObject={leftArm} x={-0.43} skin={appearance.skinTone} color={appearance.outfitColor} />
      <Arm refObject={rightArm} x={0.43} skin={appearance.skinTone} color={appearance.outfitColor} />
      <group ref={head} position={[0, 2.02, 0]}>
        <Head appearance={appearance} quality={quality} />
      </group>
      {quality === "hero" && <Accessory appearance={appearance} />}
    </group>
  );
}

function Torso({ appearance }: { appearance: CharacterAppearance }) {
  const boubou = appearance.outfit === "boubou";
  const business = appearance.outfit === "business";
  return (
    <group>
      <mesh castShadow position={[0, 1.34, 0]} scale={[1, 1, 0.72]}>
        {boubou ? <coneGeometry args={[0.5, 1.35, 10]} /> : <capsuleGeometry args={[0.36, 0.62, 5, 10]} />}
        <meshStandardMaterial color={appearance.outfitColor} roughness={0.72} />
      </mesh>
      <mesh castShadow position={[0, 1.7, 0]} scale={[1.06, 0.6, 0.8]}>
        <sphereGeometry args={[0.38, 12, 10]} />
        <meshStandardMaterial color={appearance.outfitColor} roughness={0.7} />
      </mesh>
      {business && <mesh position={[0, 1.48, 0.33]} rotation={[0, 0, Math.PI]}><coneGeometry args={[0.07, 0.45, 3]} /><meshStandardMaterial color="#d6a62d" /></mesh>}
      {boubou && <group position={[0, 1.5, 0.38]}>{[-0.12,0,0.12].map(x=><mesh key={x} position={[x,0,0]}><boxGeometry args={[0.025,.55,.025]}/><meshStandardMaterial color="#f2cf6a" metalness={.25}/></mesh>)}</group>}
    </group>
  );
}

function Arm({ refObject, x, skin, color }: { refObject: React.RefObject<THREE.Group | null>; x: number; skin: string; color: string }) {
  const side = Math.sign(x);
  return (
    <group ref={refObject} position={[x, 1.65, 0]} rotation={[0, 0, -side * 0.12]}>
      <mesh castShadow position={[side * 0.035, -0.29, 0]}><capsuleGeometry args={[0.105, 0.43, 4, 8]} /><meshStandardMaterial color={color} roughness={0.74} /></mesh>
      <mesh castShadow position={[side * 0.055, -0.7, 0]}><capsuleGeometry args={[0.085, 0.36, 4, 8]} /><meshStandardMaterial color={skin} roughness={0.82} /></mesh>
      <mesh castShadow position={[side * 0.055, -0.96, 0.015]} scale={[0.78, 1.1, 0.66]}><sphereGeometry args={[0.12, 9, 8]} /><meshStandardMaterial color={skin} roughness={0.82} /></mesh>
    </group>
  );
}

function Leg({ refObject, x, outfit }: { refObject: React.RefObject<THREE.Group | null>; x: number; outfit?: string; phase: number }) {
  const pants = outfit === "business" ? "#29231f" : outfit === "boubou" ? "#e4d2a2" : "#26364e";
  return (
    <group ref={refObject} position={[x, 0.92, 0]}>
      <mesh castShadow position={[0, -0.34, 0]}><capsuleGeometry args={[0.13, 0.48, 4, 8]} /><meshStandardMaterial color={pants} roughness={0.82} /></mesh>
      <mesh castShadow position={[0, -0.82, 0.02]}><capsuleGeometry args={[0.105, 0.42, 4, 8]} /><meshStandardMaterial color={pants} roughness={0.82} /></mesh>
      <mesh castShadow position={[0, -1.08, 0.12]} scale={[1, 0.62, 1.65]}><capsuleGeometry args={[0.14, 0.12, 4, 8]} /><meshStandardMaterial color={outfit === "sport" ? "#f7eee0" : "#38271d"} roughness={0.62} /></mesh>
    </group>
  );
}

function Head({ appearance, quality }: { appearance: CharacterAppearance; quality: "hero" | "crowd" }) {
  const shape: Record<string, [number, number, number]> = { oval: [0.92, 1.08, 0.96], round: [1.03, 1, 1], square: [1.06, 0.96, 0.98], heart: [1, 1.02, 0.95] };
  const eyeX = appearance.eyeShape === "almond" ? 1.35 : 1;
  return (
    <group>
      <mesh castShadow scale={shape[appearance.faceShape ?? "oval"] ?? shape.oval}><sphereGeometry args={[0.34, quality === "hero" ? 18 : 10, quality === "hero" ? 14 : 8]} /><meshStandardMaterial color={appearance.skinTone} roughness={0.78} /></mesh>
      <mesh position={[0, -0.02, 0.335]} scale={[0.72, 1.2, 0.8]}><sphereGeometry args={[0.075, 8, 7]} /><meshStandardMaterial color={appearance.skinTone} roughness={0.8} /></mesh>
      {quality === "hero" && <>
        {[-0.125, 0.125].map(x => <group key={x} position={[x, 0.065, 0.315]} scale={[eyeX, 1, 1]}><mesh><sphereGeometry args={[0.052, 10, 8]} /><meshStandardMaterial color="#fff8e9" /></mesh><mesh position={[0, 0, 0.044]}><sphereGeometry args={[0.026, 8, 7]} /><meshStandardMaterial color="#25150f" /></mesh></group>)}
        <mesh position={[0, -0.145, 0.337]} scale={[1.6, 0.42, 0.4]}><torusGeometry args={[0.055, 0.012, 6, 16, Math.PI]} /><meshStandardMaterial color="#5c271f" /></mesh>
        {[-0.34,0.34].map(x=><mesh key={x} position={[x,0,0]} scale={[.42,.72,.25]}><sphereGeometry args={[.16,8,7]}/><meshStandardMaterial color={appearance.skinTone} roughness={.8}/></mesh>)}
      </>}
      <Hair style={appearance.hairStyle ?? "short"} color={appearance.hairColor ?? "#120b08"} />
    </group>
  );
}

function Hair({ style, color }: { style: string; color: string }) {
  const material = <meshStandardMaterial color={color} roughness={0.92} />;
  if (style === "bald") return null;
  if (style === "afro") return <group position={[0,0.28,-0.01]}>{[[0,0,0],[-.2,0,.02],[.2,0,.02],[-.12,.13,0],[.12,.13,0]].map((p,i)=><mesh key={i} castShadow position={p as [number,number,number]}><icosahedronGeometry args={[.25,1]}/>{material}</mesh>)}</group>;
  if (style === "braids" || style === "dreads") return <group><mesh position={[0,.27,-.02]} scale={[1,.45,1]}><sphereGeometry args={[.35,12,8]}/>{material}</mesh>{Array.from({length:style==="braids"?9:7},(_,i)=>{const a=(i/8)*Math.PI*2;return <group key={i} position={[Math.cos(a)*.27,.08,Math.sin(a)*.27]} rotation={[0,0,Math.cos(a)*.22]}><mesh position={[0,-.27,0]}><capsuleGeometry args={[style==="braids"?.025:.04,.42,3,6]}/>{material}</mesh>{style==="braids"&&<mesh position={[0,-.52,0]}><sphereGeometry args={[.035,6,5]}/><meshStandardMaterial color="#d9a72c" metalness={.5}/></mesh>}</group>})}</group>;
  return <mesh position={[0,.27,-.025]} scale={[1,.48,1]} castShadow><sphereGeometry args={[.35,14,10]}/>{material}</mesh>;
}

function Accessory({ appearance }: { appearance: CharacterAppearance }) {
  const type = appearance.accessory;
  if (type === "glasses") return <group position={[0,2.08,.34]}>{[-.13,.13].map(x=><mesh key={x} position={[x,0,0]}><torusGeometry args={[.095,.014,6,18]}/><meshStandardMaterial color="#211b18" metalness={.7}/></mesh>)}<mesh><boxGeometry args={[.09,.018,.018]}/><meshStandardMaterial color="#211b18"/></mesh></group>;
  if (type === "chain") return <mesh position={[0,1.65,.35]} rotation={[Math.PI/2,0,0]}><torusGeometry args={[.18,.022,6,24,Math.PI]}/><meshStandardMaterial color="#f0bc36" metalness={.85} roughness={.2}/></mesh>;
  if (type === "cap") return <group position={[0,2.33,0]}><mesh><cylinderGeometry args={[.35,.32,.16,16]}/><meshStandardMaterial color={appearance.outfitColor}/></mesh><mesh position={[0,.01,.28]}><boxGeometry args={[.38,.05,.28]}/><meshStandardMaterial color={appearance.outfitColor}/></mesh></group>;
  if (type === "earrings") return <>{[-.35,.35].map(x=><mesh key={x} position={[x,2.02,0]}><torusGeometry args={[.055,.012,6,14]}/><meshStandardMaterial color="#edbc39" metalness={.8}/></mesh>)}</>;
  return null;
}

export function randomAppearance(seed: number): CharacterAppearance {
  const skins = ["#4b291d", "#70402b", "#985d3e", "#bf7d58", "#dfa57d"];
  const colors = ["#e5ad2d", "#17785a", "#d45b44", "#28719b", "#7c4b91"];
  const hair = ["short", "afro", "braids", "dreads"];
  const outfits = ["streetwear", "boubou", "business", "sport"];
  return { skinTone: skins[seed % skins.length], hairStyle: hair[(seed * 3) % hair.length], hairColor: "#160e0b", faceShape: ["oval","round","square"][seed%3], bodyBuild: ["slim","normal","athletic"][seed%3], outfit: outfits[(seed*5)%outfits.length], outfitColor: colors[(seed*7)%colors.length] };
}
