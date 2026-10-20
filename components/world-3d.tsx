"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import dynamic from "next/dynamic";
import * as THREE from "three";
import { useGame } from "@/components/game-provider";
import { currentHour } from "@/lib/daytime";
import { world3DClockLabel, world3DLighting } from "@/lib/world-3d-lighting";
import { DailyBonus } from "@/components/daily-bonus";
import { CulturalEventsHud } from "@/components/cultural-events";
import { CityActivityList } from "@/components/isometric/city-activity-list";
import { NpcBusinessPanel } from "@/components/isometric/npc-business-panel";
import { NeedsStatus } from "@/components/isometric/needs-status";
import { QuestIntro, QuestSummary, QuestTracker } from "@/components/isometric/quest-tracker";
import { TravelMenu, type Trip } from "@/components/isometric/travel-menu";
import { useWorld3DQuest } from "@/components/world-3d-quest";
import { THREE_D_SHOPS } from "@/components/world-3d-shops";
import { World3DHome } from "@/components/world-3d-home";
import { World3DVenue } from "@/components/world-3d-venue";
import { World3DPhone } from "@/components/world-3d-phone";
import { World3DControls, type MovementInput } from "@/components/world-3d-controls";
import { PlayerSocialPanel } from "@/components/isometric/player-social-panel";
import { heartbeat, type OnlinePlayer } from "@/lib/multiplayer";
import { venueForPlace } from "@/lib/venues";
import { activitiesAt, finishCityActivity, quoteCityActivity, statusProgress, type CityActivityQuote } from "@/lib/city-activities";
import { needsWalkMultiplier } from "@/lib/needs-effects";
import { actionPresentation, type ActionSound } from "@/lib/action-presentation";
import { beachTiles, crossingMarkers, sidewalkTiles, streetLampSites, waterTiles } from "@/lib/world-3d-streets";
import { batchStaticCityBoxes } from "@/lib/world-3d-batching";
import { fitBuildingToLot } from "@/lib/world-3d-building-fit";
import { world3DBuildingStyle } from "@/lib/world-3d-building-style";
import { outdoorMarker } from "@/lib/world-3d-outdoor";
import { createWorld3DAvatar, createWorld3DPlayerAvatar, poseWorld3DAvatar, syncWorld3DAvatar, triggerWorld3DAvatarAnimation, world3DAvatarLocked, world3DAvatarRunning, world3DAvatarState } from "@/lib/world-3d-avatar";
import { AVATAR_ANIMATION_LABELS, AVATAR_EMOTES } from "@/lib/world-3d-animation-catalog";
import { advanceWorld3DRoute, world3DFrameSeconds, world3DWalkStep } from "@/lib/world-3d-motion";
import { advanceWorld3DResident } from "@/lib/world-3d-residents";
import { world3DGroundDestination } from "@/lib/world-3d-navigation";
import { homeRecoveryAmount } from "@/lib/home-recovery";
import { fuelUsed, ownedVehicles, ownsVehicle } from "@/lib/garage";
import { validRoadRide } from "@/lib/vehicle-motion";
import { coin, footstep, isMuted, onMuteChange, setAmbience, setMuted, startActionSound, unlockAudio } from "@/lib/sound";
import { world3DAmbienceAt } from "@/lib/world-3d-ambience";
import type { Needs } from "@/lib/needs-decay";
import { FIRST_DAY_STEPS, questActive } from "@/lib/first-day";
import { CHALLENGES } from "@/lib/cultural-challenges";
import { rng, spawnResidents } from "@/lib/residents";
import { BOULEVARDS, buildCity, cityPath, cityPlaces, CITY_H, CITY_W, DISTRICTS, districtAt, entrance, homePlace, isRoad, pedestrianWalkable, resolveNeighborhood, type Place, type Point, type Prop, type RidePlan } from "@/lib/isometric-world";

const X = (x: number) => x - CITY_W / 2;
const Z = (y: number) => y - CITY_H / 2;
const LuxuryHub = dynamic(() => import("@/components/isometric/luxury-hub").then((module) => module.LuxuryHub), { ssr: false });
const ChallengeGame = dynamic(() => import("@/components/isometric/challenge-game").then((module) => module.ChallengeGame), { ssr: false });
const VoiceRoom = dynamic(() => import("@/components/voice-room").then((module) => module.VoiceRoom), { ssr: false });
const C = (hex: string, fallback = 0xc6ae87) => { try { return new THREE.Color(hex); } catch { return new THREE.Color(fallback); } };
function block(parent: THREE.Object3D, w: number, h: number, d: number, x: number, y: number, z: number, color: THREE.ColorRepresentation, cast = true) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshStandardMaterial({ color, roughness: 0.87 }));
  mesh.userData.cityStaticBox = true;
  mesh.position.set(x, y, z); mesh.castShadow = cast; mesh.receiveShadow = true; parent.add(mesh); return mesh;
}
function label(parent: THREE.Object3D, title: string, width: number, at: [number, number, number]) {
  const canvas = document.createElement("canvas"); canvas.width = 512; canvas.height = 128;
  const ctx = canvas.getContext("2d")!;
  ctx.fillStyle = "#233e39"; ctx.fillRect(0, 0, 512, 128);
  ctx.fillStyle = "#fff0d5"; ctx.font = "bold 45px Arial"; ctx.textAlign = "center"; ctx.textBaseline = "middle";
  ctx.fillText(title.toUpperCase(), 256, 65, 485);
  const texture = new THREE.CanvasTexture(canvas); texture.colorSpace = THREE.SRGBColorSpace;
  const face = new THREE.Mesh(new THREE.PlaneGeometry(width, 0.45), new THREE.MeshBasicMaterial({ map: texture, side: THREE.DoubleSide }));
  face.position.set(...at); parent.add(face);
}
function addOutdoorLandmark(scene: THREE.Scene, place: Place) {
  const marker = outdoorMarker(place);
  if (!marker) return;
  const g = new THREE.Group();
  g.position.set(X(place.x + place.w / 2), 0, Z(place.y + place.d / 2));
  scene.add(g);
  const accent = C(place.color);
  block(g, Math.min(place.w * 0.82, 2.3), 0.12, Math.min(place.d * 0.7, 1.1), 0, 0.06, 0, 0xd3b783, false);
  for (const side of [-1, 1]) block(g, 0.07, 1.65, 0.07, side * Math.min(0.62, place.w * 0.3), 0.88, -0.15, 0x795f45);
  block(g, Math.min(1.45, place.w * 0.75), 0.1, 0.12, 0, 1.69, -0.15, accent);
  label(g, place.name, Math.min(1.55, place.w * 0.78), [0, 1.34, 0.01]);
  if (marker === "surf") {
    block(g, 0.22, 1.28, 0.1, -0.43, 0.7, 0.12, 0x3aa5a8);
    block(g, 0.07, 1.03, 0.11, -0.43, 0.7, 0.18, 0xf3ddb0, false);
  } else if (marker === "fishing") {
    block(g, Math.min(1.7, place.w * 0.38), 0.27, 0.42, -0.37, 0.23, 0.19, 0x527f8d);
    for (const x of [-0.1, 0.22]) block(g, 0.22, 0.25, 0.22, x, 0.26, 0.27, 0xb38451);
  } else if (marker === "training") {
    for (const x of [-0.42, 0.42]) block(g, 0.07, 0.93, 0.07, x, 0.49, 0.2, 0x8a6750);
    block(g, 0.91, 0.07, 0.07, 0, 0.94, 0.2, 0xc57454);
  } else block(g, 0.7, 0.35, 0.45, 0, 0.23, 0.2, accent);
  fitBuildingToLot(g, place.w, place.d);
}
function addBuilding(scene: THREE.Scene, place: Place) {
  if (place.outdoor) { addOutdoorLandmark(scene, place); return; }
  const g = new THREE.Group(); g.position.set(X(place.x + place.w / 2), 0, Z(place.y + place.d / 2)); scene.add(g);
  const h = Math.max(1.35, Math.min(7.8, (place.h ?? 72) / 25));
  const identity = world3DBuildingStyle(place);
  const body = C(place.color); body.lerp(C(identity.wall), 0.52);
  const w = place.w - 0.22, d = place.d - 0.22;
  const style = place.architecture ?? "terrace";
  const glass = style === "glass";
  const civic = style === "civic";
  const market = style === "market";
  const terrace = style === "terrace";
  block(g, w + 0.18, 0.12, d + 0.18, 0, 0.02, 0, 0xb9ac91, false);
  block(g, w, h, d, 0, h / 2, 0, body);
  const roofColor = glass ? 0x879994 : civic ? C(identity.trim) : C(identity.roof);
  block(g, w + (style === "pavilion" ? 0.62 : 0.25), 0.18, d + (style === "pavilion" ? 0.62 : 0.24), 0, h + 0.09, 0, roofColor);
  if (terrace || civic) {
    for (const side of [-1, 1]) {
      block(g, w + 0.28, 0.35, 0.12, 0, h + 0.3, side * d / 2, roofColor, false);
      block(g, 0.12, 0.35, d + 0.28, side * w / 2, h + 0.3, 0, roofColor, false);
    }
  } else if (glass) {
    block(g, w * 0.3, 0.35, d * 0.28, w * 0.18, h + 0.36, -d * 0.16, 0x738a88);
  }
  const accent = glass ? C(identity.glass) : C(identity.accent);
  const floors = Math.max(1, Math.floor(h / (glass ? 1.35 : 1.5)));
  const columns = Math.max(1, Math.floor(w / (glass ? 1.05 : 1.2)));
  for (let floor = 1; floor < floors; floor++) {
    const wy = floor * h / floors + 0.25;
    if (glass) block(g, w * 0.9, 0.055, 0.1, 0, wy - 0.53, d / 2 + 0.075, 0xc4c6b3, false);
    for (let col = 0; col < columns; col++) {
      const wx = -w / 2 + (col + 0.5) * w / columns;
      const windowWidth = Math.max(0.24, Math.min(glass ? 0.83 : 0.68, w / columns - 0.18));
      block(g, windowWidth, glass ? 0.86 : 0.62, 0.06, wx, wy, d / 2 + 0.05, accent, false);
      if (!glass) block(g, windowWidth + 0.08, 0.07, 0.17, wx, wy - 0.35, d / 2 + 0.12, C(identity.trim), false);
    }
    if (terrace && floor > 1) {
      block(g, w * 0.74, 0.07, 0.54, 0, wy - 0.63, d / 2 + 0.28, 0xc4a47d, false);
      block(g, w * 0.74, 0.14, 0.04, 0, wy - 0.28, d / 2 + 0.54, 0x786e5e, false);
    }
  }
  const sideRows = Math.max(1, Math.floor(d / 1.6));
  for (let floor = 1; floor < floors; floor++) for (let row = 0; row < sideRows; row++) {
    block(g, 0.06, glass ? 0.83 : 0.55, Math.min(0.65, d / sideRows - 0.2), w / 2 + 0.045, floor * h / floors + 0.25, -d / 2 + (row + 0.5) * d / sideRows, accent, false);
  }
  block(g, Math.min(1.35, w * 0.34), 1.45, 0.08, 0, 0.76, d / 2 + 0.06, glass ? 0x496f77 : 0x273d3c);
  if (market) {
    for (let i = 0; i < Math.min(7, Math.floor(w)); i++) {
      const stripeW = w * 0.82 / Math.min(7, Math.floor(w));
      block(g, stripeW, 0.08, 0.82, -w * 0.41 + stripeW * (i + 0.5), 1.72, d / 2 + 0.4, i % 2 ? 0xf0d5ac : 0x9c503c, false);
    }
  } else {
    block(g, w * 0.8, 0.12, style === "pavilion" ? 1.0 : 0.75, 0, 1.66, d / 2 + 0.34, civic ? 0xd4bc96 : glass ? 0x779a9c : 0x466f64);
  }
  const signY = Math.min(h - 0.45, 1.96);
  label(g, place.name, Math.min(w * 0.82, 4.6), [0, signY, d / 2 + 0.11]);
  if (civic) {
    const count = Math.max(3, Math.min(7, Math.floor(w / 1.2)));
    for (let i = 0; i < count; i++) block(g, 0.19, 1.68, 0.18, -w * 0.4 + i * w * 0.8 / (count - 1), 0.9, d / 2 + 0.35, 0xe5ceb0);
    block(g, w * 0.9, 0.2, 0.9, 0, 1.79, d / 2 + 0.36, 0xd9bd91);
  } else if (style === "arena") {
    block(g, w * 0.7, 0.32, 0.9, 0, 0.16, d / 2 + 0.42, 0xba9b73);
    block(g, w * 0.48, 0.22, 0.7, 0, 0.4, d / 2 + 0.55, 0xd6bd92);
  }
  if (identity.district === "plateau" && glass) {
    const bays = Math.max(3, Math.floor(w / 1.1));
    for (let i = 1; i < bays; i++) block(g, 0.055, h * 0.78, 0.08, -w / 2 + i * w / bays, h * 0.57, d / 2 + 0.09, C(identity.trim), false);
  } else if (identity.district === "almadies" && style === "pavilion") {
    for (let i = 0; i < 5; i++) block(g, 0.09, 0.08, d * 0.62, -w * 0.35 + i * w * 0.175, h + 0.34, 0, C(identity.trim), false);
  } else if (identity.district === "yoff" && market) {
    for (let i = 0; i < 4; i++) block(g, w * 0.82, 0.035, 0.07, 0, h + 0.2, -d * 0.3 + i * d * 0.2, i % 2 ? C(identity.trim) : C(identity.accent), false);
  } else if (identity.district === "grand-theatre" && civic) {
    for (const side of [-1, 1]) block(g, Math.min(0.42, w * 0.07), Math.min(2.4, h * 0.45), 0.06, side * w * 0.32, h * 0.58, d / 2 + 0.1, C(identity.accent), false);
  }
  fitBuildingToLot(g, place.w, place.d);
}
function addTree(scene: THREE.Scene, x: number, z: number, palm: boolean) {
  const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.16, palm ? 2 : 1.45, 7), new THREE.MeshStandardMaterial({ color: 0x775d42 }));
  trunk.position.set(x, palm ? 1 : 0.72, z); trunk.castShadow = true; scene.add(trunk);
  const crown = new THREE.Mesh(new THREE.IcosahedronGeometry(palm ? 0.95 : 0.85, 1), new THREE.MeshStandardMaterial({ color: palm ? 0x48764d : 0x628050, roughness: 1 }));
  crown.scale.set(palm ? 1.1 : 1, palm ? 0.32 : 0.9, 1);
  crown.position.set(x, palm ? 2.35 : 1.8, z); crown.castShadow = true; scene.add(crown);
}
function addCityProp(scene: THREE.Scene, prop: Prop) {
  const group = new THREE.Group();
  group.position.set(X(prop.x + prop.w / 2), 0, Z(prop.y + prop.d / 2));
  scene.add(group);
  const cylinder = (top: number, bottom: number, height: number, y: number, color: THREE.ColorRepresentation, sides = 12) => {
    const mesh = new THREE.Mesh(new THREE.CylinderGeometry(top, bottom, height, sides), new THREE.MeshStandardMaterial({ color, roughness: 0.82 }));
    mesh.position.y = y; mesh.castShadow = true; mesh.receiveShadow = true; group.add(mesh);
    return mesh;
  };
  if (prop.kind === "stall") {
    block(group, 0.85, 0.46, 0.65, 0, 0.32, 0, 0x936c43);
    block(group, 1.1, 0.08, 0.9, 0, 1.23, 0, C(prop.color ?? "#bd784c"));
    for (const x of [-0.43, 0.43]) block(group, 0.06, 0.78, 0.06, x, 0.82, 0, 0x755037);
  } else if (prop.kind === "fountain") {
    const radius = Math.min(prop.w, prop.d) * 0.38;
    cylinder(radius, radius, 0.26, 0.13, 0x9b9f94, 20);
    cylinder(radius * 0.82, radius * 0.82, 0.025, 0.275, 0x55a8af, 20);
    cylinder(0.12, 0.2, 0.9, 0.73, 0xdfceb0);
    cylinder(radius * 0.28, radius * 0.35, 0.12, 1.2, 0xd8c9ad);
  } else if (prop.kind === "bench") {
    block(group, 0.82, 0.12, 1.32, 0, 0.55, 0, 0x956848);
    block(group, 0.14, 0.67, 1.32, -0.37, 0.9, 0, 0x956848);
    for (const z of [-0.47, 0.47]) for (const x of [-0.28, 0.28]) block(group, 0.07, 0.48, 0.07, x, 0.24, z, 0x575b52);
  } else if (prop.kind === "parasol") {
    cylinder(0.035, 0.045, 1.7, 0.85, 0x8b6b4b, 8);
    const shade = new THREE.Mesh(new THREE.ConeGeometry(0.67, 0.43, 8), new THREE.MeshStandardMaterial({ color: C(prop.color ?? "#e4ae70"), roughness: 0.9 }));
    shade.position.y = 1.8; shade.castShadow = true; group.add(shade);
  } else if (prop.kind === "tower") {
    const height = Math.max(3.8, Math.min(7, (prop.h ?? 142) / 25));
    block(group, prop.w * 0.42, height, prop.d * 0.42, 0, height / 2, 0, 0xd8c9a9);
    block(group, prop.w * 0.53, 0.22, prop.d * 0.53, 0, height + 0.1, 0, 0xa7a18e);
    for (const y of [1.4, 2.65, 3.9]) if (y < height - 0.4) for (const x of [-0.42, 0.42]) block(group, 0.28, 0.62, 0.06, x, y, prop.d * 0.21 + 0.04, 0x507d89, false);
  } else if (prop.kind === "statue") {
    block(group, prop.w * 0.7, 0.62, prop.d * 0.7, 0, 0.31, 0, 0xb6a58c);
    cylinder(0.28, 0.34, 1.3, 1.27, 0x926f50, 8);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.25, 10, 8), new THREE.MeshStandardMaterial({ color: 0x926f50 }));
    head.position.y = 2.13; head.castShadow = true; group.add(head);
  } else if (prop.kind === "boat") {
    block(group, 0.78, 0.24, Math.max(1.7, prop.d * 0.82), 0, 0.13, 0, C(prop.color ?? "#c97a55"));
    block(group, 0.58, 0.07, prop.d * 0.62, 0, 0.29, 0, 0xe6d0a7);
    cylinder(0.025, 0.035, 1.3, 0.96, 0x7b644a, 7);
    const sail = new THREE.Mesh(new THREE.PlaneGeometry(0.78, 0.88), new THREE.MeshStandardMaterial({ color: 0xf4e4c7, side: THREE.DoubleSide }));
    sail.position.set(0.38, 1.23, 0); sail.rotation.y = Math.PI / 2; group.add(sail);
  }
}
export default function World3D() {
  const rootRef = useRef<HTMLDivElement>(null);
  const game = useGame(); const gameRef = useRef(game); gameRef.current = game;
  const peersRef = useRef<OnlinePlayer[]>([]);
  peersRef.current = game.onlinePlayers.filter((peer) => peer.id !== game.supabaseId && peer.space_name === "dakar-city-v1");
  const initialHomeHood = useRef(resolveNeighborhood(game.player.neighborhood, game.player.location));
  const homeHood = game.player.neighborhood ? resolveNeighborhood(game.player.neighborhood) : initialHomeHood.current;
  const map = useMemo(() => buildCity(homeHood), [homeHood]);
  const places = useMemo(() => cityPlaces(homeHood), [homeHood]);
  const residents = useMemo(() => {
    const taken: string[] = [];
    return DISTRICTS.flatMap((district, index) => {
      const walkable: Point[] = [];
      for (let x = district.bounds.x; x < district.bounds.x + district.bounds.w; x += 2)
        for (let y = district.bounds.y; y < district.bounds.y + district.bounds.d; y += 2)
          if (pedestrianWalkable(map, x, y) && !isRoad(map, x, y)) walkable.push({ x, y });
      const locals = spawnResidents(walkable, rng(4067 + index * 37), taken);
      taken.push(...locals.map((resident) => resident.name));
      return locals;
    });
  }, [map]);
  const { emit } = useWorld3DQuest();
  const emitRef = useRef(emit); emitRef.current = emit;
  const [nearId, setNearId] = useState<string | null>(null);
  const [nearResident, setNearResident] = useState<string | null>(null);
  const [nearPeerId, setNearPeerId] = useState<string | null>(null);
  const [selectedPeer, setSelectedPeer] = useState<OnlinePlayer | null>(null);
  const nearRef = useRef<string | null>(null);
  const [selectedId, setSelectedId] = useState("sandaga-market");
  const [active, setActive] = useState("");
  const [venueId, setVenueId] = useState<string | null>(null);
  const [homeOpen, setHomeOpen] = useState(() => questActive(game.player.firstDay) && game.player.firstDay.step === 0);
  const [phoneOpen, setPhoneOpen] = useState(false);
  const [animationMenuOpen, setAnimationMenuOpen] = useState(false);
  const characterRef = useRef<THREE.Group | null>(null);
  const [voiceOpen, setVoiceOpen] = useState(false);
  const [outdoorPlaceId, setOutdoorPlaceId] = useState<string | null>(null);
  const [outdoorNow, setOutdoorNow] = useState(Date.now);
  const [missionNow, setMissionNow] = useState(Date.now);
  const [luxuryOpen, setLuxuryOpen] = useState(false);
  const [challengeId, setChallengeId] = useState<string | null>(null);
  useEffect(() => {
    const id = new URLSearchParams(window.location.search).get("challenge");
    if (id && CHALLENGES.some((challenge) => challenge.id === id)) setChallengeId(id);
  }, []);
  const [eventsOpen, setEventsOpen] = useState(false);
  const [travelOpen, setTravelOpen] = useState(false);
  const [travelLabel, setTravelLabel] = useState("");
  const transitRef = useRef<{ plan: RidePlan; phase: "pickup" | "riding" | "finish"; timer: ReturnType<typeof setTimeout> | null } | null>(null);
  const greetingTimes = useRef(new Map<string, number>());
  const [needsOpen, setNeedsOpen] = useState(false);
  const touchRef = useRef<MovementInput>({ x: 0, y: 0 });
  const recoveryRef = useRef<ReturnType<typeof setInterval> | null>(null);
  const shopOpenRef = useRef(false); shopOpenRef.current = !!venueId || homeOpen || phoneOpen || animationMenuOpen || !!outdoorPlaceId || luxuryOpen || !!challengeId || eventsOpen || travelOpen || needsOpen || !!selectedPeer || !!active || !!recoveryRef.current || transitRef.current?.phase === "riding";
  const cityHiddenRef = useRef(false); cityHiddenRef.current = !!venueId || homeOpen;
  if (shopOpenRef.current) touchRef.current = { x: 0, y: 0 };
  const activityRef = useRef<{ quote: CityActivityQuote; timeout: ReturnType<typeof setTimeout> } | null>(null);
  const routeRef = useRef<Point[]>([]);
  const positionRef = useRef<Point>(entrance(homePlace(homeHood)));
  const [districtName, setDistrictName] = useState("");
  const [clockLabel, setClockLabel] = useState(() => world3DClockLabel(currentHour()));
  const [ambientHood, setAmbientHood] = useState(() => world3DAmbienceAt(positionRef.current));
  const [soundOff, setSoundOff] = useState(isMuted);
  const [actionSound, setActionSound] = useState<ActionSound | null>(null);
  const actionSoundRef = useRef(actionSound); actionSoundRef.current = actionSound;
  useEffect(() => actionSound ? startActionSound(actionSound) : undefined, [actionSound]);
  const [routeDebug, setRouteDebug] = useState("");
  const [error, setError] = useState("");
  useEffect(() => onMuteChange(setSoundOff), []);
  useEffect(() => {
    const unlock = () => unlockAudio();
    window.addEventListener("pointerdown", unlock);
    window.addEventListener("keydown", unlock);
    return () => { window.removeEventListener("pointerdown", unlock); window.removeEventListener("keydown", unlock); setAmbience(null); };
  }, []);
  useEffect(() => { setAmbience(homeOpen || !!venueId ? null : ambientHood); }, [ambientHood, homeOpen, venueId]);
  useEffect(() => {
    if (!outdoorPlaceId) return;
    setOutdoorNow(Date.now());
    const timer = setInterval(() => setOutdoorNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [outdoorPlaceId]);
  useEffect(() => {
    if (!nearId || !THREE_D_SHOPS.has(nearId)) return;
    setMissionNow(Date.now());
    const timer = setInterval(() => setMissionNow(Date.now()), 1000);
    return () => clearInterval(timer);
  }, [nearId]);
  useEffect(() => {
    if (game.isDemo || !game.supabaseId || homeOpen || venueId) return;
    const id = game.supabaseId;
    const pulse = () => { const point = positionRef.current; void heartbeat(id, districtAt(point).name, [point.x, point.y], "dakar-city-v1"); };
    pulse(); const timer = setInterval(pulse, 1000);
    return () => clearInterval(timer);
  }, [game.isDemo, game.supabaseId, homeOpen, venueId]);
  const visit = (id: string) => {
    if (transitRef.current) return;
    const place = places.find((p) => p.id === id);
    if (!place) return;
    const route = cityPath(map, { x: Math.round(positionRef.current.x), y: Math.round(positionRef.current.y) }, entrance(place));
    if (!route.length && (Math.abs(positionRef.current.x - entrance(place).x) > 1 || Math.abs(positionRef.current.y - entrance(place).y) > 1)) {
      gameRef.current.notify("No walkable route to this place yet."); return;
    }
    routeRef.current = route;
    setSelectedId(id);
  };
  const startRide = (plan: RidePlan, trip: Trip) => {
    if (transitRef.current || activityRef.current || recoveryRef.current) return;
    if (!validRoadRide(map, plan)) { gameRef.current.notify("Aucune route sûre pour ce trajet."); return; }
    const current = gameRef.current;
    if (plan.kind === "car") {
      const car = ownedVehicles(current.player.inventory).find((item) => item.id === current.player.activeVehicle)
        ?? ownedVehicles(current.player.inventory)[0];
      if (!car) { current.notify("Tu ne possèdes pas encore de voiture."); return; }
      const fuel = current.player.vehicleFuel?.[car.id] ?? 100;
      const condition = current.player.vehicleCondition?.[car.id] ?? car.condition;
      const used = fuelUsed(plan.route.length, car);
      if (condition <= 0 || fuel < used) { current.notify("Voiture indisponible. Passe au Garage Mamadou."); return; }
      current.update((player) => ({
        activeVehicle: car.id,
        vehicleFuel: { ...player.vehicleFuel, [car.id]: Math.max(0, fuel - used) },
        vehicleCondition: { ...player.vehicleCondition, [car.id]: Math.max(1, condition - Math.max(1, Math.ceil(plan.route.length / 35))) },
      }));
    }
    if (plan.fare && !current.spend(plan.fare)) return;
    routeRef.current = [...plan.walk];
    transitRef.current = { plan, phase: "pickup", timer: null };
    setSelectedId(trip.place?.id ?? selectedId);
    setTravelOpen(false);
    setTravelLabel(`Vers l’arrêt · ${trip.label}`);
  };
  const greetResident = () => {
    const resident = residents.find((person) => person.name === nearResident);
    if (!resident || Math.hypot(resident.position.x - positionRef.current.x, resident.position.y - positionRef.current.y) > 2.3) return;
    const last = greetingTimes.current.get(resident.name) ?? 0;
    if (Date.now() - last < 30000) { gameRef.current.notify(`${resident.name} t’a déjà salué. À bientôt !`); return; }
    greetingTimes.current.set(resident.name, Date.now());
    if (characterRef.current) triggerWorld3DAvatarAnimation(characterRef.current, "wave");
    gameRef.current.update((player) => ({ social: Math.min(100, player.social + 8) }));
    emitRef.current({ type: "greeted", name: resident.name });
    gameRef.current.notify(`Nanga def, ${resident.name} ! · +8 social`);
  };
  const recoverNeed = (need: keyof Needs) => {
    setNeedsOpen(false);
    if (need === "fun" || need === "social") {
      if (recoveryRef.current || activityRef.current) return;
      routeRef.current = [];
      setActive(need === "fun" ? "Une pause pour souffler" : "Un appel à un proche");
      setActionSound(need === "fun" ? "relax" : "phone");
      const started = Date.now();
      const luxury = gameRef.current.player.luxury;
      const total = need === "fun" ? homeRecoveryAmount(25, luxury) : 25;
      let credited = 0;
      const tick = () => {
        const progress = Math.min(1, (Date.now() - started) / 5000);
        const next = need === "fun" ? homeRecoveryAmount(25, luxury, progress) : progress < 1 ? 0 : 25;
        const gain = next - credited;
        if (gain > 0) {
          credited = next;
          gameRef.current.update((player) => ({ [need]: Math.min(100, player[need] + gain) }));
        }
        if (progress < 1) return;
        if (recoveryRef.current) clearInterval(recoveryRef.current);
        recoveryRef.current = null;
        gameRef.current.notify(need === "fun" ? `+${total} humeur` : `+${total} social`);
        setActive(""); setActionSound(null);
      };
      recoveryRef.current = setInterval(tick, 200);
      return;
    }
    if (nearRef.current === "home") interactRef.current();
    else { visit("home"); gameRef.current.notify("Rentre chez toi pour te remettre d’aplomb."); }
  };
  const startMission = (id: string) => {
    if (activityRef.current || recoveryRef.current) return;
    const current = gameRef.current;
    const mission = activitiesAt(id)[0];
    if (!mission) { current.notify("This venue's full 3D interaction is still being migrated."); return; }
    const quote = quoteCityActivity(current.player, mission, Date.now());
    if (!quote.allowed) { current.notify(quote.reason ?? "Mission unavailable"); return; }
    routeRef.current = [];
    setActive(mission.title);
    setActionSound(actionPresentation("city", id).sound);
    const timeout = setTimeout(() => {
      gameRef.current.update((p) => finishCityActivity(p, quote, Date.now()));
      coin();
      emitRef.current({ type: "worked", placeId: id });
      gameRef.current.notify(`${mission.title} · +${quote.money} FCFA · +${quote.xp} XP`);
      activityRef.current = null; setActive(""); setActionSound(null);
    }, quote.duration);
    activityRef.current = { quote, timeout };
  };
  const interact = () => {
    const id = nearRef.current;
    if (!id || activityRef.current || recoveryRef.current) return;
    const current = gameRef.current;
    if (id === "home") {
      routeRef.current = [];
      current.update({ homeVisited: true, location: districtAt(positionRef.current).name });
      setHomeOpen(true); return;
    }
    if (venueForPlace(id)) { routeRef.current = []; setVenueId(id); return; }
    if (places.find((place) => place.id === id)?.outdoor) { routeRef.current = []; setOutdoorPlaceId(id); return; }
    startMission(id);
  };
  const interactRef = useRef(interact); interactRef.current = interact;

  useEffect(() => {
    const saved = gameRef.current.player.world3DPosition;
    positionRef.current = saved && Number.isFinite(saved.x) && Number.isFinite(saved.y) && pedestrianWalkable(map, Math.round(saved.x), Math.round(saved.y)) ? { x: saved.x, y: saved.y } : entrance(homePlace(homeHood));
    routeRef.current = [];
  }, [homeHood, map]);

  useEffect(() => {
    const root = rootRef.current; if (!root) return;
    let renderer: THREE.WebGLRenderer;
    try { renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" }); }
    catch { setError("WebGL is unavailable in this browser."); return; }
    renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5)); renderer.setSize(root.clientWidth, root.clientHeight);
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.outputColorSpace = THREE.SRGBColorSpace; renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.7;
    root.appendChild(renderer.domElement);
    const initialLight = world3DLighting(currentHour());
    const scene = new THREE.Scene(); scene.background = initialLight.background.clone(); scene.fog = new THREE.Fog(initialLight.background.clone(), 25, 72);
    const camera = new THREE.PerspectiveCamera(48, 1, 0.1, 180);
    const ambient = new THREE.HemisphereLight(initialLight.hemisphereColor, 0x728075, initialLight.hemisphereIntensity); scene.add(ambient);
    const sun = new THREE.DirectionalLight(initialLight.sunColor, initialLight.sunIntensity); sun.position.set(-12, 22, 16); sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048); sun.shadow.camera.left = -20; sun.shadow.camera.right = 20;
    sun.shadow.camera.top = 20; sun.shadow.camera.bottom = -20; scene.add(sun);
    for (const d of DISTRICTS) {
      block(scene, d.bounds.w, 0.12, d.bounds.d, X(d.bounds.x + d.bounds.w / 2), -0.11, Z(d.bounds.y + d.bounds.d / 2), C(d.ground[0]), false);
      for (const road of d.roads) block(scene, road.w, 0.025, road.d, X(road.x + road.w / 2), -0.022, Z(road.y + road.d / 2), C(d.road), false);
      for (const zone of d.zones) block(scene, zone.w, 0.018, zone.d, X(zone.x + zone.w / 2), -0.025, Z(zone.y + zone.d / 2), C(zone.colors[0]), false);
      for (const p of d.places) addBuilding(scene, p);
      for (const [x, y, palm] of d.trees) addTree(scene, X(x + 0.5), Z(y + 0.5), palm);
      for (const prop of d.props) addCityProp(scene, prop);
    }
    for (const road of BOULEVARDS) block(scene, road.w, 0.028, road.d, X(road.x + road.w / 2), -0.02, Z(road.y + road.d / 2), 0x5b6669, false);
    const crossings = crossingMarkers(map);
    if (crossings.length) {
      const marks = new THREE.InstancedMesh(
        new THREE.BoxGeometry(0.12, 0.012, 0.72),
        new THREE.MeshStandardMaterial({ color: 0xdfddd0, roughness: 1 }),
        crossings.length * 2,
      );
      const transform = new THREE.Object3D();
      crossings.forEach((tile, index) => {
        for (const [offset, side] of [[-0.22, 0], [0.22, 1]]) {
          transform.position.set(X(tile.x + 0.5 + offset), 0.025, Z(tile.y + 0.5));
          transform.updateMatrix();
          marks.setMatrixAt(index * 2 + side, transform.matrix);
        }
      });
      marks.instanceMatrix.needsUpdate = true;
      scene.add(marks);
    }
    const paving = sidewalkTiles(map);
    if (paving.length) {
      const sidewalk = new THREE.InstancedMesh(
        new THREE.BoxGeometry(0.98, 0.075, 0.98),
        new THREE.MeshStandardMaterial({ color: 0xd4c7ac, roughness: 1 }),
        paving.length,
      );
      const transform = new THREE.Object3D();
      paving.forEach((tile, index) => {
        transform.position.set(X(tile.x + 0.5), 0.025, Z(tile.y + 0.5));
        transform.updateMatrix();
        sidewalk.setMatrixAt(index, transform.matrix);
        const district = districtAt(tile);
        sidewalk.setColorAt(index, C(district.id === "plateau" ? "#c8ccc3" : district.id === "grand-theatre" ? "#d6c8cf" : "#d4c7ac"));
      });
      sidewalk.instanceMatrix.needsUpdate = true;
      if (sidewalk.instanceColor) sidewalk.instanceColor.needsUpdate = true;
      sidewalk.receiveShadow = true;
      scene.add(sidewalk);
    }
    addBuilding(scene, homePlace(homeHood));
    batchStaticCityBoxes(scene);
    const seaTiles = waterTiles();
    const sea = new THREE.InstancedMesh(
      new THREE.BoxGeometry(1, 0.03, 1),
      new THREE.MeshStandardMaterial({ color: 0x5d9faf, roughness: 0.76, metalness: 0.06 }),
      seaTiles.length,
    );
    const seaTransform = new THREE.Object3D();
    seaTiles.forEach((tile, index) => {
      seaTransform.position.set(X(tile.x + 0.5), -0.02, Z(tile.y + 0.5));
      seaTransform.updateMatrix();
      sea.setMatrixAt(index, seaTransform.matrix);
    });
    sea.instanceMatrix.needsUpdate = true;
    scene.add(sea);
    const shoreTiles = beachTiles();
    const shore = new THREE.InstancedMesh(
      new THREE.BoxGeometry(0.995, 0.025, 0.995),
      new THREE.MeshStandardMaterial({ color: 0xe4c78b, roughness: 1 }),
      shoreTiles.length,
    );
    const shoreTransform = new THREE.Object3D();
    shoreTiles.forEach((tile, index) => {
      shoreTransform.position.set(X(tile.x + 0.5), 0, Z(tile.y + 0.5));
      shoreTransform.updateMatrix();
      shore.setMatrixAt(index, shoreTransform.matrix);
    });
    shore.instanceMatrix.needsUpdate = true;
    shore.receiveShadow = true;
    scene.add(shore);
    const lampSites = streetLampSites(map);
    const lampMaterial = new THREE.MeshStandardMaterial({ color: 0xffd693, emissive: 0xffbd69, emissiveIntensity: initialLight.lampIntensity, roughness: 0.45 });
    const lampPosts = new THREE.InstancedMesh(new THREE.CylinderGeometry(0.045, 0.065, 2.15, 6), new THREE.MeshStandardMaterial({ color: 0x53635f, roughness: 0.8 }), lampSites.length);
    const lampBulbs = new THREE.InstancedMesh(new THREE.SphereGeometry(0.16, 8, 6), lampMaterial, lampSites.length);
    const lampTransform = new THREE.Object3D();
    lampSites.forEach((site, index) => {
      lampTransform.position.set(X(site.x), 1.075, Z(site.y)); lampTransform.updateMatrix(); lampPosts.setMatrixAt(index, lampTransform.matrix);
      lampTransform.position.y = 2.18; lampTransform.updateMatrix(); lampBulbs.setMatrixAt(index, lampTransform.matrix);
    });
    lampPosts.instanceMatrix.needsUpdate = true; lampBulbs.instanceMatrix.needsUpdate = true;
    scene.add(lampPosts, lampBulbs);
    const residentActors = new Map<string, THREE.Group>();
    for (const resident of residents) {
      const person = createWorld3DAvatar(resident.look); scene.add(person);
      person.position.set(X(resident.position.x + 0.5), 0, Z(resident.position.y + 0.5));
      person.rotation.y = (resident.position.x + resident.position.y) % 4 * Math.PI / 2;
      residentActors.set(resident.name, person);
    }
    const peerActors = new Map<string, THREE.Group>();
    const syncPeers = () => {
      const visible = new Set<string>();
      for (const peer of peersRef.current) {
        if (!Number.isFinite(peer.position_x) || !Number.isFinite(peer.position_z) || peer.position_x < 0 || peer.position_x >= CITY_W || peer.position_z < 0 || peer.position_z >= CITY_H) continue;
        visible.add(peer.id);
        let actor = peerActors.get(peer.id);
        if (!actor) {
          actor = createWorld3DAvatar({ skinTone: peer.skin_tone, outfitColor: peer.outfit_color }); scene.add(actor);
          peerActors.set(peer.id, actor);
        }
        actor.position.set(X(peer.position_x + 0.5), 0, Z(peer.position_z + 0.5));
      }
      for (const [id, actor] of peerActors) if (!visible.has(id)) { scene.remove(actor); actor.traverse((part) => { if (part instanceof THREE.Mesh) { part.geometry.dispose(); const mats = Array.isArray(part.material) ? part.material : [part.material]; for (const material of mats) material.dispose(); } }); peerActors.delete(id); }
    };
    const character = createWorld3DPlayerAvatar(gameRef.current.player, () => gameRef.current.notify("Le personnage 3D n’a pas pu charger.")); scene.add(character); characterRef.current = character;
    let yaw = 0.6, pitch = 0.65, distance = 13, dragging = false, px = 0, py = 0, downX = 0, downY = 0, moved = false;
    const groundRay = new THREE.Raycaster();
    const groundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
    const groundHit = new THREE.Vector3();
    const keys = new Set<string>();
    let lastSaved = gameRef.current.player.world3DPosition;
    const savePosition = () => {
      const point = { x: Math.round(positionRef.current.x), y: Math.round(positionRef.current.y) };
      if (lastSaved?.x === point.x && lastSaved?.y === point.y) return;
      lastSaved = point;
      gameRef.current.update({ world3DPosition: point, location: districtAt(point).name });
    };
    const down = (e: KeyboardEvent) => {
      if (e.target instanceof HTMLElement && e.target.closest("input, select, textarea, [contenteditable='true']")) return;
      const k = e.key.toLowerCase();
      if (shopOpenRef.current) return;
      if (!e.repeat && k === "v") { triggerWorld3DAvatarAnimation(character, "victory"); keys.clear(); routeRef.current = []; return; }
      if (!e.repeat && /^[0-9]$/.test(k)) {
        triggerWorld3DAvatarAnimation(character, AVATAR_EMOTES[k === "0" ? 9 : Number(k) - 1]);
        keys.clear(); routeRef.current = []; return;
      }
      if (world3DAvatarLocked(character)) return;
      if (["arrowup", "arrowdown", "arrowleft", "arrowright"].includes(k)) e.preventDefault();
      keys.add(k);
      if (k === "e" && !e.repeat) interactRef.current();
    };
    const up = (e: KeyboardEvent) => keys.delete(e.key.toLowerCase());
    const pdown = (e: PointerEvent) => { dragging = true; moved = false; px = downX = e.clientX; py = downY = e.clientY; renderer.domElement.setPointerCapture(e.pointerId); };
    const pmove = (e: PointerEvent) => { if (!dragging) return; if (Math.hypot(e.clientX - downX, e.clientY - downY) > 6) moved = true; if (moved) { yaw -= (e.clientX - px) * 0.006; pitch = THREE.MathUtils.clamp(pitch + (e.clientY - py) * 0.004, 0.3, 1.2); } px = e.clientX; py = e.clientY; };
    const pup = (e: PointerEvent) => {
      if (!dragging) return;
      dragging = false;
      if (moved || e.type === "pointercancel" || e.button !== 0 || shopOpenRef.current || transitRef.current) return;
      const rect = renderer.domElement.getBoundingClientRect();
      const pointer = new THREE.Vector2((e.clientX - rect.left) / rect.width * 2 - 1, -(e.clientY - rect.top) / rect.height * 2 + 1);
      groundRay.setFromCamera(pointer, camera);
      if (!groundRay.ray.intersectPlane(groundPlane, groundHit)) return;
      const destination = world3DGroundDestination(map, groundHit.x, groundHit.z);
      if (!destination) return;
      routeRef.current = cityPath(map, { x: Math.round(positionRef.current.x), y: Math.round(positionRef.current.y) }, destination);
    };
    const wheel = (e: WheelEvent) => { e.preventDefault(); distance = THREE.MathUtils.clamp(distance + e.deltaY * 0.014, 5, 30); };
    const resize = () => { camera.aspect = root.clientWidth / Math.max(1, root.clientHeight); camera.updateProjectionMatrix(); renderer.setSize(root.clientWidth, root.clientHeight); };
    window.addEventListener("keydown", down); window.addEventListener("keyup", up); window.addEventListener("resize", resize); window.addEventListener("pagehide", savePosition);
    renderer.domElement.addEventListener("pointerdown", pdown); renderer.domElement.addEventListener("pointermove", pmove);
    renderer.domElement.addEventListener("pointerup", pup); renderer.domElement.addEventListener("pointercancel", pup); renderer.domElement.addEventListener("wheel", wheel, { passive: false }); resize();
    const clock = new THREE.Clock(); let frame = 0; let lastHud = 0, lastSave = 0, lastLight = 0, stepDistance = 0;
    const tick = () => {
      frame = requestAnimationFrame(tick);
      const dt = world3DFrameSeconds(clock.getDelta());
      if (cityHiddenRef.current || document.hidden) { keys.clear(); return; }
      for (const resident of residents) {
        const heading = advanceWorld3DResident(resident, map, dt);
        const actor = residentActors.get(resident.name)!;
        actor.position.set(X(resident.position.x + 0.5), 0, Z(resident.position.y + 0.5));
        if (heading.x || heading.y) actor.rotation.y = Math.atan2(heading.x, heading.y);
        if (Math.hypot(resident.position.x - positionRef.current.x, resident.position.y - positionRef.current.y) < 32)
          poseWorld3DAvatar(actor, !!(heading.x || heading.y), null, clock.elapsedTime);
      }
      if (clock.elapsedTime - lastLight > 10) {
        lastLight = clock.elapsedTime;
        const hour = currentHour();
        const palette = world3DLighting(hour);
        (scene.background as THREE.Color).copy(palette.background);
        (scene.fog as THREE.Fog).color.copy(palette.background);
        ambient.color.copy(palette.hemisphereColor); ambient.intensity = palette.hemisphereIntensity;
        sun.color.copy(palette.sunColor); sun.intensity = palette.sunIntensity;
        lampMaterial.emissiveIntensity = palette.lampIntensity;
        setClockLabel((prior) => { const next = world3DClockLabel(hour); return prior === next ? prior : next; });
      }
      syncWorld3DAvatar(character, gameRef.current.player);
      const pos = positionRef.current;
      const beforeX = pos.x, beforeY = pos.y;
      const avatarLocked = world3DAvatarLocked(character);
      if (avatarLocked) { keys.clear(); routeRef.current = []; }
      const ix = avatarLocked ? 0 : THREE.MathUtils.clamp(Number(keys.has("d") || keys.has("arrowright")) - Number(keys.has("a") || keys.has("arrowleft")) + touchRef.current.x, -1, 1);
      const iz = avatarLocked ? 0 : THREE.MathUtils.clamp(Number(keys.has("s") || keys.has("arrowdown")) - Number(keys.has("w") || keys.has("arrowup")) + touchRef.current.y, -1, 1);
      let mx = 0, mz = 0;
      if (shopOpenRef.current) keys.clear();
      if (!shopOpenRef.current && (ix || iz)) {
        routeRef.current = [];
        mx = Math.cos(yaw) * ix + Math.sin(yaw) * iz;
        mz = -Math.sin(yaw) * ix + Math.cos(yaw) * iz;
        const length = Math.hypot(mx, mz); mx /= length; mz /= length;
      } else if (!shopOpenRef.current && routeRef.current.length) {
        const heading = advanceWorld3DRoute(pos, routeRef.current, dt, (world3DAvatarRunning(character) ? 7.2 : 4.8) * needsWalkMultiplier(gameRef.current.player));
        if (heading.x || heading.y) character.rotation.y = Math.atan2(heading.x, heading.y);
      }
      if (!shopOpenRef.current && (ix || iz)) {
        const step = world3DWalkStep(dt, (world3DAvatarRunning(character) ? 7.2 : 4.8) * needsWalkMultiplier(gameRef.current.player));
        const nx = pos.x + mx * step, nz = pos.y + mz * step;
        if (pedestrianWalkable(map, Math.round(nx), Math.round(pos.y))) pos.x = nx;
        if (pedestrianWalkable(map, Math.round(pos.x), Math.round(nz))) pos.y = nz;
        character.rotation.y = Math.atan2(mx, mz);
      }
      const walked = Math.hypot(pos.x - beforeX, pos.y - beforeY);
      poseWorld3DAvatar(character, walked > 0.003, actionSoundRef.current, clock.elapsedTime);
      stepDistance += walked;
      if (stepDistance >= 1.1) { footstep(); stepDistance %= 1.1; }
      const transit = transitRef.current;
      if (transit?.phase === "pickup" && routeRef.current.length === 0) {
        transit.phase = "riding";
        setTravelLabel(`${transit.plan.kind === "car-rapide" ? "Car rapide" : "Taxi"} en route…`);
        transit.timer = setTimeout(() => {
          positionRef.current = { ...transit.plan.dropoff };
          routeRef.current = [...transit.plan.finish];
          transit.phase = "finish";
          setTravelLabel("Arrivé · marche vers la destination");
        }, Math.max(2200, Math.min(9000, transit.plan.route.length * 100)));
      } else if (transit?.phase === "finish" && routeRef.current.length === 0) {
        emitRef.current({ type: "ride-ended", hood: districtAt(transit.plan.dropoff).id });
        transitRef.current = null; setTravelLabel("");
      }
      character.position.set(X(pos.x + 0.5), 0, Z(pos.y + 0.5));
      const target = character.position.clone().add(new THREE.Vector3(0, 1.2, 0));
      camera.position.set(target.x + Math.sin(yaw) * Math.cos(pitch) * distance, target.y + Math.sin(pitch) * distance, target.z + Math.cos(yaw) * Math.cos(pitch) * distance);
      camera.lookAt(target); renderer.render(scene, camera);
      if (clock.elapsedTime - lastHud > 0.25) {
        lastHud = clock.elapsedTime;
        renderer.domElement.dataset.avatarAnimation = world3DAvatarState(character);
        syncPeers();
        const nearby = places.find((p) => { const e = entrance(p); return Math.hypot(e.x - pos.x, e.y - pos.y) < 2.1; });
        if (nearby?.id !== nearRef.current) { nearRef.current = nearby?.id ?? null; setNearId(nearby?.id ?? null); }
        const nearbyResident = residents.find((resident) => Math.hypot(resident.position.x - pos.x, resident.position.y - pos.y) < 2.3);
        setNearResident((prior) => prior === (nearbyResident?.name ?? null) ? prior : nearbyResident?.name ?? null);
        const nearbyPeer = peersRef.current.find((peer) => Math.hypot(peer.position_x - pos.x, peer.position_z - pos.y) < 2.3);
        setNearPeerId((prior) => prior === (nearbyPeer?.id ?? null) ? prior : nearbyPeer?.id ?? null);
        const district = districtAt(pos);
        setDistrictName((prior) => prior === district.name ? prior : district.name);
        const ambience = world3DAmbienceAt(pos);
        setAmbientHood((prior) => prior === ambience ? prior : ambience);
        const debug = `${Math.round(pos.x)}, ${Math.round(pos.y)} · ${routeRef.current.length} steps`;
        setRouteDebug((prior) => prior === debug ? prior : debug);
      }
      if (clock.elapsedTime - lastSave > 3) { lastSave = clock.elapsedTime; savePosition(); }
    }; tick();
    return () => {
      // Next.js client navigation does not emit pagehide; keep the last street tile.
      savePosition();
      character.userData.disposed = true;
      if (characterRef.current === character) characterRef.current = null;
      cancelAnimationFrame(frame); window.removeEventListener("keydown", down); window.removeEventListener("keyup", up); window.removeEventListener("resize", resize); window.removeEventListener("pagehide", savePosition);
      renderer.domElement.removeEventListener("pointerdown", pdown); renderer.domElement.removeEventListener("pointermove", pmove);
      renderer.domElement.removeEventListener("pointerup", pup); renderer.domElement.removeEventListener("pointercancel", pup); renderer.domElement.removeEventListener("wheel", wheel);
      scene.traverse((object) => { if (object instanceof THREE.Mesh) { object.geometry.dispose(); const materials = Array.isArray(object.material) ? object.material : [object.material]; for (const material of materials) { for (const value of Object.values(material)) if (value instanceof THREE.Texture) value.dispose(); material.dispose(); } } });
      renderer.dispose(); renderer.domElement.remove();
    };
  }, [homeHood, map, places, residents]);
  useEffect(() => () => { if (activityRef.current) clearTimeout(activityRef.current.timeout); if (recoveryRef.current) clearInterval(recoveryRef.current); if (transitRef.current?.timer) clearTimeout(transitRef.current.timer); }, []);
  const nearPlace = places.find((p) => p.id === nearId);
  const nearbyMission = nearPlace && THREE_D_SHOPS.has(nearPlace.id) ? activitiesAt(nearPlace.id)[0] : undefined;
  const nearbyMissionQuote = nearbyMission ? quoteCityActivity(game.player, nearbyMission, missionNow) : null;
  const reputation = statusProgress(game.player.reputation);
  const nearPeer = game.onlinePlayers.find((peer) => peer.id === nearPeerId && peer.space_name === "dakar-city-v1");
  const ownedCars = ownedVehicles(game.player.inventory);
  const activeCar = ownedCars.find((car) => car.id === game.player.activeVehicle) ?? ownedCars[0];
  const day = game.player.firstDay;
  const questOn = questActive(day);
  const step = questOn ? FIRST_DAY_STEPS[day.step]?.id : undefined;
  const questHint: Partial<Record<NonNullable<typeof step>, string>> = {
    reveil: "Entre chez toi et prépare un encas au réfrigérateur.",
    sortie: "Utilise la porte pour retourner dans la rue.",
    travail: "Va aux Halles de Sandaga et termine la mission de Fatou.",
    achat: "Va à l’Atelier Ndeye et achète une tenue.",
    explore: "Prends le taxi ou le car rapide jusqu’aux Almadies.",
    rencontre: "Approche trois habitants différents et salue-les.",
    decore: "Achète un meuble chez Maison & Teranga, puis place-le chez toi.",
  };
  const questAction = step === "travail" ? { label: "Marché Sandaga", onClick: () => visit("sandaga-market") }
    : step === "achat" ? { label: "Atelier Ndeye", onClick: () => visit("fashion") }
    : step === "explore" ? { label: "Se déplacer", onClick: () => setTravelOpen(true) }
    : step === "decore" ? { label: "Maison & Teranga", onClick: () => visit("furniture") }
    : step === "reveil" && !homeOpen ? { label: "Rentrer chez moi", onClick: () => visit("home") }
    : undefined;
  return <>
    <div ref={rootRef} className="h-full w-full cursor-grab active:cursor-grabbing">{error && <div className="grid h-full place-items-center text-black">{error}</div>}</div>
    <World3DControls input={touchRef} disabled={shopOpenRef.current} />
    <div className="absolute right-4 top-[264px] flex max-w-[calc(100vw-2rem)] flex-wrap justify-end gap-2 sm:right-6 sm:top-32"><button aria-label={soundOff ? "Activer le son" : "Couper le son"} aria-pressed={soundOff} onClick={() => setMuted(!soundOff)} className="rounded-xl border border-white/15 bg-[#16201c]/90 px-3 py-3 text-xs font-semibold shadow-xl">{soundOff ? "🔇" : "🔊"}</button><button aria-label="Open Mango phone" onClick={() => setPhoneOpen(true)} className="rounded-xl border border-white/15 bg-[#16201c]/90 px-4 py-3 text-xs font-semibold shadow-xl">▣ Mango phone</button><button aria-expanded={voiceOpen} onClick={() => setVoiceOpen((open) => !open)} className="rounded-xl border border-white/15 bg-[#16201c]/90 px-3 py-3 text-xs font-semibold shadow-xl">🎙 Vocal</button><button onClick={() => setLuxuryOpen(true)} className="rounded-xl border border-[#dfc577]/40 bg-[#1b403a]/95 px-3 py-3 text-xs font-semibold text-[#efd184] shadow-xl">✦ La belle vie</button><CulturalEventsHud onOpenChange={setEventsOpen} /></div>
    {!venueId && !homeOpen && <div className="absolute right-4 top-[326px] z-10 sm:right-6 sm:top-48">
      <button aria-expanded={animationMenuOpen} onClick={() => setAnimationMenuOpen((open) => !open)} className="rounded-xl border border-white/15 bg-[#16201c]/90 px-4 py-3 text-xs font-semibold shadow-xl">Emotes · 1–0</button>
      {animationMenuOpen && <section aria-label="Character animations" className="mt-2 max-h-[55dvh] w-[min(92vw,360px)] overflow-y-auto rounded-xl border border-white/15 bg-[#16201c]/95 p-3 text-white shadow-xl">
        <p className="mb-2 text-xs font-semibold text-[#efc291]">Dance and celebration</p>
        <div className="grid grid-cols-2 gap-2">
          {AVATAR_EMOTES.map((id) =>
            <button key={id} onClick={() => { if (characterRef.current) triggerWorld3DAvatarAnimation(characterRef.current, id); setAnimationMenuOpen(false); }} className="rounded-lg bg-white/10 px-2 py-2 text-left text-xs hover:bg-white/20">{AVATAR_ANIMATION_LABELS[id] ?? id}</button>)}
        </div>
        <p className="mt-3 text-[11px] text-white/60">1–0 emotes. Sleep, eating, drinking and other actions come from their world interactions.</p>
      </section>}
    </div>}
    {voiceOpen && !venueId && !homeOpen && <div className="absolute right-4 top-[330px] z-10 w-[min(92vw,340px)] rounded-xl border border-white/15 bg-[#16201c]/95 p-3 text-white shadow-xl sm:right-6 sm:top-48"><div className="mb-2 flex items-center justify-between text-xs font-semibold"><span>Vocal de proximité · {districtName || "Dakar"}</span><button onClick={() => setVoiceOpen(false)} aria-label="Fermer le vocal" className="rounded-lg bg-white/10 px-2 py-1">×</button></div><VoiceRoom key={districtName} location={districtName || districtAt(positionRef.current).name} peopleHere={game.onlinePlayers.filter((peer) => peer.id !== game.supabaseId && peer.space_name === "dakar-city-v1").length + 1} /></div>}
    <aside className="absolute left-4 top-32 max-h-[40vh] w-[min(88vw,320px)] overflow-y-auto rounded-xl border border-white/15 bg-[#16201c]/85 p-3 text-xs shadow-xl backdrop-blur-md sm:left-6">
      <div className="mb-2 font-semibold text-[#efc291]">{districtName || "Dakar"} · {places.length} places · {clockLabel}</div>
      <div className="mb-2 text-[11px] text-[#8debd0]">★ {reputation.score} · {reputation.title}{reputation.next ? ` · prochain rang ${reputation.next}` : ""}</div>
      <div role="progressbar" aria-label="Progression du statut" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(reputation.progress * 100)} className="mb-3 h-1 w-full overflow-hidden rounded-full bg-white/20"><span className="block h-full bg-[#54dabb]" style={{ width: `${reputation.progress * 100}%` }} /></div>
      <div className="flex gap-2">
        <select aria-label="Destination" className="min-w-0 flex-1 rounded-lg bg-white/10 p-2 text-white" value={selectedId} onChange={(e) => setSelectedId(e.target.value)}>
          {DISTRICTS.map((d) => <optgroup key={d.id} label={d.name}>{places.filter((p) => p.id === "home" ? d.id === homeHood : d.places.some((local) => local.id === p.id)).map((p) => <option className="text-black" key={p.id} value={p.id}>{p.name}</option>)}</optgroup>)}
        </select>
        <button className="rounded-lg bg-[#dfaa73] px-3 font-semibold text-[#17211b] hover:bg-[#f3c99c]" onClick={() => visit(selectedId)}>Walk</button>
        <button className="rounded-lg bg-white/10 px-3 font-semibold hover:bg-white/20" onClick={() => setTravelOpen(true)}>Transit</button>
      </div>
      <p className="mt-2 text-white/55">{routeDebug} · WASD / arrows move · drag orbit · scroll zoom</p>
    </aside>
    {questOn && day.introSeen && step !== "fin" && <div className="absolute left-4 top-72 z-10 sm:left-6"><QuestTracker day={day} hint={questHint[step!]} action={questAction} onToggle={() => game.update((player) => player.firstDay ? { firstDay: { ...player.firstDay, minimized: !player.firstDay.minimized } } : {})} /></div>}
    {travelLabel && <div role="status" className="absolute left-1/2 top-5 -translate-x-1/2 rounded-xl bg-[#16201c]/90 px-4 py-3 text-sm font-semibold shadow-xl">{travelLabel}</div>}
    {(nearPlace || nearResident || active) && <div className="absolute bottom-36 left-1/2 w-[min(85vw,360px)] -translate-x-1/2 rounded-xl border border-white/15 bg-[#16201c]/90 p-3 text-center text-xs shadow-xl backdrop-blur-md">
      {active ? <span>{active} · in progress</span> : <>
        {nearPlace && <button className="w-full font-semibold text-[#f2c38e]" onClick={interact}>Press E · {nearPlace.id === "home" ? "Enter your home" : `${venueForPlace(nearPlace.id) ? "Enter" : nearPlace.outdoor ? "Explore" : "Activity at"} ${nearPlace.name}`}</button>}
        {nearResident && <button className="mt-2 w-full rounded-lg bg-white/10 px-3 py-2 font-semibold text-white/80 hover:bg-white/20" onClick={greetResident}>Saluer {nearResident} · +8 social</button>}
        {nearPeer && <button className="mt-2 w-full rounded-lg bg-[#537a6a] px-3 py-2 font-semibold text-white hover:bg-[#66927e]" onClick={() => setSelectedPeer(nearPeer)}>Rencontrer {nearPeer.username} · ami, chat et vocal</button>}
        {nearPlace && nearbyMission && nearbyMissionQuote && <div className="mt-2 rounded-lg bg-white/10 px-3 py-2 text-left text-white/80"><button className="w-full font-semibold text-[#8debd0] disabled:opacity-50" disabled={!nearbyMissionQuote.allowed} onClick={() => startMission(nearPlace.id)}>Do activity · {nearbyMission.title}</button><p className="mt-1 text-[11px]">{nearbyMissionQuote.reason ?? `+${nearbyMissionQuote.money} VCFA · +${nearbyMissionQuote.xp} XP · +${nearbyMissionQuote.status} statut`}</p></div>}
      </>}
    </div>}
    {!venueId && !homeOpen && !travelOpen && <NeedsStatus needs={game.player} balance={game.player.balance} inside={false} busy={!!active || phoneOpen || !!travelLabel} open={needsOpen} onToggle={() => setNeedsOpen((open) => !open)} onRecover={recoverNeed} />}
    <DailyBonus />
    {travelOpen && <div className="absolute inset-0 z-20 grid place-items-center bg-[#101a16]/65 p-3 text-white backdrop-blur-sm"><section role="dialog" aria-label="Se déplacer" aria-modal="true" className="relative max-h-[90dvh] w-[min(94vw,520px)] overflow-y-auto rounded-2xl bg-[#303e33] p-5 shadow-2xl"><button onClick={() => setTravelOpen(false)} className="absolute right-4 top-4 rounded-lg bg-white/10 px-3 py-2" aria-label="Fermer le transport">×</button><TravelMenu city={map} origin={{ x: Math.round(positionRef.current.x), y: Math.round(positionRef.current.y) }} homeHood={homeHood} here={districtAt(positionRef.current).id} ownsCar={ownsVehicle(game.player.inventory)} activeCar={activeCar} fuel={activeCar ? game.player.vehicleFuel?.[activeCar.id] ?? 100 : 0} condition={activeCar ? game.player.vehicleCondition?.[activeCar.id] ?? activeCar.condition : 0} balance={game.player.balance} busy={!!active || !!transitRef.current} walkingMultiplier={needsWalkMultiplier(game.player)} onWalk={(trip) => { const route = cityPath(map, { x: Math.round(positionRef.current.x), y: Math.round(positionRef.current.y) }, trip.target); if (!route.length && Math.hypot(positionRef.current.x - trip.target.x, positionRef.current.y - trip.target.y) > 1) { game.notify("Aucun chemin à pied vers cette destination."); return; } routeRef.current = route; if (trip.place) setSelectedId(trip.place.id); setTravelOpen(false); }} onRide={startRide} /></section></div>}
    {venueId && <World3DVenue placeId={venueId} onLeave={() => setVenueId(null)} onGoHome={() => { setVenueId(null); visit("home"); gameRef.current.notify("En route vers chez toi pour aménager."); }} onQuestEvent={emit} />}
    {homeOpen && <World3DHome onLeave={() => setHomeOpen(false)} onQuestEvent={emit} />}
    {phoneOpen && <World3DPhone onClose={() => setPhoneOpen(false)} />}
    {outdoorPlaceId && <div className="absolute inset-0 z-30 grid place-items-center bg-[#101a16]/75 p-3 backdrop-blur-sm"><section role="dialog" aria-modal="true" aria-label={`Explorer ${places.find((place) => place.id === outdoorPlaceId)?.name ?? "Dakar"}`} className="relative max-h-[90dvh] w-[min(94vw,540px)] overflow-y-auto rounded-2xl border border-white/15 bg-[#243b35] p-5 text-white shadow-2xl"><button aria-label="Fermer le lieu" onClick={() => setOutdoorPlaceId(null)} className="absolute right-4 top-4 rounded-lg bg-white/10 px-3 py-1 text-xl">×</button><h2 className="pr-9 text-xl font-semibold">{places.find((place) => place.id === outdoorPlaceId)?.name}</h2><NpcBusinessPanel placeId={outdoorPlaceId} onChallenge={(id) => { setOutdoorPlaceId(null); setChallengeId(id); }} onLuxury={() => { setOutdoorPlaceId(null); setLuxuryOpen(true); }} /><CityActivityList placeId={outdoorPlaceId} player={game.player} now={outdoorNow} busy={!!active} onStart={(activity) => { setOutdoorPlaceId(null); startMission(activity.placeId); }} /></section></div>}
    {luxuryOpen && <LuxuryHub onClose={() => setLuxuryOpen(false)} onChallenge={(id) => { setLuxuryOpen(false); setChallengeId(id); }} />}
    {challengeId && <ChallengeGame challengeId={challengeId} onClose={() => setChallengeId(null)} />}
    {selectedPeer && <div className="absolute inset-0 z-30 grid place-items-center bg-[#101a16]/75 p-3 backdrop-blur-sm"><section role="dialog" aria-modal="true" aria-label={`Rencontre avec ${selectedPeer.username}`} className="relative max-h-[90dvh] w-[min(94vw,540px)] overflow-y-auto rounded-2xl border border-white/15 bg-[#243b35] p-5 shadow-2xl"><button aria-label="Fermer la rencontre" onClick={() => setSelectedPeer(null)} className="absolute right-4 top-4 rounded-lg bg-white/10 px-3 py-1 text-xl">×</button><PlayerSocialPanel peer={game.onlinePlayers.find((peer) => peer.id === selectedPeer.id) ?? selectedPeer} me={{ username: game.player.username, skinTone: game.player.skinTone }} myId={game.supabaseId} location={districtAt(positionRef.current).name} isDemo={game.isDemo} onGreet={() => { if (characterRef.current) triggerWorld3DAvatarAnimation(characterRef.current, "wave"); game.update((player) => ({ social: Math.min(100, player.social + 8) })); emit({ type: "greeted", name: selectedPeer.username }); game.notify(`Tu as salué ${selectedPeer.username}.`); }} /></section></div>}
    {questOn && !day.introSeen && <QuestIntro name={game.player.username} onStart={() => game.update((player) => player.firstDay ? { firstDay: { ...player.firstDay, introSeen: true } } : {})} />}
    {questOn && <QuestSummary day={day} xpGained={game.player.xp - day.startXp} onContinue={() => game.update((player) => player.firstDay ? { firstDay: { ...player.firstDay, finished: true } } : {})} />}
  </>;
}
