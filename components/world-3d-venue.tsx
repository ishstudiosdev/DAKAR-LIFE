"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { money, useGame } from "@/components/game-provider";
import { activitiesAt, finishCityActivity, quoteCityActivity } from "@/lib/city-activities";
import { finishShift, needsWalkMultiplier, quoteShift } from "@/lib/needs-effects";
import { getJobSalary } from "@/lib/job-salary";
import { luxuryBonuses } from "@/lib/luxury";
import { homeRecoveryAmount } from "@/lib/home-recovery";
import { actionPresentation, type ActionSound } from "@/lib/action-presentation";
import { coin, footstep, startActionSound } from "@/lib/sound";
import { createWorld3DAvatar, createWorld3DCharacterAvatar, createWorld3DPlayerAvatar, poseWorld3DAvatar, syncWorld3DAvatar, triggerWorld3DAvatarAnimation, world3DAvatarLocked, world3DAvatarRunning } from "@/lib/world-3d-avatar";
import { AVATAR_EMOTES } from "@/lib/world-3d-animation-catalog";
import { advanceWorld3DRoute, world3DFrameSeconds, world3DWalkStep } from "@/lib/world-3d-motion";
import { businessInterior, type BusinessId, type InteriorFixture } from "@/lib/business-interiors";
import { venue, venueForPlace, venuePath } from "@/lib/venues";
import { DISTRICTS, type Point } from "@/lib/isometric-world";
import { THREE_D_SHOPS, World3DShops } from "@/components/world-3d-shops";
import { World3DControls, type MovementInput } from "@/components/world-3d-controls";
import { NpcBusinessPanel } from "@/components/isometric/npc-business-panel";
import { ChallengeGame } from "@/components/isometric/challenge-game";
import { LuxuryHub } from "@/components/isometric/luxury-hub";
import { heartbeat } from "@/lib/multiplayer";
import type { OnlinePlayer } from "@/lib/multiplayer";
import { PlayerSocialPanel } from "@/components/isometric/player-social-panel";
import dynamic from "next/dynamic";
import type { QuestEvent } from "@/lib/first-day";

const VoiceRoom = dynamic(() => import("@/components/voice-room").then((module) => module.VoiceRoom), { ssr: false });

const fixtureColor: Record<string, number> = {
  counter: 0x9b7350, table: 0xa77b55, shelf: 0x846d56, plant: 0x668a5e,
  planter: 0x668a5e, lamp: 0xe5bb79, sofa: 0x9c746b, chair: 0x806a58,
  screen: 0x365c62, arcade: 0x575093, ramp: 0x8a9ea6, bed: 0xe4d7bb,
  rack: 0x8e785f, car: 0x5a899a, basin: 0xc5d5d3, mirror: 0x93bfc4,
  grill: 0x494943, pottery: 0xb86b4d, boat: 0x4e8e9d, weights: 0x545963,
  stage: 0x8b6752, drum: 0xa66044, camera: 0x393d43, art: 0xb98e64,
  speaker: 0x333844, desk: 0x89745f, produce: 0xb5994b, fish: 0x6e9bb4,
  parcel: 0xc39767, surf: 0x5ba3ae, mic: 0x6b6b71,
};
const cube = (scene: THREE.Scene, w: number, h: number, d: number, x: number, y: number, z: number, color: THREE.ColorRepresentation) => {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshStandardMaterial({ color, roughness: 0.85 }));
  mesh.position.set(x, y, z); mesh.castShadow = true; mesh.receiveShadow = true; scene.add(mesh);
};
function renderFixture(scene: THREE.Scene, f: InteriorFixture, width: number, depth: number) {
  const x = f.x + f.w / 2 - width / 2, z = f.y + f.d / 2 - depth / 2;
  const color = f.color ?? fixtureColor[f.kind] ?? 0x9b7858;
  const low = ["table", "chair", "sofa", "bed", "ramp", "stage", "boat", "car"].includes(f.kind);
  const tall = ["shelf", "rack", "screen", "arcade", "mirror"].includes(f.kind);
  const height = low ? 0.55 : tall ? 1.45 : 1.0;
  cube(scene, f.w * 0.88, height, f.d * 0.88, x, height / 2, z, color);
  if (f.kind === "table" || f.kind === "desk") for (const sx of [-1, 1]) for (const sz of [-1, 1]) cube(scene, 0.08, 0.38, 0.08, x + sx * f.w * 0.32, 0.19, z + sz * f.d * 0.32, 0x604a39);
  if (f.kind === "plant" || f.kind === "planter") { const leaf = new THREE.Mesh(new THREE.IcosahedronGeometry(0.4, 1), new THREE.MeshStandardMaterial({ color: 0x527f58 })); leaf.position.set(x, height + 0.2, z); leaf.castShadow = true; scene.add(leaf); }
  if (f.kind === "screen" || f.kind === "mirror") cube(scene, f.w * 0.76, height * 0.68, 0.06, x, height * 0.63, z + f.d * 0.45, f.kind === "mirror" ? 0xa8cbd0 : 0x252e35);
  if (f.kind === "car") { for (const dx of [-f.w * 0.28, f.w * 0.28]) for (const dz of [-f.d * 0.42, f.d * 0.42]) { const wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.09, 10), new THREE.MeshStandardMaterial({ color: 0x272a2a })); wheel.rotation.z = Math.PI / 2; wheel.position.set(x + dx, 0.16, z + dz); scene.add(wheel); } }
}

export function World3DVenue({ placeId, onLeave, onGoHome, onQuestEvent }: { placeId: string; onLeave: () => void; onGoHome: () => void; onQuestEvent: (event: QuestEvent) => void }) {
  const kind = venueForPlace(placeId);
  const config = kind ? venue(kind) : null;
  const room = useMemo(() => businessInterior(placeId as BusinessId), [placeId]);
  const place = useMemo(() => DISTRICTS.flatMap((district) => district.places).find((item) => item.id === placeId), [placeId]);
  const mount = useRef<HTMLDivElement>(null);
  const game = useGame(); const gameRef = useRef(game); gameRef.current = game;
  const peersRef = useRef<OnlinePlayer[]>([]);
  peersRef.current = game.onlinePlayers.filter((peer) => peer.id !== game.supabaseId && peer.space_name === config?.space);
  const [shopOpen, setShopOpen] = useState(false);
  const [businessOpen, setBusinessOpen] = useState(false);
  const [luxuryOpen, setLuxuryOpen] = useState(false);
  const [challengeId, setChallengeId] = useState<string | null>(null);
  const [nearPeerId, setNearPeerId] = useState<string | null>(null);
  const [selectedPeer, setSelectedPeer] = useState<OnlinePlayer | null>(null);
  const [voiceOpen, setVoiceOpen] = useState(false);
  const [busy, setBusy] = useState("");
  const [actionSound, setActionSound] = useState<ActionSound | null>(null);
  const actionSoundRef = useRef(actionSound); actionSoundRef.current = actionSound;
  useEffect(() => actionSound ? startActionSound(actionSound) : undefined, [actionSound]);
  const shopOpenRef = useRef(false); shopOpenRef.current = shopOpen || businessOpen || luxuryOpen || !!challengeId || !!selectedPeer || !!busy;
  const [nearHost, setNearHost] = useState(false);
  const [nearSeller, setNearSeller] = useState(false);
  const [error, setError] = useState("");
  const routeRef = useRef<Point[]>([]);
  const positionRef = useRef<Point>(config?.spawn ?? { x: 5, y: 8 });
  const touchRef = useRef<MovementInput>({ x: 0, y: 0 });
  if (shopOpenRef.current) touchRef.current = { x: 0, y: 0 };
  useEffect(() => {
    if (game.isDemo || !game.supabaseId || !config) return;
    const id = game.supabaseId;
    const location = DISTRICTS.find((district) => district.places.some((item) => item.id === placeId))?.name ?? config.area;
    const pulse = () => { const point = positionRef.current; void heartbeat(id, location, [point.x, point.y], config.space); };
    pulse(); const timer = setInterval(pulse, 1000);
    return () => clearInterval(timer);
  }, [game.isDemo, game.supabaseId, config, placeId]);
  const actionRef = useRef<{ timer: ReturnType<typeof setTimeout> } | null>(null);
  const goToHost = () => {
    if (!config) return;
    const target = config.stops.activity ?? config.stops[config.sellerTarget];
    if (!target) return;
    const route = venuePath(config, positionRef.current, target);
    if (!route.length && Math.hypot(positionRef.current.x - target.x, positionRef.current.y - target.y) > 1.2) { gameRef.current.notify("No clear route to the host."); return; }
    routeRef.current = route;
  };
  const goToSeller = () => {
    if (!config) return;
    const target = config.stops[config.sellerTarget];
    if (!target) return;
    const route = venuePath(config, positionRef.current, target);
    if (!route.length && Math.hypot(positionRef.current.x - target.x, positionRef.current.y - target.y) > 1.2) {
      gameRef.current.notify("No clear route to the seller."); return;
    }
    routeRef.current = route;
  };
  const startMission = () => {
    if (actionRef.current || !nearHost) return;
    const mission = activitiesAt(placeId)[0]; if (!mission) return;
    const current = gameRef.current; const quote = quoteCityActivity(current.player, mission, Date.now());
    if (!quote.allowed) { current.notify(quote.reason ?? "Activity unavailable"); return; }
    routeRef.current = [];
    setBusy(mission.title);
    setActionSound(actionPresentation("city", placeId).sound);
    const timer = setTimeout(() => {
      gameRef.current.update((p) => finishCityActivity(p, quote, Date.now()));
      coin();
      onQuestEvent({ type: "worked", placeId });
      gameRef.current.notify(`${mission.title} · +${quote.money} FCFA · +${quote.xp} XP`);
      actionRef.current = null; setBusy(""); setActionSound(null);
    }, quote.duration);
    actionRef.current = { timer };
  };
  const startShift = () => {
    if (actionRef.current) return;
    const current = gameRef.current;
    const quote = quoteShift(current.player, getJobSalary(current.player.job), luxuryBonuses(current.player.luxury));
    if (!quote.allowed) { current.notify(quote.reason ?? "Travail indisponible"); return; }
    routeRef.current = [];
    setShopOpen(false);
    setBusy(`Donner un coup de main à ${config?.sellerName ?? "l’équipe"}`);
    setActionSound(actionPresentation("work", placeId).sound);
    const timer = setTimeout(() => {
      gameRef.current.update((player) => finishShift(player, quote));
      coin();
      gameRef.current.notify(`Jërejëf ! +${money(quote.salary)} et +${quote.xp} XP pour ton travail.`);
      onQuestEvent({ type: "worked", placeId });
      actionRef.current = null; setBusy(""); setActionSound(null);
    }, quote.duration);
    actionRef.current = { timer };
  };
  const orderFood = () => {
    if (actionRef.current || !place || place.kind !== "food" || !gameRef.current.spend(1500)) return;
    routeRef.current = [];
    setBusy(`${place.seller} prépare ta commande`);
    setActionSound(actionPresentation("eat", placeId).sound);
    const started = Date.now();
    const luxury = gameRef.current.player.luxury;
    const total = homeRecoveryAmount(30, luxury);
    let credited = 0;
    const timer = setInterval(() => {
      const progress = Math.min(1, (Date.now() - started) / 5000);
      const next = homeRecoveryAmount(30, luxury, progress);
      const gain = next - credited;
      if (gain > 0) {
        credited = next;
        gameRef.current.update((player) => ({ hunger: Math.min(100, player.hunger + gain) }));
      }
      if (progress < 1) return;
      clearInterval(timer);
      gameRef.current.notify(`${place.offer ?? "Repas servi"} · +${total} faim`);
      onQuestEvent({ type: "ate", atHome: false });
      actionRef.current = null; setBusy(""); setActionSound(null);
    }, 200);
    actionRef.current = { timer };
  };
  useEffect(() => {
    const root = mount.current; if (!root || !config) return;
    positionRef.current = config.spawn; routeRef.current = [];
    let renderer: THREE.WebGLRenderer;
    try { renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" }); }
    catch { setError("WebGL unavailable."); return; }
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5)); renderer.setSize(root.clientWidth, root.clientHeight);
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.65;
    root.appendChild(renderer.domElement);
    const scene = new THREE.Scene(); scene.background = new THREE.Color(room.wall);
    scene.add(new THREE.HemisphereLight(0xfff3dd, 0x758077, 2.4));
    const sun = new THREE.DirectionalLight(0xffdcb2, 2.9); sun.position.set(-6, 12, 8); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); scene.add(sun);
    const camera = new THREE.PerspectiveCamera(48, 1, 0.1, 70);
    cube(scene, room.width, 0.15, room.depth, 0, -0.1, 0, room.floor);
    cube(scene, room.width, 2.7, 0.17, 0, 1.35, -room.depth / 2, room.wall);
    cube(scene, 0.17, 2.7, room.depth, -room.width / 2, 1.35, 0, room.wall);
    cube(scene, room.width, 0.13, 0.2, 0, 0.1, -room.depth / 2 + 0.15, room.trim);
    for (const f of room.fixtures) renderFixture(scene, f, room.width, room.depth);
    const sellerStop = config.stops[config.sellerTarget];
    const hostX = sellerStop.x - room.width / 2;
    const hostZ = sellerStop.y - room.depth / 2 - 0.7;
    let fatou: THREE.Group | null = null;
    if (placeId === "sandaga-market") {
      fatou = createWorld3DCharacterAvatar({ gender: "Femme", skinTone: "#70402b", hairStyle: "short", hairColor: "#211811", outfit: "boubou", outfitColor: "#c45533" }, "fatou");
      fatou.position.set(hostX, 0, hostZ);
      fatou.rotation.y = Math.PI;
      scene.add(fatou);
    } else {
      cube(scene, 0.5, 0.85, 0.3, hostX, 1, hostZ, room.accent);
      const hostHead = new THREE.Mesh(new THREE.SphereGeometry(0.2, 10, 8), new THREE.MeshStandardMaterial({ color: 0x8a5b40 })); hostHead.position.set(hostX, 1.62, hostZ); scene.add(hostHead);
    }
    const activityStop = config.stops.activity;
    if (activityStop && Math.hypot(activityStop.x - sellerStop.x, activityStop.y - sellerStop.y) > 1) {
      cube(scene, 0.62, 0.025, 0.62, activityStop.x - room.width / 2, 0.015, activityStop.y - room.depth / 2, room.accent);
    }
    const avatar = createWorld3DPlayerAvatar(gameRef.current.player, () => gameRef.current.notify("Le personnage 3D n’a pas pu charger.")); scene.add(avatar);
    const peerActors = new Map<string, THREE.Group>();
    const syncPeers = () => {
      const visible = new Set<string>();
      for (const peer of peersRef.current) {
        if (!Number.isFinite(peer.position_x) || !Number.isFinite(peer.position_z) || peer.position_x < 0 || peer.position_x >= room.width || peer.position_z < 0 || peer.position_z >= room.depth) continue;
        visible.add(peer.id);
        let actor = peerActors.get(peer.id);
        if (!actor) {
          actor = createWorld3DAvatar({ skinTone: peer.skin_tone, outfitColor: peer.outfit_color }); scene.add(actor); peerActors.set(peer.id, actor);
        }
        actor.position.set(peer.position_x - room.width / 2, 0, peer.position_z - room.depth / 2);
      }
      for (const [id, actor] of peerActors) if (!visible.has(id)) { scene.remove(actor); actor.traverse((part) => { if (part instanceof THREE.Mesh) { part.geometry.dispose(); const mats = Array.isArray(part.material) ? part.material : [part.material]; for (const material of mats) material.dispose(); } }); peerActors.delete(id); }
    };
    let yaw = 0.7, distance = Math.max(15, room.width * 1.3), dragging = false, px = 0;
    const keys = new Set<string>();
    const down = (e: KeyboardEvent) => {
      if (shopOpenRef.current) return;
      const k = e.key.toLowerCase();
      if (!e.repeat && k === "v") { triggerWorld3DAvatarAnimation(avatar, "victory"); keys.clear(); routeRef.current = []; return; }
      if (!e.repeat && /^[0-9]$/.test(k)) { triggerWorld3DAvatarAnimation(avatar, AVATAR_EMOTES[k === "0" ? 9 : Number(k) - 1]); keys.clear(); routeRef.current = []; return; }
      if (world3DAvatarLocked(avatar)) return;
      if (["arrowup", "arrowdown", "arrowleft", "arrowright"].includes(k)) e.preventDefault();
      keys.add(k);
    };
    const up = (e: KeyboardEvent) => keys.delete(e.key.toLowerCase());
    const pdown = (e: PointerEvent) => { dragging = true; px = e.clientX; renderer.domElement.setPointerCapture(e.pointerId); };
    const pmove = (e: PointerEvent) => { if (dragging) { yaw -= (e.clientX - px) * 0.006; px = e.clientX; } };
    const pup = () => { dragging = false; };
    const wheel = (e: WheelEvent) => { e.preventDefault(); distance = THREE.MathUtils.clamp(distance + e.deltaY * 0.012, 9, 25); };
    const resize = () => { camera.aspect = root.clientWidth / Math.max(1, root.clientHeight); camera.updateProjectionMatrix(); renderer.setSize(root.clientWidth, root.clientHeight); };
    window.addEventListener("keydown", down); window.addEventListener("keyup", up); window.addEventListener("resize", resize);
    renderer.domElement.addEventListener("pointerdown", pdown); renderer.domElement.addEventListener("pointermove", pmove);
    renderer.domElement.addEventListener("pointerup", pup); renderer.domElement.addEventListener("pointercancel", pup); renderer.domElement.addEventListener("wheel", wheel, { passive: false }); resize();
    const obstacle = (x: number, z: number) => x < 0 || z < 0 || x >= room.width || z >= room.depth || config.obstacles.some((f) => x >= f.x && z >= f.y && x < f.x + f.w && z < f.y + f.d);
    const clock = new THREE.Clock(); let frame = 0, hudAt = 0, stepDistance = 0;
    const tick = () => {
      frame = requestAnimationFrame(tick); const dt = world3DFrameSeconds(clock.getDelta()); const p = positionRef.current;
      const beforeX = p.x, beforeY = p.y;
      syncWorld3DAvatar(avatar, gameRef.current.player);
      const avatarLocked = world3DAvatarLocked(avatar);
      if (avatarLocked) { keys.clear(); routeRef.current = []; }
      const ix = avatarLocked ? 0 : THREE.MathUtils.clamp(Number(keys.has("d") || keys.has("arrowright")) - Number(keys.has("a") || keys.has("arrowleft")) + touchRef.current.x, -1, 1);
      const iz = avatarLocked ? 0 : THREE.MathUtils.clamp(Number(keys.has("s") || keys.has("arrowdown")) - Number(keys.has("w") || keys.has("arrowup")) + touchRef.current.y, -1, 1);
      let vx = 0, vz = 0;
      if (shopOpenRef.current) keys.clear();
      if (!shopOpenRef.current && (ix || iz)) { routeRef.current = []; vx = Math.cos(yaw) * ix + Math.sin(yaw) * iz; vz = -Math.sin(yaw) * ix + Math.cos(yaw) * iz; const len = Math.hypot(vx, vz); vx /= len; vz /= len; }
      else if (!shopOpenRef.current && routeRef.current.length) { const heading = advanceWorld3DRoute(p, routeRef.current, dt, (world3DAvatarRunning(avatar) ? 5.4 : 3.6) * needsWalkMultiplier(gameRef.current.player)); if (heading.x || heading.y) avatar.rotation.y = Math.atan2(heading.x, heading.y); }
      if (!shopOpenRef.current && (ix || iz)) { const step = world3DWalkStep(dt, (world3DAvatarRunning(avatar) ? 5.4 : 3.6) * needsWalkMultiplier(gameRef.current.player)); if (!obstacle(Math.round(p.x + vx * step), Math.round(p.y))) p.x += vx * step; if (!obstacle(Math.round(p.x), Math.round(p.y + vz * step))) p.y += vz * step; avatar.rotation.y = Math.atan2(vx, vz); }
      const walked = Math.hypot(p.x - beforeX, p.y - beforeY);
      poseWorld3DAvatar(avatar, walked > 0.003, actionSoundRef.current, clock.elapsedTime);
      if (fatou) poseWorld3DAvatar(fatou, false, null, clock.elapsedTime);
      stepDistance += walked;
      if (stepDistance >= 1.1) { footstep(); stepDistance %= 1.1; }
      avatar.position.set(p.x - room.width / 2, 0, p.y - room.depth / 2);
      const focus = avatar.position.clone(); camera.position.set(focus.x + Math.sin(yaw) * distance * 0.68, distance * 0.65, focus.z + Math.cos(yaw) * distance * 0.68); camera.lookAt(focus.x, 0, focus.z);
      renderer.render(scene, camera);
      if (clock.elapsedTime - hudAt > 0.3) { hudAt = clock.elapsedTime; syncPeers(); const target = config.stops.activity ?? config.stops[config.sellerTarget]; setNearHost(!!target && Math.hypot(target.x - p.x, target.y - p.y) < 2.1); setNearSeller(Math.hypot(sellerStop.x - p.x, sellerStop.y - p.y) < 2.1); const nearPeer = peersRef.current.find((peer) => Math.hypot(peer.position_x - p.x, peer.position_z - p.y) < 2.3); setNearPeerId((prior) => prior === (nearPeer?.id ?? null) ? prior : nearPeer?.id ?? null); }
    }; tick();
    return () => { avatar.userData.disposed = true; if (fatou) fatou.userData.disposed = true; cancelAnimationFrame(frame); window.removeEventListener("keydown", down); window.removeEventListener("keyup", up); window.removeEventListener("resize", resize); renderer.domElement.removeEventListener("pointerdown", pdown); renderer.domElement.removeEventListener("pointermove", pmove); renderer.domElement.removeEventListener("pointerup", pup); renderer.domElement.removeEventListener("pointercancel", pup); renderer.domElement.removeEventListener("wheel", wheel); scene.traverse((o) => { if (o instanceof THREE.Mesh) { o.geometry.dispose(); const mats = Array.isArray(o.material) ? o.material : [o.material]; for (const m of mats) { for (const value of Object.values(m)) if (value instanceof THREE.Texture) value.dispose(); m.dispose(); } } }); renderer.dispose(); renderer.domElement.remove(); };
  }, [config, room]);
  useEffect(() => () => { if (actionRef.current) clearInterval(actionRef.current.timer); }, []);
  if (!config) return null;
  const mission = activitiesAt(placeId)[0];
  const nearPeer = game.onlinePlayers.find((peer) => peer.id === nearPeerId && peer.space_name === config.space);
  const shift = quoteShift(game.player, getJobSalary(game.player.job), luxuryBonuses(game.player.luxury));
  const voiceLocation = placeId === "car" ? "Garage Mamadou" : placeId === "salon" ? "Salon Marième" : placeId === "cafe" ? "Café Teranga" : DISTRICTS.find((district) => district.places.some((item) => item.id === placeId))?.name ?? config.area;
  return <div className="absolute inset-0 z-20 bg-[#cbb799] text-white">
    <div ref={mount} className="h-full w-full cursor-grab active:cursor-grabbing">{error}</div>
    <World3DControls input={touchRef} disabled={shopOpenRef.current || !!busy} />
    <div className="pointer-events-none absolute left-4 top-4 rounded-xl border border-white/15 bg-[#17221f]/90 px-4 py-3 shadow-xl backdrop-blur-md">
      <p className="text-[10px] uppercase tracking-[.2em] text-[#efc590]">{room.title}</p>
      <h2 className="text-lg font-semibold">{config.area}</h2>
      <p className="text-xs text-white/65">{config.sellerName} · {room.fixtures.length} furnishings</p>
    </div>
    <button disabled={!!busy} onClick={onLeave} className="absolute right-4 top-4 rounded-xl bg-[#17221f]/90 px-4 py-3 text-xs font-semibold shadow-xl disabled:opacity-50">Return to street ↗</button>
    <button aria-expanded={voiceOpen} onClick={() => setVoiceOpen((open) => !open)} className="absolute right-4 top-16 rounded-xl border border-white/15 bg-[#17221f]/90 px-4 py-3 text-xs font-semibold shadow-xl">🎙 Vocal</button>
    {voiceOpen && <div className="absolute right-4 top-32 z-10 w-[min(92vw,340px)] rounded-xl border border-white/15 bg-[#17221f]/95 p-3 shadow-xl"><div className="mb-2 flex items-center justify-between text-xs font-semibold"><span>Vocal · {voiceLocation}</span><button onClick={() => setVoiceOpen(false)} aria-label="Fermer le vocal" className="rounded-lg bg-white/10 px-2 py-1">×</button></div><VoiceRoom location={voiceLocation} peopleHere={game.onlinePlayers.filter((peer) => peer.id !== game.supabaseId && peer.space_name === config.space).length + 1} /></div>}
    <div className="absolute bottom-4 left-1/2 flex w-[min(94vw,620px)] -translate-x-1/2 flex-wrap items-center justify-center gap-2 rounded-xl border border-white/15 bg-[#17221f]/90 p-3 text-xs shadow-xl backdrop-blur-md">
      {THREE_D_SHOPS.has(placeId) && <button disabled={!nearSeller || !!busy} onClick={() => setShopOpen(true)} className="rounded-lg bg-[#e6b979] px-4 py-3 font-semibold text-[#18231d] disabled:opacity-45">Browse {config.area}</button>}
      {THREE_D_SHOPS.has(placeId) && !nearSeller && <button onClick={goToSeller} className="rounded-lg bg-white/12 px-4 py-3">Walk to {config.sellerName}</button>}
      {mission && <button disabled={!nearHost || !!busy} onClick={startMission} className="rounded-lg bg-white/12 px-4 py-3 font-semibold disabled:opacity-45">{busy || mission.title}</button>}
      {mission && <button disabled={!nearHost || !!busy} onClick={() => setBusinessOpen(true)} className="rounded-lg bg-[#537a6a] px-4 py-3 font-semibold disabled:opacity-45">Parler à {config.sellerName}</button>}
      {nearPeer && <button disabled={!!busy} onClick={() => setSelectedPeer(nearPeer)} className="rounded-lg bg-[#537a6a] px-4 py-3 font-semibold disabled:opacity-45">Rencontrer {nearPeer.username}</button>}
      {(placeId === "fashion" || placeId === "cafe") && <button disabled={!nearHost || !!busy || !shift.allowed} onClick={startShift} title={shift.reason ?? undefined} className="rounded-lg bg-white/12 px-4 py-3 font-semibold disabled:opacity-45">{shift.allowed ? `Shift · +${money(shift.salary)} · +${shift.xp} XP` : shift.reason}</button>}
      {place?.kind === "food" && placeId !== "cafe" && <button disabled={!nearHost || !!busy || game.player.balance < 1500} onClick={orderFood} className="rounded-lg bg-white/12 px-4 py-3 font-semibold disabled:opacity-45">{place.offer ?? "Manger"} · 1 500 VCFA · +{homeRecoveryAmount(30, game.player.luxury)} faim</button>}
      {!nearHost && mission && <button onClick={goToHost} className="rounded-lg bg-white/12 px-4 py-3">Walk to host</button>}
      <span className="text-white/55">WASD move · drag orbit · scroll zoom</span>
    </div>
    {shopOpen && <World3DShops placeId={placeId} onLeave={() => setShopOpen(false)} onGoHome={onGoHome} onQuestEvent={onQuestEvent} onWork={startShift} />}
    {businessOpen && <div className="absolute inset-0 z-30 grid place-items-center bg-[#101a16]/75 p-3 backdrop-blur-sm"><section role="dialog" aria-modal="true" aria-label={`Parler avec ${config.sellerName}`} className="relative max-h-[88dvh] w-[min(94vw,540px)] overflow-y-auto rounded-2xl border border-white/15 bg-[#243b35] p-5 shadow-2xl"><button onClick={() => setBusinessOpen(false)} aria-label="Fermer la conversation" className="absolute right-4 top-4 rounded-lg bg-white/10 px-3 py-1 text-xl">×</button><NpcBusinessPanel placeId={placeId} onChallenge={(id) => { setBusinessOpen(false); setChallengeId(id); }} onLuxury={() => { setBusinessOpen(false); setLuxuryOpen(true); }} /></section></div>}
    {luxuryOpen && <LuxuryHub onClose={() => setLuxuryOpen(false)} onChallenge={(id) => { setLuxuryOpen(false); setChallengeId(id); }} />}
    {challengeId && <ChallengeGame challengeId={challengeId} onClose={() => setChallengeId(null)} />}
    {selectedPeer && <div className="absolute inset-0 z-30 grid place-items-center bg-[#101a16]/75 p-3 backdrop-blur-sm"><section role="dialog" aria-modal="true" aria-label={`Rencontre avec ${selectedPeer.username}`} className="relative max-h-[90dvh] w-[min(94vw,540px)] overflow-y-auto rounded-2xl border border-white/15 bg-[#243b35] p-5 shadow-2xl"><button aria-label="Fermer la rencontre" onClick={() => setSelectedPeer(null)} className="absolute right-4 top-4 rounded-lg bg-white/10 px-3 py-1 text-xl">×</button><PlayerSocialPanel peer={game.onlinePlayers.find((peer) => peer.id === selectedPeer.id) ?? selectedPeer} me={{ username: game.player.username, skinTone: game.player.skinTone }} myId={game.supabaseId} location={config.space} isDemo={game.isDemo} onGreet={() => { game.update((player) => ({ social: Math.min(100, player.social + 8) })); onQuestEvent({ type: "greeted", name: selectedPeer.username }); game.notify(`Tu as salué ${selectedPeer.username}.`); }} /></section></div>}
  </div>;
}
