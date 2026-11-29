"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import * as THREE from "three";
import { useGame } from "@/components/game-provider";
import { HomeEditor } from "@/components/isometric/home-editor";
import { World3DControls, type MovementInput } from "@/components/world-3d-controls";
import { HOME_OBJECTS } from "@/lib/home-objects";
import { DECOR, footprint, savedLayout, type FurniturePlacement } from "@/lib/home-layout";
import { district, resolveNeighborhood, type Point } from "@/lib/isometric-world";
import { heartbeat } from "@/lib/multiplayer";
import { home3DBlocked, home3DBuiltIns, home3DCanMove, home3DFurnitureApproach, home3DPath, home3DPlan } from "@/lib/home-3d-plan";
import { homeTheme, mansionTheme } from "@/lib/home-theme";
import { homeFloorVisual } from "@/lib/world-3d-home-floor";
import { luxuryItem } from "@/lib/luxury";
import { homeRecoveryAmount } from "@/lib/home-recovery";
import { createDakarTestPlayerAvatar, createWorld3DPlayerAvatar, poseWorld3DAvatar, syncWorld3DAvatar, triggerWorld3DAvatarAnimation, holdWorld3DAvatarPosture, standWorld3DAvatarUp, world3DAvatarLocked, world3DAvatarRunning, world3DAvatarState } from "@/lib/world-3d-avatar";
import { AVATAR_EMOTES } from "@/lib/world-3d-animation-catalog";
import { actionPresentation, type ActionSound } from "@/lib/action-presentation";
import { footstep, startActionSound } from "@/lib/sound";
import { advanceWorld3DRoute, world3DFrameSeconds, world3DWalkStep } from "@/lib/world-3d-motion";
import { eligibleForMealAid, needsWalkMultiplier } from "@/lib/needs-effects";
import type { QuestEvent } from "@/lib/first-day";
import { createDakarMaterials } from "@/lib/dakar-materials";

import { batchHomeSurfaces, disposeHomeSurfaces } from '@/lib/home-render-batching';
import { addHomeRoomArt } from '@/lib/home-room-art';
import { createDakarFurniture } from '@/lib/dakar-furniture-art';
import {alignSleepingAvatar,BED_ASSET} from '@/lib/bed-furniture';
import { home3DPlacementError, home3DSavedLayout } from '@/lib/home-3d-furnishing';

type HomeEffect = "sleep" | "nap" | "prepare" | "eat" | "drink" | "wash" | "sit" | "relax" | "watch" | "light";
type HomeTarget = { id: string; objectId: string; name: string; stand: Point; cost: number; gain: number; effect: HomeEffect; durationMs?: number; requiresMeal?: boolean };

type FurnitureMotion = { from: THREE.Vector3; to: THREE.Vector3; fromYaw: number; toYaw: number; startedAt: number; phase: "enter" | "hold" | "exit"; posture: "sleep" | "sit"; sleepSurface?:number };
const [BED, FRIDGE, SHOWER] = HOME_OBJECTS;
const FIXED: HomeTarget[] = [
  { id: "bed-sleep", objectId: "bed", name: "Dormir", stand: BED.stand, cost: 0, gain: BED.gain, effect: "sleep" },
  { id: "bed-nap", objectId: "bed", name: "Faire une sieste", stand: BED.stand, cost: 0, gain: 14, effect: "nap", durationMs: 2500 },
  { id: "fridge-prepare", objectId: "fridge", name: "Préparer un repas", stand: FRIDGE.stand, cost: FRIDGE.cost, gain: 0, effect: "prepare", durationMs: 2500 },
  { id: "fridge-drink", objectId: "fridge", name: "Acheter et boire un jus", stand: FRIDGE.stand, cost: 250, gain: 10, effect: "drink" },
  { id: "shower-wash", objectId: "shower", name: "Prendre une douche", stand: SHOWER.stand, cost: 0, gain: SHOWER.gain, effect: "wash" },
];
const bx = (parent: THREE.Object3D, w: number, h: number, d: number, x: number, y: number, z: number, color: THREE.ColorRepresentation) => {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), new THREE.MeshStandardMaterial({ color, roughness: 0.85 }));
  mesh.position.set(x, y, z); mesh.castShadow = true; mesh.receiveShadow = true; parent.add(mesh); return mesh;
};

export function World3DHome({ onLeave, onQuestEvent, houseName, dayNote, dakarTestPlayer = false }: { onLeave: () => void; onQuestEvent: (event: QuestEvent) => void; houseName?: string; dayNote?: string; dakarTestPlayer?: boolean }) {
  const root = useRef<HTMLDivElement>(null);
  const game = useGame(); const gameRef = useRef(game); gameRef.current = game;
  const parsedSaved = useMemo(() => savedLayout(game.player.homeLayout, game.player.inventory), [game.player.homeLayout, game.player.inventory]);
  const [draft, setDraft] = useState<FurniturePlacement[] | null>(null);
  const [candidate, setCandidate] = useState<FurniturePlacement | null>(null);

  const mansion = game.player.luxury?.mansion ? luxuryItem(game.player.luxury.mansion) : undefined;
  const floors = 1;
  const floor = 0;
  const rooms = useMemo(() => home3DPlan(game.player.home, mansion ? floors : 0), [game.player.home, mansion, floors]);
  const theme = useMemo(() => mansion ? mansionTheme(floor) : homeTheme(game.player.home), [mansion, floor, game.player.home]);
  const visual = homeFloorVisual(false, 0);
  const saved = useMemo(()=>home3DSavedLayout(parsedSaved,rooms),[parsedSaved,rooms]);
  const layout = draft ?? saved;
  const [followCharacter,setFollowCharacter]=useState(false),[wallsRaised,setWallsRaised]=useState(false);
  const cameraControl=useRef({follow:false,walls:false,reset:0});cameraControl.current.follow=followCharacter;cameraControl.current.walls=wallsRaised;
  const [mealReady, setMealReady] = useState(false);
  const [selectedObject, setSelectedObject] = useState<string | null>(null);
  const [menuAnchor, setMenuAnchor] = useState<{ x: number; y: number } | null>(null);
  const targets = useMemo<HomeTarget[]>(() => [
    ...FIXED.filter(target=>target.objectId!=="fridge"),
    ...home3DBuiltIns(rooms).flatMap((item, index): HomeTarget[] => {
      const objectId = `built-in-${index}`;
      const stand = { x: item.x - 1, y: item.y };
      if (item.kind === "bed") return [
        { id: `${objectId}-sleep`, objectId, name: "Dormir", stand, cost: 0, gain: 35, effect: "sleep" },
        { id: `${objectId}-nap`, objectId, name: "Faire une sieste", stand, cost: 0, gain: 14, effect: "nap", durationMs: 2500 },
      ];
      if (item.kind === "table") return [
        { id: `${objectId}-sit`, objectId, name: "S’asseoir", stand, cost: 0, gain: 0, effect: "sit", durationMs: 1000 },
        { id: `${objectId}-eat`, objectId, name: "Manger le repas préparé", stand, cost: 0, gain: 30, effect: "eat", requiresMeal: true },
      ];
      if (item.kind === "sofa") return [
        { id: `${objectId}-sit`, objectId, name: "S’asseoir", stand, cost: 0, gain: 0, effect: "sit", durationMs: 1000 },
        { id: `${objectId}-relax`, objectId, name: "Se détendre", stand, cost: 0, gain: 25, effect: "relax" },
        ...(layout.some((piece) => piece.id === "iso-tv" && Math.hypot(piece.x - item.x, piece.y - item.y) <= 5) ? [{ id: `${objectId}-watch`, objectId, name: "Regarder la télé", stand, cost: 0, gain: 20, effect: "watch" as const }] : []),
      ];
      return [];
    }),
    ...layout.flatMap((item): HomeTarget[] => {
      const spec = DECOR.find((d) => d.id === item.id);
      const rect = footprint(item);
      if (!spec) return [];
      const stand = { x: Math.min(8, rect.x + rect.w), y: Math.min(8, rect.y + Math.floor(rect.d / 2)) };
      const base = { objectId: item.id, stand, cost: 0 };
      if (item.id === "iso-sofa" || item.id === "iso-chair") return [
        { ...base, id: `${item.id}-sit`, name: "S’asseoir", gain: 0, effect: "sit" as const, durationMs: 1000 },
        { ...base, id: `${item.id}-relax`, name: "Se détendre", gain: 25, effect: "relax" as const },
        ...(layout.some((piece) => piece.id === "iso-tv" && Math.hypot(piece.x - item.x, piece.y - item.y) <= 5) ? [{ ...base, id: `${item.id}-watch`, name: "Regarder la télé", gain: 20, effect: "watch" as const }] : []),
      ];
      if (item.id === "iso-table") return [
        { ...base, id: "iso-table-sit", name: "S’asseoir à table", gain: 0, effect: "sit" as const, durationMs: 1000 },
        { ...base, id: "iso-table-eat", name: "Manger le repas préparé", gain: 30, effect: "eat" as const, requiresMeal: true },
      ];
      return item.id === "iso-lamp" ? [{ ...base, id: item.id, name: "Allumer / éteindre", gain: 0, effect: "light" as const }] : [];
    }),
  ], [layout, rooms]);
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
  const [postureActive, setPostureActive] = useState(false);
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
    if (lampGlow.current) lampGlow.current.intensity = lampOn ? 0.85 : 0;
  }, [lampOn, layout]);
  const editorPosition = { x: Math.min(9, Math.round(posRef.current.x)), y: Math.min(9, Math.round(posRef.current.y)) };
  const placementIssue = candidate && draft ? home3DPlacementError(draft, candidate, rooms, editorPosition) : null;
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
  const sleepTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const furnitureMotion = useRef<FurnitureMotion | null>(null);
  const avatarRef = useRef<THREE.Group | null>(null);
  const standUp = () => {
    const avatar = avatarRef.current;
    if (avatar) standWorld3DAvatarUp(avatar);
    if (sleepTimer.current) { clearTimeout(sleepTimer.current); sleepTimer.current = null; }
    const motion = furnitureMotion.current;
    if (motion) furnitureMotion.current = {
      from: motion.to.clone(), to: new THREE.Vector3(posRef.current.x - 5, 0, posRef.current.y - 5),
      fromYaw: motion.toYaw, toYaw: motion.fromYaw, startedAt: performance.now(), phase: "exit", posture: motion.posture,
    };
    setPostureActive(false);
    setStatus("Tu es debout.");
  };
  const startAction = (target: HomeTarget) => {
    if (busy || actionTimer.current) return;
    if (target.requiresMeal && !mealReady) { setStatus("Prépare d’abord un repas au réfrigérateur."); return; }
    const placed = layout.find((item) => item.id === target.objectId);
    const builtInIndex = target.objectId.startsWith("built-in-") ? Number(target.objectId.slice(9)) : -1;
    const object = placed ? footprint(placed) : home3DBuiltIns(rooms)[builtInIndex] ?? HOME_OBJECTS.find((item) => item.id === target.objectId);
    if (object && avatarRef.current) {
      const dx = object.x + object.w / 2 - posRef.current.x;
      const dz = object.y + object.d / 2 - posRef.current.y;
      avatarRef.current.rotation.y = Math.atan2(dx, dz);
    }
    if (target.effect === "light") {
      if (target.id === "iso-lamp") {
        gameRef.current.update((player) => ({ homeLights: { ...player.homeLights, [target.id]: !player.homeLights?.[target.id] } }));
        setStatus("Lampe allumée ou éteinte.");
      } else setStatus("Une belle touche pour ton chez-toi.");
      return;
    }
    const current = gameRef.current;
    const cost = target.effect === "prepare" && eligibleForMealAid(current.player, current.player.balance) ? 0 : target.cost;
    if (cost && current.player.balance < cost) { current.notify("Pas assez de VCFA pour cet encas."); return; }
    if (cost && !current.spend(cost)) return;
    setBusy(target.name);
    if (["sleep", "nap", "sit", "relax", "watch"].includes(target.effect) && avatarRef.current && object) {
      const avatar = avatarRef.current;
      const sleeping = target.effect === "sleep" || target.effect === "nap";
      const table = target.objectId.includes("table") || ("kind" in object && object.kind === "table");
      const tableSide = object.y + object.d + 1 < 10 ? 1 : -1;
      const isMainBed = target.objectId === "bed";
      const destination = new THREE.Vector3(object.x + object.w / 2 - 5, sleeping ? (isMainBed ? 0.8 : 0.67) : 0,
        object.y + object.d / 2 - 5 + (sleeping ? -(isMainBed ? 0.55 : 0.1) : table ? tableSide * (object.d / 2 + 0.5) : 0));
      furnitureMotion.current = {
        from: new THREE.Vector3(posRef.current.x - 5, 0, posRef.current.y - 5), to: destination,
        fromYaw: avatar.rotation.y, toYaw: sleeping ? -Math.PI / 2 : target.objectId==='built-in-0' ? -Math.PI/2 : table && tableSide > 0 ? Math.PI : 0, startedAt: performance.now(), phase: "enter", posture: sleeping ? "sleep" : "sit", sleepSurface: sleeping ? (isMainBed ? BED_ASSET.sleepSurface : .72) : undefined,
      };
      if (sleepTimer.current) clearTimeout(sleepTimer.current);
      sleepTimer.current = setTimeout(() => {
        if (avatarRef.current === avatar) holdWorld3DAvatarPosture(avatar, sleeping ? "sleep" : "sit");
        if (furnitureMotion.current?.phase === "enter") furnitureMotion.current.phase = "hold";
        sleepTimer.current = null;
      }, 550);
      setPostureActive(true);
    }
    setActionSound(target.effect === "prepare" ? "kitchen" : target.effect === "nap" ? "sleep" : target.effect === "sit" || target.effect === "watch" ? "relax" : actionPresentation(target.effect, undefined, target.objectId).sound);
    const started = Date.now();
    const luxury = current.player.luxury;
    const total = homeRecoveryAmount(target.gain, luxury);
    let credited = 0;
    const tick = () => {
      const progress = Math.min(1, (Date.now() - started) / (target.durationMs ?? 5000));
      const next = homeRecoveryAmount(target.gain, luxury, progress);
      const gain = next - credited;
      if (gain > 0) {
        credited = next;
        gameRef.current.update((player) => target.effect === "sleep" || target.effect === "nap" ? { energy: Math.min(100, player.energy + gain) }
          : target.effect === "eat" || target.effect === "drink" ? { hunger: Math.min(100, player.hunger + gain) }
          : target.effect === "wash" ? { hygiene: Math.min(100, player.hygiene + gain) }
          : { fun: Math.min(100, player.fun + gain) });
      }
      if (progress < 1) return;
      if (actionTimer.current) clearInterval(actionTimer.current);
      actionTimer.current = null;
      if (target.effect === "prepare") setMealReady(true);
      if (target.effect === "eat") setMealReady(false);
      gameRef.current.notify(target.effect === "prepare" ? "Repas prêt. Va à la table pour manger." : target.gain ? `${target.name} · +${total} ${target.effect === "sleep" || target.effect === "nap" ? "énergie" : target.effect === "eat" || target.effect === "drink" ? "faim" : target.effect === "wash" ? "hygiène" : "humeur"}` : target.name);
      if (target.effect === "eat") onQuestEvent({ type: "ate", atHome: true });
      setBusy(""); setActionSound(null); setStatus(["sleep", "nap", "sit", "relax", "watch"].includes(target.effect) ? `${target.name} terminé. Lève-toi pour continuer.` : target.effect === "prepare" ? "Repas prêt : touche la table pour manger." : `${target.name} terminé.`);
    };
    actionTimer.current = setInterval(tick, 200);
  };
  const choose = (target: HomeTarget) => {
    if (busy || postureActive) return;
    const obstacles = layout.map(footprint);
    const from = { ...posRef.current };
    const furniture = layout.find((item) => item.id === target.objectId);
    const builtInIndex = target.objectId.startsWith("built-in-") ? Number(target.objectId.slice(9)) : -1;
    const builtIn = home3DBuiltIns(rooms)[builtInIndex];
    const approach = furniture || builtIn ? home3DFurnitureApproach(from, furniture ? footprint(furniture) : builtIn, rooms, obstacles) : null;
    const stand = furniture || builtIn ? approach?.stand : target.stand;
    if (!stand) { setStatus("Passage bloqué vers cet objet."); return; }
    const route = approach?.path ?? home3DPath(from, stand, rooms, obstacles);
    if (!route.length && Math.hypot(posRef.current.x - stand.x, posRef.current.y - stand.y) > 0.6) { setStatus("Passage bloqué vers cet objet."); return; }
    setSelectedObject(null); setMenuAnchor(null); routeRef.current = route; pendingRef.current = target; setStatus(`Vers ${target.name}…`);
    if (!route.length) { pendingRef.current = null; startAction(target); }
  };
  const actionRef = useRef(startAction); actionRef.current = startAction;
  useEffect(() => {
    const mount = root.current; if (!mount) return;
    let renderer: THREE.WebGLRenderer;
    try { renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" }); }
    catch { setError("WebGL unavailable."); return; }
    const highQuality=localStorage.getItem('dakarlife-graphics-quality')==='high';
    renderer.setPixelRatio(Math.min(devicePixelRatio,highQuality?1.5:1)); renderer.setSize(mount.clientWidth, mount.clientHeight);
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;renderer.shadowMap.autoUpdate=false; renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.05; mount.appendChild(renderer.domElement);
    const scene = new THREE.Scene(); scene.background = new THREE.Color(0xc8bb9e);
    const materialLibrary = createDakarMaterials({surfaces:['plaster'],grass:false});
    scene.add(new THREE.HemisphereLight(0xf0f1e8, 0x756b5b, 1.55));
    const sun = new THREE.DirectionalLight(0xffe8cd, 2.4); sun.position.set(-5, 12, 9); sun.castShadow = true;
    sun.shadow.mapSize.set(highQuality?2048:1024, highQuality?2048:1024); sun.shadow.camera.left=-16; sun.shadow.camera.right=16; sun.shadow.camera.top=16; sun.shadow.camera.bottom=-16; sun.shadow.camera.far=45; sun.shadow.normalBias=.025; sun.shadow.bias=-.00015; scene.add(sun);
    const ceilingGlow = new THREE.PointLight(0xffd6a1, 1.25, 11, 2);
    ceilingGlow.position.set(0, 2.35, 0); scene.add(ceilingGlow);
    const camera = new THREE.PerspectiveCamera(40, 1, 0.1, 100);
    const pickMeshes: THREE.Mesh[] = [];
    const pickable = (mesh: THREE.Mesh, id: string) => { mesh.userData.homeObjectId = id; pickMeshes.push(mesh); return mesh; };
    const art=addHomeRoomArt(scene,materialLibrary,rooms,theme);pickMeshes.push(...art.pickMeshes);
    for(const item of layout){
      const rect=footprint(item),x=rect.x+rect.w/2-5,z=rect.y+rect.d/2-5;
      const ids:Record<string,string>={'iso-sofa':'teranga-family-sofa','iso-table':'square-apartment-dining-table','iso-chair':'everyday-timber-desk-chair','iso-plant':'living-room-rubber-plant','iso-lamp':'cotton-shade-floor-lamp','iso-tv':'teranga-media-sideboard'};
      const group=createDakarFurniture(ids[item.id],materialLibrary);group.rotation.y=item.rotation*Math.PI/2+(item.id==='iso-sofa'?Math.PI/2:0);
      const size=new THREE.Box3().setFromObject(group).getSize(new THREE.Vector3());group.scale.setScalar(Math.min(1,(rect.w-.12)/size.x,(rect.d-.12)/size.z));group.position.set(x,0,z);scene.add(group);
      group.traverse(o=>{if(o instanceof THREE.Mesh)pickable(o,item.id);});
      if(item.id==='iso-tv'){pickable(bx(scene,1.1,.68,.06,x,.95,z,0x263a3d),item.id);}
      if(item.id==='iso-lamp'){
        const glow=new THREE.PointLight(0xffc77b,gameRef.current.player.homeLights?.['iso-lamp']?.85:0,4,2);glow.position.set(x,1.45,z);scene.add(glow);lampGlow.current=glow;
      }
    }
    pickMeshes.splice(0,pickMeshes.length,...batchHomeSurfaces(scene));
    const preview = new THREE.Mesh(new THREE.BoxGeometry(1, 0.3, 1), new THREE.MeshBasicMaterial({ color: 0x55bd82, transparent: true, opacity: 0.5, depthWrite: false }));
    preview.visible = false; preview.renderOrder = 3; scene.add(preview); candidateMesh.current = preview;
    const avatar = (dakarTestPlayer ? createDakarTestPlayerAvatar : createWorld3DPlayerAvatar)(gameRef.current.player, () => gameRef.current.notify("Le personnage 3D n’a pas pu charger.")); scene.add(avatar); avatarRef.current = avatar;
    let yaw = 0.25, pitch = 0.98, distance = mount.clientWidth/mount.clientHeight < .8 ? 48 : 23, dragging = false, px = 0, py = 0, downX = 0, downY = 0, moved = false;
    const focus=new THREE.Vector3(0,.25,0),desiredFocus=new THREE.Vector3(),offset=new THREE.Vector3();let resetVersion=cameraControl.current.reset;
    const pointers = new Map<number, { x: number; y: number }>();
    let pinching = false, pinchDistance = 0;
    const raycaster = new THREE.Raycaster();
    const keys = new Set<string>();
    const down = (e: KeyboardEvent) => {
      if (editorRef.current || actionTimer.current) return;
      const k = e.key.toLowerCase();
      if (!e.repeat && k === "v") { triggerWorld3DAvatarAnimation(avatar, "victory"); keys.clear(); routeRef.current = []; return; }
      if (!e.repeat && /^[0-9]$/.test(k)) { triggerWorld3DAvatarAnimation(avatar, AVATAR_EMOTES[k === "0" ? 9 : Number(k) - 1]); keys.clear(); routeRef.current = []; return; }
      if (!e.repeat && (k === "e" || k === "escape") && world3DAvatarLocked(avatar) && !actionTimer.current) { standUp(); return; }
      if (world3DAvatarLocked(avatar)) return;
      if (["arrowup", "arrowdown", "arrowleft", "arrowright"].includes(k)) e.preventDefault();
      keys.add(k);
    };
    const up = (e: KeyboardEvent) => keys.delete(e.key.toLowerCase());
    renderer.domElement.style.touchAction = "none";
    const pdown = (e: PointerEvent) => {
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      renderer.domElement.setPointerCapture(e.pointerId);
      if (pointers.size === 1) { dragging = true; moved = false; px = downX = e.clientX; py = downY = e.clientY; }
      else { pinching = true; moved = true; const [a, b] = [...pointers.values()]; pinchDistance = Math.hypot(a.x - b.x, a.y - b.y); }
    };
    const pmove = (e: PointerEvent) => {
      if (!pointers.has(e.pointerId)) return;
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pointers.size >= 2) {
        const [a, b] = [...pointers.values()];
        const nextPinch = Math.hypot(a.x - b.x, a.y - b.y);
        if (pinchDistance > 0 && nextPinch > 0) distance = THREE.MathUtils.clamp(distance * pinchDistance / nextPinch, 7, 55);
        pinchDistance = nextPinch;
        return;
      }
      if (!dragging || pinching) return;
      if (Math.hypot(e.clientX - downX, e.clientY - downY) > 6) moved = true;
      if (moved) { yaw -= (e.clientX - px) * 0.006; pitch = THREE.MathUtils.clamp(pitch + (e.clientY - py) * 0.004, 0.6, 1.3); }
      px = e.clientX; py = e.clientY;
    };
    const pup = (e: PointerEvent) => {
      if (!pointers.has(e.pointerId)) return;
      const wasPinching = pinching;
      pointers.delete(e.pointerId);
      dragging = false;
      if (pointers.size === 1) {
        const remaining = [...pointers.values()][0];
        px = downX = remaining.x; py = downY = remaining.y; dragging = true; moved = true; pinching = false;
      } else pinching = false;
      if (wasPinching || moved || e.type === "pointercancel" || e.button !== 0 || editorRef.current || actionTimer.current) return;
      const rect = renderer.domElement.getBoundingClientRect();
      raycaster.setFromCamera(new THREE.Vector2(((e.clientX - rect.left) / rect.width) * 2 - 1, -((e.clientY - rect.top) / rect.height) * 2 + 1), camera);
      const hit = raycaster.intersectObjects(pickMeshes, false)[0];
      const id = hit?.object.userData.homeObjectId as string | undefined;
      if (id) { setSelectedObject(id); setMenuAnchor({ x: e.clientX, y: e.clientY }); }
      else {
        setSelectedObject(null);setMenuAnchor(null);
        const point=new THREE.Vector3();if(raycaster.ray.intersectPlane(new THREE.Plane(new THREE.Vector3(0,1,0),0),point)){
          const to={x:Math.round(point.x+5),y:Math.round(point.z+5)};const route=home3DPath(posRef.current,to,rooms,layout.map(footprint));
          if(route.length){routeRef.current=route;pendingRef.current=null;setStatus('En route…');}
        }
      }
    };
    const wheel = (e: WheelEvent) => { e.preventDefault(); distance = THREE.MathUtils.clamp(distance + e.deltaY * 0.014, 7, 55); };
    const resize = () => { camera.aspect = mount.clientWidth / Math.max(1, mount.clientHeight); camera.updateProjectionMatrix(); renderer.setSize(mount.clientWidth, mount.clientHeight); };
    window.addEventListener("keydown", down); window.addEventListener("keyup", up); window.addEventListener("resize", resize);
    renderer.domElement.addEventListener("pointerdown", pdown); renderer.domElement.addEventListener("pointermove", pmove); renderer.domElement.addEventListener("pointerup", pup); renderer.domElement.addEventListener("pointercancel", pup); renderer.domElement.addEventListener("wheel", wheel, { passive: false }); resize();
    const clock = new THREE.Clock(); let frame = 0, stepDistance = 0,lastShadow=0,lastRig:unknown;
    const obstacles=layout.map(footprint);
    const suspendInput=()=>{keys.clear();touchRef.current={x:0,y:0};clock.getDelta();};
    window.addEventListener('blur',suspendInput);document.addEventListener('visibilitychange',suspendInput);
    const tick = () => {
      frame = requestAnimationFrame(tick); const dt = world3DFrameSeconds(clock.getDelta()); const p = posRef.current;if(document.hidden){keys.clear();touchRef.current={x:0,y:0};return;}
      const beforeX = p.x, beforeY = p.y;
      syncWorld3DAvatar(avatar, gameRef.current.player);
      const avatarLocked = world3DAvatarLocked(avatar);
      if (avatarLocked) { keys.clear(); routeRef.current = []; }
      const ix = avatarLocked ? 0 : THREE.MathUtils.clamp(Number(keys.has("d") || keys.has("arrowright")) - Number(keys.has("a") || keys.has("arrowleft")) + touchRef.current.x, -1, 1);
      const iz = avatarLocked ? 0 : THREE.MathUtils.clamp(Number(keys.has("s") || keys.has("arrowdown")) - Number(keys.has("w") || keys.has("arrowup")) + touchRef.current.y, -1, 1);
      let vx = 0, vz = 0;
      if (editorRef.current || actionTimer.current) { keys.clear(); touchRef.current = { x: 0, y: 0 }; }
      if (!editorRef.current && !actionTimer.current && (ix || iz)) { routeRef.current = []; pendingRef.current = null; vx = Math.cos(yaw) * ix + Math.sin(yaw) * iz; vz = -Math.sin(yaw) * ix + Math.cos(yaw) * iz; const len = Math.hypot(vx, vz); vx /= len; vz /= len; }
      else if (!editorRef.current && !actionTimer.current && routeRef.current.length) { const heading = advanceWorld3DRoute(p, routeRef.current, dt, (world3DAvatarRunning(avatar) ? 5.7 : 3.8) * needsWalkMultiplier(gameRef.current.player)); if (heading.x || heading.y) avatar.rotation.y = Math.atan2(heading.x, heading.y); }
      if (!editorRef.current && !actionTimer.current && (ix || iz)) {
        const step = world3DWalkStep(dt, (world3DAvatarRunning(avatar) ? 5.7 : 3.8) * needsWalkMultiplier(gameRef.current.player));
        if (home3DCanMove(p, {x:p.x+vx*step,y:p.y}, rooms, obstacles)) p.x += vx * step;
        if (home3DCanMove(p, {x:p.x,y:p.y+vz*step}, rooms, obstacles)) p.y += vz * step;
        avatar.rotation.y = Math.atan2(vx, vz);
      }
      const walked = Math.hypot(p.x - beforeX, p.y - beforeY);
      poseWorld3DAvatar(avatar, walked > 0.003, actionSoundRef.current, clock.elapsedTime);
      stepDistance += walked;
      if (stepDistance >= 1.1) { footstep(); stepDistance %= 1.1; }
      if (!routeRef.current.length && pendingRef.current) { const target = pendingRef.current; pendingRef.current = null; actionRef.current(target); }
      avatar.position.set(p.x - 5, 0, p.y - 5);
      const motion = furnitureMotion.current;
      if (motion) {
        if (motion.phase === "hold") { avatar.position.copy(motion.to); avatar.rotation.y = motion.toYaw; }
        else {
          const t = THREE.MathUtils.clamp((performance.now() - motion.startedAt) / 550, 0, 1);
          const eased = t * t * (3 - 2 * t);
          avatar.position.lerpVectors(motion.from, motion.to, eased);
          avatar.position.y += Math.sin(Math.PI * t) * (motion.posture === "sleep" ? 0.22 : 0.06);
          avatar.rotation.y = THREE.MathUtils.lerp(motion.fromYaw, motion.toYaw, eased);
          if (t >= 1 && motion.phase === "exit") furnitureMotion.current = null;
        }
      }
      if(motion?.phase==='hold' && motion.posture==='sleep' && avatar.userData.playerRig?.vertex && world3DAvatarState(avatar)==='sleep') alignSleepingAvatar(avatar,motion.sleepSurface);
      if(resetVersion!==cameraControl.current.reset){yaw=.25;pitch=.98;distance=mount.clientWidth/mount.clientHeight<.8?48:23;resetVersion=cameraControl.current.reset;}
      desiredFocus.set(0,.25,1);if(cameraControl.current.follow)desiredFocus.copy(avatar.position);if(cameraControl.current.follow)desiredFocus.y+=.8;
      focus.lerp(desiredFocus,1-Math.exp(-5*Math.min(dt,.1)));
      offset.set(Math.sin(yaw)*Math.cos(pitch),Math.sin(pitch),Math.cos(yaw)*Math.cos(pitch)).multiplyScalar(distance);
      camera.position.copy(focus).add(offset);camera.lookAt(focus);
      let wallChanged=false;
      for(const wall of art.walls){
        const far=wall.exterior&&((wall.y<0&&camera.position.z>0)||(wall.x<0&&camera.position.x>0)||(wall.x>9&&camera.position.x<0)||(wall.y>9&&camera.position.z<0));
        const h=cameraControl.current.walls||far?wall.fullHeight:.62;if(wall.mesh.position.y!==h/2){wallChanged=true;wall.mesh.scale.y=h/wall.fullHeight;wall.mesh.position.y=h/2;}
      }
      const now=performance.now();
      const shadowInterval=walked>.003||motion?.phase==='enter'||motion?.phase==='exit'?33:125;
      if(highQuality||wallChanged||lastRig!==avatar.userData.playerRig||now-lastShadow>=shadowInterval){renderer.shadowMap.needsUpdate=true;lastShadow=now;lastRig=avatar.userData.playerRig;}
      renderer.render(scene, camera);
    }; tick();
    const debug=window as typeof window&{__dakarHome?:unknown};
    if(process.env.NODE_ENV!=='production'||new URLSearchParams(location.search).get('inspect')==='1')debug.__dakarHome={
      diagnostics:()=>({ready:!!avatar.userData.playerRig,position:{...posRef.current},rooms:rooms.map(r=>({...r})),walls:art.walls.length,decor:art.decorCount,roof:false,floor:0,follow:cameraControl.current.follow,wallHeight:cameraControl.current.walls?2.5:.62,drawCalls:renderer.info.render.calls,triangles:renderer.info.render.triangles,textureFailures:materialLibrary.failures,route:routeRef.current.length}),
      goTo:(to:Point)=>{routeRef.current=home3DPath(posRef.current,to,rooms,layout.map(footprint));pendingRef.current=null;return routeRef.current.length;},
      project:(point:Point)=>{const p=new THREE.Vector3(point.x-5,.02,point.y-5).project(camera);const r=renderer.domElement.getBoundingClientRect();return {x:r.left+(p.x+1)*r.width/2,y:r.top+(1-p.y)*r.height/2};},
    };
    return () => { avatar.userData.disposed = true; delete debug.__dakarHome; window.removeEventListener('blur',suspendInput);document.removeEventListener('visibilitychange',suspendInput);cancelAnimationFrame(frame); candidateMesh.current = null; if (sleepTimer.current) clearTimeout(sleepTimer.current); furnitureMotion.current = null; lampShade.current = null; lampGlow.current = null; window.removeEventListener("keydown", down); window.removeEventListener("keyup", up); window.removeEventListener("resize", resize); renderer.domElement.removeEventListener("pointerdown", pdown); renderer.domElement.removeEventListener("pointermove", pmove); renderer.domElement.removeEventListener("pointerup", pup); renderer.domElement.removeEventListener("pointercancel", pup); renderer.domElement.removeEventListener("wheel", wheel); disposeHomeSurfaces(scene,avatar); materialLibrary.dispose(); renderer.dispose(); renderer.domElement.remove(); };
  }, [layout, rooms, theme.floorColors, theme.grout, theme.skirting, theme.wall, visual.wallHeight, visual.furniture, visual.upholstery]);
  useEffect(() => () => { if (actionTimer.current) clearInterval(actionTimer.current); }, []);
  return <div className="absolute inset-0 z-20 bg-[#c8bb9e] text-white">
    <div ref={root} className="h-full w-full cursor-grab active:cursor-grabbing">{error}</div>
    <World3DControls input={touchRef} disabled={editorOpen || !!busy} className="bottom-40" />
    <div className="pointer-events-none absolute left-3 top-3 max-w-[170px] rounded-xl sm:max-w-none border border-white/15 bg-[#16201c]/85 px-4 py-3 shadow-xl backdrop-blur-md">
      <p className="text-[10px] uppercase tracking-[.2em] text-[#e7bd8d]">Home · roofless view</p>
      <h2 className="text-sm font-semibold sm:text-lg">{houseName ?? mansion?.name ?? game.player.home}</h2>
      <p className="text-xs text-white/65">{visual.name} · {rooms.length} espaces · {theme.floor}{floors > 1 ? ` · Étage ${floor + 1}/${floors}` : ""}</p>

      <p className="text-xs text-white/65">Faim {game.player.hunger} · Énergie {game.player.energy} · Hygiène {game.player.hygiene}</p>
    </div>
    <div className="absolute left-3 right-3 top-28 flex flex-wrap gap-2 sm:left-auto sm:top-4 sm:right-48">
      <button data-testid="home-camera-follow" aria-pressed={followCharacter} onClick={()=>setFollowCharacter(v=>!v)} className="rounded-lg bg-[#16201c]/90 px-3 py-2 text-xs">{followCharacter?'Following':'Whole home'}</button>
      <button data-testid="home-walls" aria-pressed={wallsRaised} onClick={()=>setWallsRaised(v=>!v)} className="rounded-lg bg-[#16201c]/90 px-3 py-2 text-xs">{wallsRaised?'Walls up':'Walls cut away'}</button>
      <button onClick={()=>{setFollowCharacter(false);cameraControl.current.reset++;}} className="rounded-lg bg-[#16201c]/90 px-3 py-2 text-xs">Reset view</button>
    </div>
    <button onClick={() => { onQuestEvent({ type: "went-outside" }); onLeave(); }} disabled={!!busy || editorOpen || postureActive} className="absolute right-3 top-3 rounded-xl bg-[#16201c]/90 px-4 py-3 text-xs font-semibold shadow-xl disabled:opacity-50">Return to street ↗</button>
    <div className="absolute bottom-4 left-1/2 w-[min(94vw,720px)] -translate-x-1/2 rounded-xl border border-white/15 bg-[#16201c]/90 p-3 shadow-xl backdrop-blur-md">
      {dayNote && <p role="status" className="mb-2 text-sm text-[#f4d8a5]">{dayNote}</p>}
      <div className="mb-2 flex items-center justify-between gap-3"><span className="text-xs text-white/65">Mobilier de base · {layout.length} ajouts</span>{postureActive && <button disabled={!!busy} onClick={standUp} className="rounded-lg bg-[#e6b979] px-3 py-2 text-xs font-semibold text-[#18231d] disabled:opacity-50">Se lever · E</button>}<button disabled={!!busy || editorOpen || postureActive} onClick={() => { routeRef.current = []; pendingRef.current = null; setDraft(saved.map((item) => ({ ...item }))); setCandidate(null); }} className="rounded-lg bg-[#e6b979] px-3 py-2 text-xs font-semibold text-[#18231d] disabled:opacity-50">Aménager ma maison</button></div>
      <div className="flex gap-2 overflow-x-auto pb-1">
        {targets.filter((target, index, all) => all.findIndex((candidate) => candidate.objectId === target.objectId) === index).map((target) => <button key={target.objectId} disabled={!!busy || editorOpen || postureActive} onClick={(event) => { const rect = event.currentTarget.getBoundingClientRect(); setMenuAnchor({ x: rect.left + rect.width / 2, y: rect.top }); setSelectedObject(target.objectId); }} className="min-w-24 rounded-lg bg-white/10 px-3 py-2 text-left text-xs hover:bg-white/20 disabled:opacity-50"><strong className="block text-[#f0c18b]">{target.objectId === "bed" ? "Lit" : target.objectId === "fridge" ? "Réfrigérateur" : target.objectId === "shower" ? "Salle de bain" : target.objectId.includes("table") || target.objectId==="built-in-1" ? "Table" : target.objectId.includes("chair") ? "Chaise" : target.objectId.includes("sofa") || target.objectId==="built-in-0" ? "Canapé" : target.objectId.startsWith("built-in-") ? "Mobilier" : "Lampe"}</strong></button>)}
      </div>
      <p className="mt-2 text-xs text-white/70">{busy ? `${busy} · en cours…` : status || "Touche un objet dans la pièce, ou choisis-le ici."}{mealReady && " · Repas prêt"} · Clique le sol pour marcher · Glisse pour tourner/incliner · Pince ou défile pour zoomer</p>
    </div>
    {selectedObject && <section role="dialog" aria-label="Actions de l’objet" style={{ left: Math.min(Math.max(12, (menuAnchor?.x ?? 24) - 130), Math.max(12, (typeof window === "undefined" ? 360 : window.innerWidth) - 272)), top: Math.min(Math.max(12, (menuAnchor?.y ?? 120) - 12), Math.max(12, (typeof window === "undefined" ? 640 : window.innerHeight) - 235)) }} className="fixed z-30 w-[260px] max-h-[50dvh] overflow-y-auto rounded-xl border border-[#e6b979]/50 bg-[#1b2924]/95 p-3 text-white shadow-2xl backdrop-blur-md"><div className="mb-2 flex items-center justify-between gap-2"><h3 className="text-sm font-semibold">{selectedObject === "bed" || targets.some((target) => target.objectId === selectedObject && (target.effect === "sleep" || target.effect === "nap")) ? "Lit" : "Que veux-tu faire ?"}</h3><button aria-label="Fermer" onClick={() => { setSelectedObject(null); setMenuAnchor(null); }} className="rounded-md bg-white/10 px-2 py-1 text-xs">✕</button></div><div className="grid gap-1.5">{targets.filter((target) => target.objectId === selectedObject).map((target) => <button key={target.id} disabled={!!busy || postureActive || (target.requiresMeal && !mealReady)} onClick={() => choose(target)} className="flex min-h-10 items-center justify-between gap-2 rounded-lg bg-white/10 px-3 py-2 text-left text-sm hover:bg-white/20 disabled:opacity-45"><span>{target.name}</span><span className="shrink-0 text-xs text-[#e6b979]">{target.requiresMeal && !mealReady ? "Prépare un repas" : target.cost ? `${target.cost} VCFA` : target.gain ? `+${target.gain}` : ""}</span></button>)}</div></section>}
    {draft && <HomeEditor inventory={game.player.inventory} layout={draft} candidate={candidate} error={placementIssue} fixedNote="Lit et salle de bain restent fixes. La future cuisine reste vide." instructions="Choisis un meuble et vérifie son emplacement vert. Les passages et la future cuisine restent libres. Les pièces qui ne rentrent pas restent en réserve." onSelect={(id) => setCandidate(draft.find((item) => item.id === id) ?? { id, x: 7, y: 4, rotation: 0 })} onRotate={() => setCandidate((item) => item ? { ...item, rotation: (item.rotation + 1) % 4 } : item)} onNudge={(x, y) => setCandidate((item) => item ? { ...item, x: item.x + x, y: item.y + y } : item)} onPlace={() => { if (candidate && !home3DPlacementError(draft, candidate, rooms, editorPosition)) { setDraft([...draft.filter((item) => item.id !== candidate.id), { ...candidate }]); setCandidate(null); } }} onStore={() => { setDraft(draft.filter((item) => item.id !== candidate?.id)); setCandidate(null); }} onSave={() => { gameRef.current.update({ homeLayout: draft }); onQuestEvent({ type: "placed-furniture", count: draft.length }); gameRef.current.notify("Ta maison est enregistrée. Nanga def !"); setDraft(null); setCandidate(null); }} onCancel={() => { setDraft(null); setCandidate(null); }} />}
  </div>;
}
