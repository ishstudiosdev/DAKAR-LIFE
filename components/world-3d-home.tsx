"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { useGame } from "@/components/game-provider";
import { HomeEditor } from "@/components/isometric/home-editor";
import { World3DControls, type MovementInput } from "@/components/world-3d-controls";
import { HOME_OBJECTS } from "@/lib/home-objects";
import { DECOR, footprint, placementError, savedLayout, type FurniturePlacement } from "@/lib/home-layout";
import { district, resolveNeighborhood, type Point } from "@/lib/isometric-world";
import { heartbeat } from "@/lib/multiplayer";
import { home3DBlocked, home3DBuiltIns, home3DFurnitureApproach, home3DPath, home3DPlan } from "@/lib/home-3d-plan";
import { homeTheme, mansionTheme } from "@/lib/home-theme";
import { homeFloorVisual } from "@/lib/world-3d-home-floor";
import { addWorld3DFoliage } from "@/lib/world-3d-foliage";
import type { FoliagePlacement } from "@/lib/world-3d-foliage-layout";
import { addWorldAssets, type AssetPlacement } from "@/lib/world-3d-assets";
import { luxuryItem } from "@/lib/luxury";
import { homeRecoveryAmount } from "@/lib/home-recovery";
import { createWorld3DPlayerAvatar, poseWorld3DAvatar, syncWorld3DAvatar } from "@/lib/world-3d-avatar";
import { actionPresentation, type ActionSound } from "@/lib/action-presentation";
import { footstep, startActionSound } from "@/lib/sound";
import { advanceWorld3DRoute, world3DFrameSeconds, world3DWalkStep } from "@/lib/world-3d-motion";
import { eligibleForMealAid, needsWalkMultiplier } from "@/lib/needs-effects";
import type { QuestEvent } from "@/lib/first-day";
import { addDakarHomeDetails } from "@/lib/dakar-interior-details";
import { applyDakarMaterials, createDakarMaterials } from "@/lib/dakar-materials";

type HomeTarget = { id: string; name: string; stand: Point; cost: number; gain: number; effect: "sleep" | "eat" | "wash" | "relax" | "light" };
const FIXED: HomeTarget[] = HOME_OBJECTS.map((item) => ({ id: item.id, name: item.name, stand: item.stand, cost: item.cost, gain: item.gain, effect: item.effect }));
const bx = (parent: THREE.Object3D, w: number, h: number, d: number, x: number, y: number, z: number, color: THREE.ColorRepresentation) => {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshStandardMaterial({ color, roughness: 0.85 }));
  mesh.position.set(x, y, z); mesh.castShadow = true; mesh.receiveShadow = true; parent.add(mesh); return mesh;
};

export function World3DHome({ onLeave, onQuestEvent }: { onLeave: () => void; onQuestEvent: (event: QuestEvent) => void }) {
  const root = useRef<HTMLDivElement>(null);
  const game = useGame(); const gameRef = useRef(game); gameRef.current = game;
  const saved = useMemo(() => savedLayout(game.player.homeLayout, game.player.inventory), [game.player.homeLayout, game.player.inventory]);
  const [draft, setDraft] = useState<FurniturePlacement[] | null>(null);
  const [candidate, setCandidate] = useState<FurniturePlacement | null>(null);
  const layout = draft ?? saved;
  const mansion = game.player.luxury?.mansion ? luxuryItem(game.player.luxury.mansion) : undefined;
  const floors = mansion?.kind === "mansion" ? mansion.floors ?? 1 : 1;
  const [floor, setFloor] = useState(0);
  const rooms = useMemo(() => home3DPlan(game.player.home, mansion ? floors : 0), [game.player.home, mansion, floors]);
  const theme = useMemo(() => mansion ? mansionTheme(floor) : homeTheme(game.player.home), [mansion, floor, game.player.home]);
  const visual = homeFloorVisual(!!mansion, floor);
  const targets = useMemo<HomeTarget[]>(() => [
    ...FIXED,
    ...layout.flatMap((item) => {
      const spec = DECOR.find((d) => d.id === item.id);
      const rect = footprint(item);
      if (!spec) return [];
      const stand = { x: Math.min(8, rect.x + rect.w), y: Math.min(8, rect.y + Math.floor(rect.d / 2)) };
      return [{ id: item.id, name: spec.name, stand, cost: item.id === "iso-table" ? 500 : 0, gain: item.id === "iso-sofa" ? 25 : item.id === "iso-table" ? 30 : 0, effect: item.id === "iso-sofa" ? "relax" as const : item.id === "iso-table" ? "eat" as const : "light" as const }];
    }),
  ], [layout]);
  const posRef = useRef<Point>({ x: 5, y: 8 });
  const touchRef = useRef<MovementInput>({ x: 0, y: 0 });
  useEffect(() => {
    if (game.isDemo || !game.supabaseId) return;
    const id = game.supabaseId;
    const location = district(resolveNeighborhood(game.player.neighborhood, game.player.location)).name;
    const pulse = () => { const point = posRef.current; void heartbeat(id, location, [point.x, point.y], `home:${id}`); };
    pulse(); const timer = setInterval(pulse, 1000);
    return () => clearInterval(timer);
  }, [game.isDemo, game.supabaseId, game.player.neighborhood, game.player.location]);
  const routeRef = useRef<Point[]>([]);
  const pendingRef = useRef<HomeTarget | null>(null);
  const [busy, setBusy] = useState("");
  const [actionSound, setActionSound] = useState<ActionSound | null>(null);
  const actionSoundRef = useRef(actionSound); actionSoundRef.current = actionSound;
  useEffect(() => actionSound ? startActionSound(actionSound) : undefined, [actionSound]);
  const [status, setStatus] = useState("");
  const [error, setError] = useState("");
  const editorOpen = draft !== null;
  const editorRef = useRef(editorOpen); editorRef.current = editorOpen;
  const candidateMesh = useRef<THREE.Mesh | null>(null);
  const lampShade = useRef<THREE.MeshStandardMaterial | null>(null);
  const lampGlow = useRef<THREE.PointLight | null>(null);
  const lampOn = !!game.player.homeLights?.["iso-lamp"];
  useEffect(() => {
    if (lampShade.current) lampShade.current.emissiveIntensity = lampOn ? 1.4 : 0;
    if (lampGlow.current) lampGlow.current.intensity = lampOn ? 2.2 : 0;
  }, [lampOn, layout]);
  const editorPosition = { x: Math.min(9, Math.round(posRef.current.x)), y: Math.min(9, Math.round(posRef.current.y)) };
  const placementIssue = candidate && draft ? placementError(draft, candidate, editorPosition) : null;
  useEffect(() => {
    const mesh = candidateMesh.current;
    if (!mesh) return;
    mesh.visible = !!candidate;
    if (candidate) {
      const rect = footprint(candidate);
      mesh.position.set(rect.x + rect.w / 2 - 5, 0.16, rect.y + rect.d / 2 - 5);
      mesh.scale.set(rect.w, 1, rect.d);
      (mesh.material as THREE.MeshBasicMaterial).color.set(placementIssue ? 0xdd5e52 : 0x55bd82);
    }
  }, [candidate, placementIssue, layout]);
  const actionTimer = useRef<ReturnType<typeof setInterval> | null>(null);
  const startAction = (target: HomeTarget) => {
    if (busy || actionTimer.current) return;
    if (target.effect === "light") {
      if (target.id === "iso-lamp") {
        gameRef.current.update((player) => ({ homeLights: { ...player.homeLights, [target.id]: !player.homeLights?.[target.id] } }));
        setStatus("Lampe allumée ou éteinte.");
      } else setStatus("Une belle touche pour ton chez-toi.");
      return;
    }
    const current = gameRef.current;
    const cost = target.effect === "eat" && eligibleForMealAid(current.player, current.player.balance) ? 0 : target.cost;
    if (cost && current.player.balance < cost) { current.notify("Pas assez de VCFA pour cet encas."); return; }
    if (cost && !current.spend(cost)) return;
    setBusy(target.name);
    setActionSound(actionPresentation(target.effect, undefined, target.id).sound);
    const started = Date.now();
    const luxury = current.player.luxury;
    const total = homeRecoveryAmount(target.gain, luxury);
    let credited = 0;
    const tick = () => {
      const progress = Math.min(1, (Date.now() - started) / 5000);
      const next = homeRecoveryAmount(target.gain, luxury, progress);
      const gain = next - credited;
      if (gain > 0) {
        credited = next;
        gameRef.current.update((player) => target.effect === "sleep" ? { energy: Math.min(100, player.energy + gain) }
          : target.effect === "eat" ? { hunger: Math.min(100, player.hunger + gain) }
          : target.effect === "wash" ? { hygiene: Math.min(100, player.hygiene + gain) }
          : { fun: Math.min(100, player.fun + gain) });
      }
      if (progress < 1) return;
      if (actionTimer.current) clearInterval(actionTimer.current);
      actionTimer.current = null;
      gameRef.current.notify(`${target.name} · +${total} ${target.effect === "sleep" ? "énergie" : target.effect === "eat" ? "faim" : target.effect === "wash" ? "hygiène" : "humeur"}`);
      if (target.effect === "eat") onQuestEvent({ type: "ate", atHome: true });
      setBusy(""); setActionSound(null); setStatus(`${target.name} terminé.`);
    };
    actionTimer.current = setInterval(tick, 200);
  };
  const choose = (target: HomeTarget) => {
    if (busy) return;
    const obstacles = layout.map(footprint);
    const from = { x: Math.round(posRef.current.x), y: Math.round(posRef.current.y) };
    const furniture = layout.find((item) => item.id === target.id);
    const approach = furniture ? home3DFurnitureApproach(from, footprint(furniture), rooms, obstacles) : null;
    const stand = furniture ? approach?.stand : target.stand;
    if (!stand) { setStatus("Passage bloqué vers cet objet."); return; }
    const route = approach?.path ?? home3DPath(from, stand, rooms, obstacles);
    if (!route.length && Math.hypot(posRef.current.x - stand.x, posRef.current.y - stand.y) > 0.6) { setStatus("Passage bloqué vers cet objet."); return; }
    routeRef.current = route; pendingRef.current = target; setStatus(`Vers ${target.name}…`);
    if (!route.length) { pendingRef.current = null; startAction(target); }
  };
  const actionRef = useRef(startAction); actionRef.current = startAction;
  useEffect(() => {
    const mount = root.current; if (!mount) return;
    let renderer: THREE.WebGLRenderer;
    try { renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" }); }
    catch { setError("WebGL unavailable."); return; }
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5)); renderer.setSize(mount.clientWidth, mount.clientHeight);
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap; renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05; mount.appendChild(renderer.domElement);
    const scene = new THREE.Scene(); scene.background = new THREE.Color(0xc8bb9e);
    const materialLibrary = createDakarMaterials();
    scene.add(new THREE.HemisphereLight(0xf0f1e8, 0x756b5b, 1.55));
    const sun = new THREE.DirectionalLight(0xffe8cd, 2.4); sun.position.set(-5, 12, 9); sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048); sun.shadow.camera.left=-16; sun.shadow.camera.right=16; sun.shadow.camera.top=16; sun.shadow.camera.bottom=-16; sun.shadow.camera.far=45; sun.shadow.normalBias=.025; sun.shadow.bias=-.00015; scene.add(sun);
    const camera = new THREE.PerspectiveCamera(48, 1, 0.1, 60);
    for (const [index, room] of rooms.entries()) {
      const cx = room.x + room.w / 2 - 5, cz = room.y + room.d / 2 - 5;
      bx(scene, room.w, 0.18, room.d, cx, -0.11, cz, room.name === "Terrasse" ? 0xb7afa0 : 0xb4a38b).userData.materialRole = room.name === "Terrasse" ? "paving" : "wood";
      if (index > 0) {
        bx(scene, room.w, 0.18, 0.16, cx, 0.09, room.y - 5, theme.skirting);
        bx(scene, 0.16, 0.18, room.d, room.x - 5, 0.09, cz, theme.skirting);
      }
    }
    const plantPlacements: FoliagePlacement[] = [];
    const furnitureAssets: AssetPlacement[] = [];
    for (const item of home3DBuiltIns(rooms)) {
      const x = item.x + item.w / 2 - 5, z = item.y + item.d / 2 - 5;
      if (item.kind === "table" || item.kind === "bed" || item.kind === "sofa") {
        furnitureAssets.push({name:item.kind === "table" ? "Table_RoundLarge" : item.kind === "bed" ? "Bed_King" : "Couch_Medium1",x,z,height:item.kind === "table" ? .78 : 1.05,maxWidth:item.w*.88,maxDepth:item.d*.88});
      } else {
        bx(scene, 0.52, 0.42, 0.52, x, 0.22, z, 0xa36e49);
        plantPlacements.push({ model: "Plant_1", x, y: z, height: 0.72, elevation: 0.43, rotation: x * 1.7 });
      }
    }
    bx(scene, 10, visual.wallHeight, 0.18, 0, visual.wallHeight / 2, -5.05, 0xd8d4c7).userData.materialRole = "plaster";
    bx(scene, 0.18, visual.wallHeight, 10, -5.05, visual.wallHeight / 2, 0, 0xc9cbbd).userData.materialRole = "plaster";
    if (visual.furniture !== "rooftop") {
      bx(scene, 1.4, 1.2, 0.08, -2.4, 1.55, -4.92, 0x648893);
      bx(scene, 1.4, 1.2, 0.08, 1.6, 1.55, -4.92, 0x648893);
    }
    if (visual.furniture !== "bed") furnitureAssets.push({name:"Couch_Medium1",x:-3.5,z:-3.1,height:1.05,maxWidth:2.7,maxDepth:3.3});
    furnitureAssets.push({name:"Kitchen_Fridge",x:3.5,z:-3.5,height:1.8,maxWidth:.9,maxDepth:.8});
    furnitureAssets.push({name:"Bathroom_Shower1",x:-3.55,z:3.5,height:2.15,maxWidth:.96,maxDepth:.96});
    bx(scene, 2.1, 0.025, 1.2, 0.1, 0.002, -0.3, 0x969e8e).userData.materialRole = "fabric";
    for (const item of layout) {
      const rect = footprint(item); const x = rect.x + rect.w / 2 - 5, z = rect.y + rect.d / 2 - 5;
      if (item.id === "iso-sofa" || item.id === "iso-table") furnitureAssets.push({name:item.id === "iso-sofa" ? "Couch_Medium1" : "Table_RoundLarge",x,z,height:item.id === "iso-sofa" ? 1.05 : .78,maxWidth:rect.w*.88,maxDepth:rect.d*.88,rotation:item.rotation*Math.PI/2});
      if (item.id === "iso-plant") {
        bx(scene, 0.5, 0.5, 0.5, x, 0.27, z, 0x9b694b);
        plantPlacements.push({ model: "Plant_1", x, y: z, height: 0.85, elevation: 0.52, rotation: x + z });
      }
      if (item.id === "iso-lamp") {
        bx(scene, 0.08, 1.25, 0.08, x, 0.65, z, 0x9c7851);
        const shade = bx(scene, 0.6, 0.45, 0.6, x, 1.4, z, 0xe5c27e);
        const material = shade.material as THREE.MeshStandardMaterial;
        material.emissive.set(0xffb85d);
        material.emissiveIntensity = gameRef.current.player.homeLights?.["iso-lamp"] ? 1.4 : 0;
        lampShade.current = material;
        const glow = new THREE.PointLight(0xffc77b, material.emissiveIntensity ? 2.2 : 0, 5, 2);
        glow.position.set(x, 1.48, z);
        scene.add(glow);
        lampGlow.current = glow;
      }
    }
    if (visual.furniture !== "rooftop") addDakarHomeDetails(scene, visual.furniture === "bed");
    applyDakarMaterials(scene, materialLibrary);
    const furnishing = addWorldAssets(scene, "/models/interiors/furniture.glb", furnitureAssets);
    void furnishing.ready.then(() => { if (!avatar.userData.disposed) applyDakarMaterials(furnishing.group, materialLibrary); });
    const foliage = addWorld3DFoliage(scene, plantPlacements);
    const preview = new THREE.Mesh(new THREE.BoxGeometry(1, 0.3, 1), new THREE.MeshBasicMaterial({ color: 0x55bd82, transparent: true, opacity: 0.5, depthWrite: false }));
    preview.visible = false; preview.renderOrder = 3; scene.add(preview); candidateMesh.current = preview;
    const avatar = createWorld3DPlayerAvatar(gameRef.current.player, () => gameRef.current.notify("Le personnage 3D n’a pas pu charger.")); scene.add(avatar);
    let yaw = 0.7, distance = 16, dragging = false, px = 0, py = 0;
    const keys = new Set<string>();
    const down = (e: KeyboardEvent) => { if (editorRef.current || actionTimer.current) return; const k = e.key.toLowerCase(); if (["arrowup", "arrowdown", "arrowleft", "arrowright"].includes(k)) e.preventDefault(); keys.add(k); };
    const up = (e: KeyboardEvent) => keys.delete(e.key.toLowerCase());
    const pdown = (e: PointerEvent) => { dragging = true; px = e.clientX; py = e.clientY; renderer.domElement.setPointerCapture(e.pointerId); };
    const pmove = (e: PointerEvent) => { if (!dragging) return; yaw -= (e.clientX - px) * 0.005; px = e.clientX; py = e.clientY; };
    const pup = () => { dragging = false; };
    const wheel = (e: WheelEvent) => { e.preventDefault(); distance = THREE.MathUtils.clamp(distance + e.deltaY * 0.01, 9, 22); };
    const resize = () => { camera.aspect = mount.clientWidth / Math.max(1, mount.clientHeight); camera.updateProjectionMatrix(); renderer.setSize(mount.clientWidth, mount.clientHeight); };
    window.addEventListener("keydown", down); window.addEventListener("keyup", up); window.addEventListener("resize", resize);
    renderer.domElement.addEventListener("pointerdown", pdown); renderer.domElement.addEventListener("pointermove", pmove); renderer.domElement.addEventListener("pointerup", pup); renderer.domElement.addEventListener("pointercancel", pup); renderer.domElement.addEventListener("wheel", wheel, { passive: false }); resize();
    const clock = new THREE.Clock(); let frame = 0, stepDistance = 0;
    const tick = () => {
      frame = requestAnimationFrame(tick); const dt = world3DFrameSeconds(clock.getDelta()); const p = posRef.current;
      const beforeX = p.x, beforeY = p.y;
      syncWorld3DAvatar(avatar, gameRef.current.player);
      const ix = THREE.MathUtils.clamp(Number(keys.has("d") || keys.has("arrowright")) - Number(keys.has("a") || keys.has("arrowleft")) + touchRef.current.x, -1, 1);
      const iz = THREE.MathUtils.clamp(Number(keys.has("s") || keys.has("arrowdown")) - Number(keys.has("w") || keys.has("arrowup")) + touchRef.current.y, -1, 1);
      let vx = 0, vz = 0;
      if (editorRef.current || actionTimer.current) { keys.clear(); touchRef.current = { x: 0, y: 0 }; }
      if (!editorRef.current && !actionTimer.current && (ix || iz)) { routeRef.current = []; pendingRef.current = null; vx = Math.cos(yaw) * ix + Math.sin(yaw) * iz; vz = -Math.sin(yaw) * ix + Math.cos(yaw) * iz; const len = Math.hypot(vx, vz); vx /= len; vz /= len; }
      else if (!editorRef.current && !actionTimer.current && routeRef.current.length) { const heading = advanceWorld3DRoute(p, routeRef.current, dt, 3.8 * needsWalkMultiplier(gameRef.current.player)); if (heading.x || heading.y) avatar.rotation.y = Math.atan2(heading.x, heading.y); }
      if (!editorRef.current && !actionTimer.current && (ix || iz)) {
        const step = world3DWalkStep(dt, 3.8 * needsWalkMultiplier(gameRef.current.player));
        const obstacles = layout.map(footprint);
        if (!home3DBlocked(Math.round(p.x + vx * step), Math.round(p.y), rooms, obstacles)) p.x += vx * step;
        if (!home3DBlocked(Math.round(p.x), Math.round(p.y + vz * step), rooms, obstacles)) p.y += vz * step;
        avatar.rotation.y = Math.atan2(vx, vz);
      }
      const walked = Math.hypot(p.x - beforeX, p.y - beforeY);
      poseWorld3DAvatar(avatar, walked > 0.003, actionSoundRef.current, clock.elapsedTime);
      stepDistance += walked;
      if (stepDistance >= 1.1) { footstep(); stepDistance %= 1.1; }
      if (!routeRef.current.length && pendingRef.current) { const target = pendingRef.current; pendingRef.current = null; actionRef.current(target); }
      avatar.position.set(p.x - 5, 0, p.y - 5);
      const focus = avatar.position.clone(); camera.position.set(focus.x + Math.sin(yaw) * distance * 0.7, 11, focus.z + Math.cos(yaw) * distance * 0.7); camera.lookAt(focus.x, 0, focus.z);
      renderer.render(scene, camera);
    }; tick();
    return () => { avatar.userData.disposed = true; furnishing.dispose(); foliage.dispose(); cancelAnimationFrame(frame); candidateMesh.current = null; lampShade.current = null; lampGlow.current = null; window.removeEventListener("keydown", down); window.removeEventListener("keyup", up); window.removeEventListener("resize", resize); renderer.domElement.removeEventListener("pointerdown", pdown); renderer.domElement.removeEventListener("pointermove", pmove); renderer.domElement.removeEventListener("pointerup", pup); renderer.domElement.removeEventListener("pointercancel", pup); renderer.domElement.removeEventListener("wheel", wheel); scene.traverse((o) => { if (o instanceof THREE.Mesh) { o.geometry.dispose(); const mats = Array.isArray(o.material) ? o.material : [o.material]; for (const m of mats) { for (const value of Object.values(m)) if (value instanceof THREE.Texture) value.dispose(); m.dispose(); } } }); materialLibrary.dispose(); renderer.dispose(); renderer.domElement.remove(); };
  }, [layout, rooms, theme.floorColors, theme.grout, theme.skirting, theme.wall, visual.wallHeight, visual.furniture, visual.upholstery]);
  useEffect(() => () => { if (actionTimer.current) clearInterval(actionTimer.current); }, []);
  return <div className="absolute inset-0 z-20 bg-[#c8bb9e] text-white">
    <div ref={root} className="h-full w-full cursor-grab active:cursor-grabbing">{error}</div>
    <World3DControls input={touchRef} disabled={editorOpen || !!busy} />
    <div className="pointer-events-none absolute left-4 top-4 rounded-xl border border-white/15 bg-[#16201c]/85 px-4 py-3 shadow-xl backdrop-blur-md">
      <p className="text-[10px] uppercase tracking-[.2em] text-[#e7bd8d]">Your saved home in 3D</p>
      <h2 className="text-lg font-semibold">{mansion?.name ?? game.player.home}</h2>
      <p className="text-xs text-white/65">{visual.name} · {rooms.length} espaces · {theme.floor}{floors > 1 ? ` · Étage ${floor + 1}/${floors}` : ""}</p>
      {floors > 1 && <div className="pointer-events-auto mt-2 flex gap-1">{Array.from({ length: floors }, (_, i) => <button key={i} onClick={() => setFloor(i)} aria-pressed={floor === i} className={`rounded px-2 py-1 text-xs ${floor === i ? "bg-[#e6b979] text-[#18231d]" : "bg-white/15"}`}>{i === 0 ? "RDC" : `Étage ${i + 1}`}</button>)}</div>}
      <p className="text-xs text-white/65">Faim {game.player.hunger} · Énergie {game.player.energy} · Hygiène {game.player.hygiene}</p>
    </div>
    <button onClick={() => { onQuestEvent({ type: "went-outside" }); onLeave(); }} disabled={!!busy || editorOpen} className="absolute right-4 top-4 rounded-xl bg-[#16201c]/90 px-4 py-3 text-xs font-semibold shadow-xl disabled:opacity-50">Return to street ↗</button>
    <div className="absolute bottom-4 left-1/2 w-[min(94vw,720px)] -translate-x-1/2 rounded-xl border border-white/15 bg-[#16201c]/90 p-3 shadow-xl backdrop-blur-md">
      <div className="mb-2 flex items-center justify-between gap-3"><span className="text-xs text-white/65">{layout.length} meubles placés</span><button disabled={!!busy || editorOpen} onClick={() => { routeRef.current = []; pendingRef.current = null; setDraft(saved.map((item) => ({ ...item }))); setCandidate(null); }} className="rounded-lg bg-[#e6b979] px-3 py-2 text-xs font-semibold text-[#18231d] disabled:opacity-50">Aménager ma maison</button></div>
      <div className="flex gap-2 overflow-x-auto pb-1">
        {targets.map((target) => <button key={target.id} disabled={!!busy || editorOpen} onClick={() => choose(target)} className="min-w-32 rounded-lg bg-white/10 px-3 py-2 text-left text-xs hover:bg-white/20 disabled:opacity-50"><strong className="block text-[#f0c18b]">{target.name}</strong>{target.gain ? `${target.effect === "eat" && eligibleForMealAid(game.player, game.player.balance) ? "Repas solidaire · " : target.cost ? `${target.cost} VCFA · ` : ""}+${homeRecoveryAmount(target.gain, game.player.luxury)}` : "Interact"}</button>)}
      </div>
      <p className="mt-2 text-xs text-white/70">{busy ? `${busy} · 5 s` : status || "Choose an object to walk to it. WASD also moves inside."}</p>
    </div>
    {draft && <HomeEditor inventory={game.player.inventory} layout={draft} candidate={candidate} error={placementIssue} instructions="Choisis un meuble, déplace-le avec les flèches et vérifie son emplacement vert dans la pièce 3D." onSelect={(id) => setCandidate(draft.find((item) => item.id === id) ?? { id, x: 7, y: 4, rotation: 0 })} onRotate={() => setCandidate((item) => item ? { ...item, rotation: (item.rotation + 1) % 4 } : item)} onNudge={(x, y) => setCandidate((item) => item ? { ...item, x: item.x + x, y: item.y + y } : item)} onPlace={() => { if (candidate && !placementError(draft, candidate, editorPosition)) { setDraft([...draft.filter((item) => item.id !== candidate.id), { ...candidate }]); setCandidate(null); } }} onStore={() => { setDraft(draft.filter((item) => item.id !== candidate?.id)); setCandidate(null); }} onSave={() => { gameRef.current.update({ homeLayout: draft }); onQuestEvent({ type: "placed-furniture", count: draft.length }); gameRef.current.notify("Ta maison est enregistrée. Nanga def !"); setDraft(null); setCandidate(null); }} onCancel={() => { setDraft(null); setCandidate(null); }} />}
  </div>;
}
