"use client";

import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { useGame } from "@/components/game-provider";
import { activitiesAt, finishCityActivity, quoteCityActivity, type CityActivityQuote } from "@/lib/city-activities";
import { district } from "@/lib/isometric-world";

const sandaga = district("sandaga");
const sliceDestinations = [
  { id: "sandaga-market", label: sandaga.places.find((place) => place.id === "sandaga-market")!.name, x: -8.3, z: 3.25 },
  { id: "fashion", label: sandaga.places.find((place) => place.id === "fashion")!.name, x: 5.1, z: 3.25 },
  { id: "home", label: "Chez toi", x: 0, z: 10.05 },
] as const;

const palette = {
  sand: 0xc5ae87, road: 0x555957, curb: 0xd4c4a6, wall: 0xd0b48b,
  terracotta: 0xa65035, ivory: 0xe1cfaa, teal: 0x315f5b, dark: 0x283430,
  shadow: 0x252d2b, leaf: 0x496b40, leafLight: 0x729052,
};

function box(parent: THREE.Object3D, size: [number, number, number], pos: [number, number, number], color: number, material?: THREE.Material) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(...size), material ?? new THREE.MeshStandardMaterial({ color, roughness: 0.88 }));
  mesh.position.set(...pos);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function cylinder(parent: THREE.Object3D, top: number, bottom: number, height: number, pos: [number, number, number], color: number, sides = 10) {
  const mesh = new THREE.Mesh(new THREE.CylinderGeometry(top, bottom, height, sides), new THREE.MeshStandardMaterial({ color, roughness: 0.95 }));
  mesh.position.set(...pos);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  parent.add(mesh);
  return mesh;
}

function textPlane(parent: THREE.Object3D, label: string, width: number, height: number, pos: [number, number, number], bg = "#254943", fg = "#f8e6bd") {
  const canvas = document.createElement("canvas");
  canvas.width = 512; canvas.height = 128;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = bg; ctx.fillRect(0, 0, 512, 128);
  ctx.fillStyle = fg; ctx.font = "bold 54px Arial"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.fillText(label, 256, 66, 480);
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(width, height), new THREE.MeshBasicMaterial({ map: texture, side: THREE.DoubleSide }));
  mesh.position.set(...pos); parent.add(mesh);
}

function createShop(scene: THREE.Scene, x: number, z: number, variant: number) {
  const group = new THREE.Group(); group.position.set(x, 0, z); scene.add(group);
  const storeys = variant === 0 ? 3 : 2;
  const facade = variant === 0 ? palette.terracotta : variant === 1 ? 0xd2b58c : 0xc9b99d;
  box(group, [6.1, storeys * 2.25, 4.3], [0, storeys * 1.125, -0.3], facade);
  box(group, [6.5, 0.28, 4.7], [0, storeys * 2.25 + 0.12, -0.3], palette.ivory);
  box(group, [6.2, 0.14, 4.4], [0, storeys * 2.25 + 0.32, -0.3], 0xb19872);
  for (let level = 1; level < storeys; level++) {
    for (const wx of [-2.05, 0, 2.05]) {
      box(group, [1.16, 1.42, 0.08], [wx, level * 2.25 + 0.62, 1.89], 0xe9d4a7);
      box(group, [0.91, 1.15, 0.1], [wx, level * 2.25 + 0.62, 1.95], 0x325b63,
        new THREE.MeshStandardMaterial({ color: 0x325b63, metalness: 0.15, roughness: 0.28 }));
      box(group, [0.07, 1.2, 0.13], [wx, level * 2.25 + 0.62, 2.02], 0xe8d3ad);
      box(group, [1.28, 0.18, 0.36], [wx, level * 2.25 - 0.15, 2.02], 0xe6d0a6);
    }
    box(group, [6.2, 0.16, 0.35], [0, level * 2.25 + 0.06, 2], palette.ivory);
  }
  box(group, [5.25, 1.5, 0.1], [0, 0.91, 1.88], 0x354b47);
  for (const wx of [-1.65, 0, 1.65]) box(group, [0.1, 1.5, 0.16], [wx, 0.91, 1.99], palette.ivory);
  box(group, [5.55, 0.23, 1.25], [0, 1.91, 2.45], variant === 0 ? 0x8f382b : palette.teal);
  for (const wx of [-2.5, -1.5, -0.5, 0.5, 1.5, 2.5]) box(group, [0.16, 0.04, 1.3], [wx, 1.79, 2.45], 0xf5d6aa);
  box(group, [6.5, 0.16, 0.7], [0, 0.12, 2.47], 0xbca782);
  textPlane(group, variant === 0 ? "MARCHÉ SANDAGA" : variant === 1 ? "CAFÉ TERANGA" : "ATELIER NDEYE", 4.4, 0.66, [0, 2.31, 2.02]);
  for (const sx of [-2.6, 2.6]) {
    cylinder(group, 0.23, 0.2, 0.44, [sx, 0.28, 2.76], 0x9b7750);
    const plant = new THREE.Mesh(new THREE.IcosahedronGeometry(0.39, 1), new THREE.MeshStandardMaterial({ color: palette.leaf, roughness: 1 }));
    plant.position.set(sx, 0.75, 2.76); plant.castShadow = true; group.add(plant);
  }
}

function createTree(scene: THREE.Scene, x: number, z: number, scale = 1) {
  const group = new THREE.Group(); group.position.set(x, 0, z); group.scale.setScalar(scale); scene.add(group);
  cylinder(group, 0.18, 0.27, 2.45, [0, 1.22, 0], 0x76563c, 8);
  for (const [dx, dy, dz, radius] of [[0, 2.75, 0, 1.03], [-0.7, 2.6, 0.1, 0.7], [0.63, 2.67, -0.2, 0.76]] as const) {
    const crown = new THREE.Mesh(new THREE.IcosahedronGeometry(radius, 1), new THREE.MeshStandardMaterial({ color: dy > 2.7 ? palette.leafLight : palette.leaf, roughness: 1 }));
    crown.position.set(dx, dy, dz); crown.castShadow = true; group.add(crown);
  }
}

function createStall(scene: THREE.Scene, x: number, z: number, canopy: number) {
  const group = new THREE.Group(); group.position.set(x, 0, z); scene.add(group);
  for (const sx of [-1.1, 1.1]) for (const sz of [-0.62, 0.62]) cylinder(group, 0.045, 0.045, 1.8, [sx, 0.9, sz], 0x6a4b31, 5);
  box(group, [2.5, 0.16, 1.5], [0, 1.34, 0], 0x9a6338);
  box(group, [2.7, 0.12, 1.7], [0, 2.0, 0], canopy);
  for (let i = 0; i < 13; i++) {
    const fruit = new THREE.Mesh(new THREE.SphereGeometry(0.12, 7, 6), new THREE.MeshStandardMaterial({ color: i % 3 ? 0xe2a637 : 0xb86628, roughness: 1 }));
    fruit.position.set(-0.97 + (i % 5) * 0.48, 1.49, -0.4 + Math.floor(i / 5) * 0.39); group.add(fruit);
  }
  box(group, [0.42, 0.48, 0.42], [1.15, 0.24, 0.95], 0x8b6943);
}

function createCharacter(scene: THREE.Scene) {
  const group = new THREE.Group(); scene.add(group);
  const skin = 0x754832;
  cylinder(group, 0.25, 0.27, 0.8, [0, 1.07, 0], 0x2b7775, 10);
  cylinder(group, 0.21, 0.2, 0.42, [0, 1.65, 0], skin, 12);
  const hair = new THREE.Mesh(new THREE.SphereGeometry(0.235, 12, 9), new THREE.MeshStandardMaterial({ color: 0x201d1b, roughness: 1 }));
  hair.position.set(0, 1.9, -0.025); hair.castShadow = true; group.add(hair);
  for (const sx of [-1, 1]) {
    cylinder(group, 0.075, 0.08, 0.7, [sx * 0.15, 0.4, 0], 0x393b34, 8);
    cylinder(group, 0.07, 0.07, 0.72, [sx * 0.33, 1.04, 0], skin, 8);
  }
  group.position.set(0, 0, 6.2);
  return group;
}

export default function SandagaPrototype() {
  const mount = useRef<HTMLDivElement>(null);
  const [error, setError] = useState("");
  const game = useGame();
  const gameRef = useRef(game); gameRef.current = game;
  const [near, setNear] = useState<(typeof sliceDestinations)[number] | null>(null);
  const nearRef = useRef<(typeof sliceDestinations)[number] | null>(null);
  const [activityLabel, setActivityLabel] = useState("");
  const [remaining, setRemaining] = useState(0);
  const activityRef = useRef<{ quote: CityActivityQuote; timeout: ReturnType<typeof setTimeout> } | null>(null);
  const interactRef = useRef<() => void>(() => {});
  interactRef.current = () => {
    const target = nearRef.current;
    if (!target || activityRef.current) return;
    const current = gameRef.current;
    if (target.id === "home") {
      current.update((player) => ({ energy: Math.min(100, player.energy + 20), homeVisited: true, location: "Sandaga" }));
      current.notify("Un moment de repos chez toi · +20 énergie");
      return;
    }
    const mission = activitiesAt(target.id)[0];
    if (!mission) return;
    const quote = quoteCityActivity(current.player, mission, Date.now());
    if (!quote.allowed) { current.notify(quote.reason ?? "Cette activité n’est pas disponible."); return; }
    setActivityLabel(mission.title);
    setRemaining(Math.ceil(quote.duration / 1000));
    const timeout = setTimeout(() => {
      gameRef.current.update((player) => finishCityActivity(player, quote, Date.now()));
      gameRef.current.notify(`${mission.title} · +${quote.money} FCFA · +${quote.xp} XP`);
      activityRef.current = null; setActivityLabel(""); setRemaining(0);
    }, quote.duration);
    activityRef.current = { quote, timeout };
  };

  useEffect(() => {
    if (!activityLabel) return;
    const timer = setInterval(() => setRemaining((n) => Math.max(0, n - 1)), 1000);
    return () => clearInterval(timer);
  }, [activityLabel]);

  useEffect(() => () => { if (activityRef.current) clearTimeout(activityRef.current.timeout); }, []);

  useEffect(() => {
    const root = mount.current;
    if (!root) return;
    let renderer: THREE.WebGLRenderer;
    try { renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" }); }
    catch { setError("3D needs WebGL enabled in your browser."); return; }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.75));
    renderer.setSize(root.clientWidth, root.clientHeight);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.8;
    root.appendChild(renderer.domElement);

    const scene = new THREE.Scene(); scene.background = new THREE.Color(0xc9d5ce); scene.fog = new THREE.Fog(0xc9d5ce, 24, 58);
    const camera = new THREE.PerspectiveCamera(49, 1, 0.1, 100);
    const ambient = new THREE.HemisphereLight(0xfff4dc, 0x777e70, 2.5); scene.add(ambient);
    const sun = new THREE.DirectionalLight(0xffdfae, 3.4); sun.position.set(-8, 16, 9);
    sun.castShadow = true; sun.shadow.mapSize.set(2048, 2048); sun.shadow.camera.left = -22; sun.shadow.camera.right = 22;
    sun.shadow.camera.top = 22; sun.shadow.camera.bottom = -22; sun.shadow.bias = -0.0004; scene.add(sun);

    box(scene, [62, 0.1, 44], [0, -0.12, 0], palette.sand);
    box(scene, [45, 0.08, 7.2], [0, -0.035, 6.6], palette.road);
    for (const z of [2.6, 10.6]) {
      box(scene, [45, 0.18, 0.26], [0, 0.02, z], palette.curb);
      box(scene, [45, 0.15, 1.15], [0, 0.04, z + (z < 5 ? -0.7 : 0.7)], 0xd9c8a9);
    }
    for (let x = -21; x < 22; x += 4) box(scene, [1.5, 0.012, 0.075], [x, 0.025, 6.6], 0xe8d9b7);
    for (let x = -21; x < 22; x += 2.3) {
      box(scene, [0.07, 0.013, 0.8], [x, 0.135, 1.85], 0xbbaa8c);
      box(scene, [0.07, 0.013, 0.8], [x, 0.135, 11.35], 0xbbaa8c);
    }
    createShop(scene, -8.3, -1.45, 0);
    createShop(scene, -1.6, -1.45, 1);
    createShop(scene, 5.1, -1.45, 2);
    createShop(scene, 11.8, -1.45, 1);
    for (const [x, z, scale] of [[-16, 0.2, 1], [-12.5, 12.5, 0.82], [8.8, 12.3, 1], [17.5, 1, 0.95]] as const) createTree(scene, x, z, scale);
    createStall(scene, -5.2, 13.2, 0xa9432b);
    createStall(scene, 0, 13.2, 0xe1bb74);
    createStall(scene, 5.2, 13.2, palette.teal);
    createShop(scene, 0, 17.25, 2);
    textPlane(scene, "CHEZ TOI", 2.7, 0.52, [0, 2.35, 19.25]);
    for (const x of [-18, -11, 3, 14]) {
      cylinder(scene, 0.045, 0.055, 2.5, [x, 1.25, 11.8], palette.dark, 7);
      box(scene, [0.5, 0.13, 0.4], [x, 2.52, 11.8], 0xe0ca98);
    }
    const character = createCharacter(scene);

    const keys = new Set<string>();
    let yaw = 0.58, pitch = 0.68, distance = 18.5, dragging = false, pointerX = 0, pointerY = 0;
    const onKeyDown = (e: KeyboardEvent) => { if (["ArrowUp", "ArrowDown", "ArrowLeft", "ArrowRight", " "].includes(e.key)) e.preventDefault(); keys.add(e.key.toLowerCase()); if (e.key.toLowerCase() === "e" && !e.repeat) interactRef.current(); };
    const onKeyUp = (e: KeyboardEvent) => keys.delete(e.key.toLowerCase());
    const onPointerDown = (e: PointerEvent) => { dragging = true; pointerX = e.clientX; pointerY = e.clientY; renderer.domElement.setPointerCapture(e.pointerId); };
    const onPointerMove = (e: PointerEvent) => { if (!dragging) return; yaw -= (e.clientX - pointerX) * 0.006; pitch = THREE.MathUtils.clamp(pitch + (e.clientY - pointerY) * 0.004, 0.32, 1.25); pointerX = e.clientX; pointerY = e.clientY; };
    const onPointerUp = () => { dragging = false; };
    const onWheel = (e: WheelEvent) => { e.preventDefault(); distance = THREE.MathUtils.clamp(distance + e.deltaY * 0.014, 5, 23); };
    const onResize = () => { camera.aspect = root.clientWidth / Math.max(1, root.clientHeight); camera.updateProjectionMatrix(); renderer.setSize(root.clientWidth, root.clientHeight); };
    window.addEventListener("keydown", onKeyDown); window.addEventListener("keyup", onKeyUp);
    renderer.domElement.addEventListener("pointerdown", onPointerDown); renderer.domElement.addEventListener("pointermove", onPointerMove);
    renderer.domElement.addEventListener("pointerup", onPointerUp); renderer.domElement.addEventListener("pointercancel", onPointerUp);
    renderer.domElement.addEventListener("wheel", onWheel, { passive: false });
    window.addEventListener("resize", onResize); onResize();
    const clock = new THREE.Clock(); let frame = 0;
    const animate = () => {
      frame = requestAnimationFrame(animate);
      const dt = Math.min(clock.getDelta(), 0.05);
      const ix = Number(keys.has("d") || keys.has("arrowright")) - Number(keys.has("a") || keys.has("arrowleft"));
      const iz = Number(keys.has("s") || keys.has("arrowdown")) - Number(keys.has("w") || keys.has("arrowup"));
      if (ix || iz) {
        const forward = new THREE.Vector3(-Math.sin(yaw), 0, -Math.cos(yaw));
        const right = new THREE.Vector3(Math.cos(yaw), 0, -Math.sin(yaw));
        const movement = forward.multiplyScalar(-iz).add(right.multiplyScalar(ix)).normalize();
        character.position.addScaledVector(movement, dt * 3.1);
        character.position.x = THREE.MathUtils.clamp(character.position.x, -19, 19);
        character.position.z = THREE.MathUtils.clamp(character.position.z, 3.1, 10.05);
        character.rotation.y = Math.atan2(movement.x, movement.z);
      }
      const closest = sliceDestinations.find((target) => Math.hypot(character.position.x - target.x, character.position.z - target.z) < 3.1) ?? null;
      if (closest?.id !== nearRef.current?.id) { nearRef.current = closest; setNear(closest); }
      const target = character.position.clone().add(new THREE.Vector3(0, 1.1, 0));
      camera.position.set(target.x + Math.sin(yaw) * Math.cos(pitch) * distance, target.y + Math.sin(pitch) * distance, target.z + Math.cos(yaw) * Math.cos(pitch) * distance);
      camera.lookAt(target);
      renderer.render(scene, camera);
    };
    animate();
    return () => {
      cancelAnimationFrame(frame); window.removeEventListener("keydown", onKeyDown); window.removeEventListener("keyup", onKeyUp);
      window.removeEventListener("resize", onResize); renderer.domElement.removeEventListener("pointerdown", onPointerDown);
      renderer.domElement.removeEventListener("pointermove", onPointerMove); renderer.domElement.removeEventListener("pointerup", onPointerUp);
      renderer.domElement.removeEventListener("pointercancel", onPointerUp); renderer.domElement.removeEventListener("wheel", onWheel);
      scene.traverse((object) => { if (object instanceof THREE.Mesh) { object.geometry.dispose(); const mats = Array.isArray(object.material) ? object.material : [object.material]; for (const mat of mats) { if (mat instanceof THREE.MeshBasicMaterial && mat.map) mat.map.dispose(); mat.dispose(); } } });
      renderer.dispose(); renderer.domElement.remove();
    };
  }, []);

  return <>
    <div ref={mount} className="h-full w-full cursor-grab active:cursor-grabbing" aria-label="Interactive 3D Sandaga street prototype">{error && <div className="grid h-full place-items-center text-[#171b19]">{error}</div>}</div>
    <div className="pointer-events-none absolute bottom-20 left-1/2 w-[min(90vw,420px)] -translate-x-1/2 text-center">
      {activityLabel ? <div className="rounded-xl bg-[#17211c]/90 px-5 py-4 text-sm shadow-xl">{activityLabel} · {remaining}s</div> : near ? <button onClick={() => interactRef.current()} className="pointer-events-auto rounded-xl border border-white/20 bg-[#17211c]/90 px-5 py-4 text-sm font-semibold shadow-xl hover:bg-[#2a3c32]">Press E · {near.id === "home" ? "Rest at home" : `Work at ${near.label}`}</button> : null}
    </div>
  </>;
}
