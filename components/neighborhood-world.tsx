"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import dynamic from "next/dynamic";
import * as THREE from "three";
import { useGame } from "./game-provider";
import { World3DControls, type MovementInput } from "./world-3d-controls";
import { useWorld3DQuest } from "./world-3d-quest";
import { createWorld3DPlayerAvatar, poseWorld3DAvatar, syncWorld3DAvatar } from "@/lib/world-3d-avatar";
import { needsWalkMultiplier } from "@/lib/needs-effects";
import { batchStaticCityBoxes } from "@/lib/world-3d-batching";
import { addWorldAssets } from "@/lib/world-3d-assets";
import { createNeighborhoodBlockout, disposeNeighborhoodObject } from "@/lib/neighborhood-blockout";
import { NEIGHBORHOOD_LAYOUT, neighborhoodCameraFraction, neighborhoodPath, neighborhoodWalkable, type NeighborhoodLayout } from "@/lib/neighborhood-layout";

const Home = dynamic(() => import("./world-3d-home").then(m => m.World3DHome), { ssr: false });
const Venue = dynamic(() => import("./world-3d-venue").then(m => m.World3DVenue), { ssr: false });
type Building = NeighborhoodLayout["buildings"][number];
type Position = { x: number; z: number };
const venueIds = { cafe: "cafe", market: "sandaga-market", clothing: "fashion", studio: "recording-studio" };
const cssColor = (value: number) => `#${value.toString(16).padStart(6, "0")}`;
const intersects = (a: { x: number; z: number; w: number; d: number }, b: { x: number; z: number; w: number; d: number }) => a.x < b.x + b.w && a.x + a.w > b.x && a.z < b.z + b.d && a.z + a.d > b.z;
const controlClass = "min-h-11 rounded-lg border border-white/25 bg-[#20362f] px-3 py-2 text-sm text-white hover:bg-[#355347] focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#efbc72] disabled:opacity-50";

export default function NeighborhoodWorld() {
  const game = useGame();
  const gameRef = useRef(game); gameRef.current = game;
  const { emit } = useWorld3DQuest();
  const [layout, setLayout] = useState<NeighborhoodLayout>(NEIGHBORHOOD_LAYOUT);
  const layoutRef = useRef(layout); layoutRef.current = layout;
  const [debug, setDebug] = useState(false);
  const debugRef = useRef(debug); debugRef.current = debug;
  const [room, setRoom] = useState<Building["enterable"] | null>(null);
  const paused = useRef(false); paused.current = !!room;
  const [selected, setSelected] = useState(layout.buildings.find(b => b.enterable === "home")!.id);
  const [near, setNear] = useState<string | null>(null);
  const [status, setStatus] = useState("Walk to a doorway, then press E to enter.");
  const [error, setError] = useState("");
  const [ready, setReady] = useState(false);
  const [revision, setRevision] = useState(0);
  const mount = useRef<HTMLDivElement>(null);
  const position = useRef<Position>({ ...layout.spawn });
  const [marker, setMarker] = useState<Position>({ ...layout.spawn });
  const route = useRef<Position[]>([]);
  const touch = useRef<MovementInput>({ x: 0, y: 0 });
  const cameraState = useRef({ yaw: Math.PI + .35, pitch: .8, distance: 18 });
  const selectedBuilding = layout.buildings.find(b => b.id === selected);
  const nearBuilding = layout.buildings.find(b => b.id === near);
  const interactRef = useRef(() => {});
  interactRef.current = () => {
    if (paused.current || debugRef.current) return;
    const b = layoutRef.current.buildings.find(b => b.enterable && Math.hypot(position.current.x - b.entrance.x, position.current.z - b.entrance.z) <= 2.3);
    if (b?.enterable) { route.current = []; touch.current = { x: 0, y: 0 }; setRoom(b.enterable); }
  };
  const go = (destination: Position, label?: string) => {
    if (!neighborhoodWalkable(destination.x, destination.z, .3, layoutRef.current)) { setStatus("That spot is occupied. Choose a path or entrance."); return; }
    const path = neighborhoodPath(position.current, destination, layoutRef.current);
    if (!path) { setStatus("No clear walking route to that spot."); return; }
    route.current = path;
    setStatus(label ? `Walking to ${label}.` : "Walking to the selected spot.");
  };
  const goRef = useRef(go); goRef.current = go;

  useEffect(() => {
    const root = mount.current;
    if (!root) return;
    let renderer: THREE.WebGLRenderer;
    try { renderer = new THREE.WebGLRenderer({ antialias: true }); }
    catch { setError("The 3D view could not start. The layout map is still available."); return; }
    setError(""); setReady(false);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.setSize(root.clientWidth, root.clientHeight);
    renderer.domElement.style.touchAction = "none";
    renderer.domElement.setAttribute("aria-label", "Playable neighborhood. WASD to move, drag to orbit, scroll to zoom, E to enter.");
    root.appendChild(renderer.domElement);
    const scene = new THREE.Scene(); scene.background = new THREE.Color("#c8d9d7");
    scene.add(new THREE.HemisphereLight(0xe8f1eb, 0x96846c, 2.1));
    const sun = new THREE.DirectionalLight(0xffe3b8, 2.6); sun.position.set(20, 45, -15); sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048);
    Object.assign(sun.shadow.camera, { left: -35, right: 35, top: 35, bottom: -35, far: 150 });
    sun.shadow.bias = -.0003; sun.shadow.normalBias = .04;
    scene.add(sun, sun.target);
    const world = createNeighborhoodBlockout(layout); scene.add(world);
    batchStaticCityBoxes(scene);
    const plazaArt = addWorldAssets(world, "/models/neighborhood/plaza-baobab.glb", layout.props.filter(p => p.kind === "statue").map(p => ({
      name: "PlazaBaobab", x: p.x + p.w / 2, z: p.z + p.d / 2,
      height: Math.max(.8, p.height - 1.2), maxWidth: p.w * .56, maxDepth: p.d * .56,
      decorate: object => { object.position.y = 1.2; },
    })));
    void plazaArt.ready.then(() => {
      if (world.userData.disposed || plazaArt.group.userData.status !== "ready") return;
      world.traverse(object => { if (object.userData.plazaPlaceholder) object.visible = false; });
    });
    const actor = createWorld3DPlayerAvatar(gameRef.current.player, () => setError("The player model failed to load. A temporary avatar is shown; refresh to retry."));
    scene.add(actor);
    if (!neighborhoodWalkable(position.current.x, position.current.z, .3, layout)) position.current = { ...layout.spawn };
    const camera = new THREE.PerspectiveCamera(48, root.clientWidth / Math.max(1, root.clientHeight), .1, 1000);
    const target = new THREE.Vector3(position.current.x, 1.1, position.current.z), nextTarget = new THREE.Vector3();
    const ray = new THREE.Raycaster(), ground = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0), hit = new THREE.Vector3();
    const destinationMarker = new THREE.Mesh(new THREE.RingGeometry(.45, .57, 24), new THREE.MeshBasicMaterial({ color: "#a45c2f", side: THREE.DoubleSide }));
    destinationMarker.rotation.x = -Math.PI / 2; destinationMarker.visible = false; scene.add(destinationMarker);
    const keys = new Set<string>();
    let pointer: { id: number; x: number; y: number; lastX: number; lastY: number; moved: boolean } | null = null;
    const clearInput = () => { keys.clear(); touch.current = { x: 0, y: 0 }; pointer = null; };
    const down = (event: KeyboardEvent) => {
      if ((event.target as HTMLElement)?.closest("input, select, textarea, button, a") || paused.current) return;
      const key = event.key.toLowerCase();
      if (key === "m" && !event.repeat) { if (!debugRef.current) route.current = []; setDebug(v => !v); return; }
      if (debugRef.current) return;
      if (key.startsWith("arrow")) event.preventDefault();
      keys.add(key);
      if (key === "e" && !event.repeat) interactRef.current();
    };
    const up = (event: KeyboardEvent) => keys.delete(event.key.toLowerCase());
    const pdown = (event: PointerEvent) => {
      if (event.button !== 0 || paused.current) return;
      pointer = { id: event.pointerId, x: event.clientX, y: event.clientY, lastX: event.clientX, lastY: event.clientY, moved: false };
      renderer.domElement.setPointerCapture(event.pointerId);
    };
    const pmove = (event: PointerEvent) => {
      if (!pointer || event.pointerId !== pointer.id) return;
      pointer.moved ||= Math.hypot(event.clientX - pointer.x, event.clientY - pointer.y) > 6;
      if (pointer.moved) {
        cameraState.current.yaw -= (event.clientX - pointer.lastX) * .006;
        cameraState.current.pitch = THREE.MathUtils.clamp(cameraState.current.pitch + (event.clientY - pointer.lastY) * .004, .3, 1.2);
      }
      pointer.lastX = event.clientX; pointer.lastY = event.clientY;
    };
    const pup = (event: PointerEvent) => {
      if (!pointer || pointer.id !== event.pointerId) return;
      const click = !pointer.moved && event.type === "pointerup"; pointer = null;
      if (!click || paused.current) return;
      const rect = renderer.domElement.getBoundingClientRect();
      ray.setFromCamera(new THREE.Vector2((event.clientX - rect.left) / rect.width * 2 - 1, -(event.clientY - rect.top) / rect.height * 2 + 1), camera);
      if (ray.ray.intersectPlane(ground, hit)) goRef.current({ x: hit.x, z: hit.z });
    };
    const wheel = (event: WheelEvent) => { event.preventDefault(); cameraState.current.distance = THREE.MathUtils.clamp(cameraState.current.distance * Math.exp(event.deltaY * .0015), 5, 240); };
    const resize = () => { renderer.setSize(root.clientWidth, root.clientHeight); camera.aspect = root.clientWidth / Math.max(1, root.clientHeight); camera.updateProjectionMatrix(); };
    const observer = new ResizeObserver(resize); observer.observe(root);
    window.addEventListener("keydown", down); window.addEventListener("keyup", up); window.addEventListener("blur", clearInput); document.addEventListener("visibilitychange", clearInput);
    renderer.domElement.addEventListener("pointerdown", pdown); renderer.domElement.addEventListener("pointermove", pmove); renderer.domElement.addEventListener("pointerup", pup); renderer.domElement.addEventListener("pointercancel", clearInput); renderer.domElement.addEventListener("lostpointercapture", clearInput); renderer.domElement.addEventListener("wheel", wheel, { passive: false });
    let frame = 0, last = performance.now(), elapsed = 0, hudAt = 0;
    const move = (dx: number, dz: number) => {
      // Substeps prevent tunneling through thin colliders after a slow frame.
      const steps = Math.max(1, Math.ceil(Math.hypot(dx, dz) / .15));
      let moved = false;
      for (let i = 0; i < steps; i++) {
        const p = position.current;
        if (Math.abs(dx) > .00001 && neighborhoodWalkable(p.x + dx / steps, p.z, .3, layout)) { p.x += dx / steps; moved = true; }
        if (Math.abs(dz) > .00001 && neighborhoodWalkable(p.x, p.z + dz / steps, .3, layout)) { p.z += dz / steps; moved = true; }
      }
      return moved;
    };
    const tick = (now: number) => {
      frame = requestAnimationFrame(tick);
      const dt = Math.min(.05, Math.max(0, (now - last) / 1000)); last = now; elapsed += dt;
      if (document.hidden || paused.current) { clearInput(); return; }
      let dx = 0, dz = 0;
      if (!debugRef.current) {
        const ix = Number(keys.has("d") || keys.has("arrowright")) - Number(keys.has("a") || keys.has("arrowleft")) + touch.current.x;
        const iz = Number(keys.has("s") || keys.has("arrowdown")) - Number(keys.has("w") || keys.has("arrowup")) + touch.current.y;
        if (ix || iz) {
          route.current = [];
          const yaw = cameraState.current.yaw;
          dx = Math.cos(yaw) * ix + Math.sin(yaw) * iz; dz = -Math.sin(yaw) * ix + Math.cos(yaw) * iz;
        } else if (route.current.length) {
          const next = route.current[0], p = position.current;
          dx = next.x - p.x; dz = next.z - p.z;
          if (Math.hypot(dx, dz) < .08) { position.current = { ...next }; route.current.shift(); dx = 0; dz = 0; }
        }
      } else { keys.clear(); touch.current = { x: 0, y: 0 }; }
      let moving = false;
      const length = Math.hypot(dx, dz);
      if (length > 0) {
        const step = Math.min(length, 4.8 * needsWalkMultiplier(gameRef.current.player) * dt);
        moving = move(dx / length * step, dz / length * step);
        if (!moving && route.current.length) { route.current = []; setStatus("The route was blocked. Choose another spot."); }
        actor.rotation.y = Math.atan2(dx, dz);
      }
      actor.position.set(position.current.x, 0, position.current.z);
      syncWorld3DAvatar(actor, gameRef.current.player); poseWorld3DAvatar(actor, moving, null, elapsed);
      const c = cameraState.current;
      target.lerp(nextTarget.set(position.current.x, 1.1, position.current.z), 1 - Math.exp(-dt * 12));
      camera.position.set(target.x + Math.sin(c.yaw) * Math.cos(c.pitch) * c.distance, target.y + Math.sin(c.pitch) * c.distance, target.z + Math.cos(c.yaw) * Math.cos(c.pitch) * c.distance);
      camera.position.lerp(target, 1 - neighborhoodCameraFraction(target, camera.position, layout));
      camera.lookAt(target);
      sun.position.set(position.current.x + 20, 45, position.current.z - 15); sun.target.position.set(position.current.x, 0, position.current.z);
      const end = route.current[route.current.length - 1]; destinationMarker.visible = !!end;
      if (end) destinationMarker.position.set(end.x, .025, end.z);
      if (now - hudAt > 150) {
        hudAt = now; setMarker({ ...position.current });
        const b = layout.buildings.find(b => b.enterable && Math.hypot(position.current.x - b.entrance.x, position.current.z - b.entrance.z) <= 2.3);
        setNear(b?.id ?? null);
      }
      if (!debugRef.current) renderer.render(scene, camera);
    };
    frame = requestAnimationFrame(tick); setReady(true);
    return () => {
      cancelAnimationFrame(frame); observer.disconnect(); clearInput();
      window.removeEventListener("keydown", down); window.removeEventListener("keyup", up); window.removeEventListener("blur", clearInput); document.removeEventListener("visibilitychange", clearInput);
      renderer.domElement.removeEventListener("pointerdown", pdown); renderer.domElement.removeEventListener("pointermove", pmove); renderer.domElement.removeEventListener("pointerup", pup); renderer.domElement.removeEventListener("pointercancel", clearInput); renderer.domElement.removeEventListener("lostpointercapture", clearInput); renderer.domElement.removeEventListener("wheel", wheel);
      plazaArt.dispose(); sun.shadow.dispose(); disposeNeighborhoodObject(scene); renderer.dispose(); renderer.domElement.remove();
    };
  }, [layout]);

  const editPlot = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault(); if (!selectedBuilding) return;
    const form = new FormData(event.currentTarget);
    const b: Building = { ...selectedBuilding };
    for (const key of ["x", "z", "w", "d", "height"] as const) b[key] = Number(form.get(key));
    b.facing = String(form.get("facing")) as Building["facing"];
    if (![b.x, b.z, b.w, b.d, b.height].every(Number.isFinite) || b.w < 3 || b.d < 3 || b.height < 2.5 || b.height > 24 || b.x < 12 || b.z < 0 || b.x + b.w > layout.width || b.z + b.d > layout.depth) { setStatus("Keep the building on land, at least 3 × 3 m, and 2.5–24 m high."); return; }
    if ([...layout.roads, ...layout.paths, ...layout.buildings.filter(p => p.id !== b.id), ...layout.props].some(p => intersects(b, p))) { setStatus("That edit overlaps a street, path, prop or another building."); return; }
    const block = layout.blocks.find(block => block.id === b.blockId);
    if (!block || b.x < block.x || b.z < block.z || b.x + b.w > block.x + block.w || b.z + b.d > block.z + block.d) { setStatus("Keep the building within its labeled block."); return; }
    b.entrance = { x: b.facing === "west" ? b.x - .8 : b.facing === "east" ? b.x + b.w + .8 : b.x + b.w / 2, z: b.facing === "north" ? b.z - .8 : b.facing === "south" ? b.z + b.d + .8 : b.z + b.d / 2 };
    const next = { ...layout, buildings: layout.buildings.map(p => p.id === b.id ? b : p) };
    if (!next.buildings.every(p => next.paths.some(path => p.entrance.x >= path.x && p.entrance.x <= path.x + path.w && p.entrance.z >= path.z && p.entrance.z <= path.z + path.d) && neighborhoodWalkable(p.entrance.x, p.entrance.z, .3, next) && neighborhoodPath(next.spawn, p.entrance, next))) { setStatus("Keep every doorway connected to a walking path and reachable from spawn."); return; }
    if (!neighborhoodWalkable(position.current.x, position.current.z, .3, next)) { setStatus("Move your character clear of this plot before applying the edit."); return; }
    route.current = []; setLayout(next); setRevision(v => v + 1); setStatus("Plot updated. Collision and paths now use the edited layout.");
  };
  const exportLayout = () => {
    const url = URL.createObjectURL(new Blob([JSON.stringify(layout, null, 2)], { type: "application/json" }));
    const link = document.createElement("a"); link.href = url; link.download = "quartier-des-alizes-layout.json"; link.click(); setTimeout(() => URL.revokeObjectURL(url), 1000);
    setStatus("Layout exported. In-session edits reset when this page is reloaded.");
  };
  const closeRoom = () => { setRoom(null); setStatus("Back in the neighborhood."); };
  const goHome = () => {
    const home = layoutRef.current.buildings.find(b => b.enterable === "home");
    if (home) { position.current = { ...home.entrance }; setMarker({ ...home.entrance }); }
    route.current = []; setRoom("home");
  };

  return <main className="relative h-[100dvh] overflow-hidden bg-[#c8d9d7] text-white">
    <div ref={mount} className={`absolute inset-0 ${debug || room ? "invisible" : ""}`} />
    {!room && <>
      <header className="pointer-events-none absolute inset-x-0 top-0 z-10 flex flex-wrap items-start justify-between gap-2 p-3 pt-[max(.75rem,env(safe-area-inset-top))] sm:p-5">
        <div className="max-w-[55%] rounded-lg bg-[#20362f] px-3 py-2">
          <h1 className="text-sm font-semibold sm:text-lg">Quartier des Alizés</h1>
          <p className="text-xs text-[#e7d5b9]">Playable blockout · 1 unit = 1 metre</p>
        </div>
        <nav aria-label="Neighborhood views" className="pointer-events-auto flex flex-wrap gap-2">
          <button type="button" className={controlClass} aria-pressed={debug} onClick={() => { if (!debug) route.current = []; setDebug(v => !v); }}>{debug ? "Player view" : "Layout map"}</button>
          <Link href="/game" className={controlClass}>City</Link>
        </nav>
      </header>
      {debug && <section aria-label="Editable neighborhood layout" className="absolute inset-x-0 bottom-28 top-24 flex flex-col gap-2 px-3 md:bottom-20 md:flex-row">
        <svg aria-label="Top-down map. Select buildings to edit; click paths to choose a route." viewBox={`-3 -8 ${layout.width + 6} ${layout.depth + 12}`} className="min-h-0 min-w-0 flex-1 rounded-lg bg-[#acbfb6]" onClick={event => {
          const svg = event.currentTarget, matrix = svg.getScreenCTM(); if (!matrix) return;
          const p = new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse()); go({ x: p.x, z: p.y });
        }}>
          <rect width="12" height={layout.depth} fill="#4d8f9b" />
          <rect x="12" width={layout.width - 12} height={layout.depth} fill="#c3b191" />
          {layout.blocks.map(b => <rect key={b.id} x={b.x} y={b.z} width={b.w} height={b.d} fill={cssColor(b.color)} opacity=".25" />)}
          {layout.paths.map(p => <rect key={p.id} x={p.x} y={p.z} width={p.w} height={p.d} fill={p.id === "football-square" ? "#819c76" : p.kind === "square" ? "#d3b795" : "#e0caaa"} />)}
          {layout.roads.map(r => <rect key={r.id} x={r.x} y={r.z} width={r.w} height={r.d} fill="#626760" />)}
          {layout.paths.filter(p => p.kind === "crossing").map(p => <rect key={`cross-${p.id}`} x={p.x} y={p.z} width={p.w} height={p.d} fill="#f2e8d0" opacity=".8" />)}
          {layout.props.map(p => <g key={p.id}>
            <rect x={p.x} y={p.z} width={p.w} height={p.d} fill={cssColor(p.color)} stroke="#52604e" strokeWidth=".12" />
            {p.kind === "statue" && <circle cx={p.x + p.w / 2} cy={p.z + p.d / 2} r={Math.min(p.w, p.d) * .33} fill="none" stroke="#e8dec7" strokeWidth=".4" />}
          </g>)}
          {layout.buildings.map((b, index) => <g key={b.id} role="button" tabIndex={0} aria-label={`Select ${b.label}`} onClick={event => { event.stopPropagation(); setSelected(b.id); }} onKeyDown={event => { if (event.key === "Enter" || event.key === " ") { event.preventDefault(); setSelected(b.id); } }} style={{ cursor: "pointer" }}>
            <title>{b.label}</title>
            <rect x={b.x} y={b.z} width={b.w} height={b.d} fill={cssColor(b.color)} stroke={selected === b.id ? "#fff" : "#536052"} strokeWidth={selected === b.id ? .8 : .25} />
            <text x={b.x + b.w / 2} y={b.z + b.d / 2} textAnchor="middle" fontSize={b.w < 10 ? 1.3 : 1.8} fill="#183129">{b.w < 10 && !b.enterable ? `${b.use === "home" ? "Home" : "Shop"} ${index + 1}` : b.enterable ?? b.label}</text>
            <line x1={b.x + b.w / 2} y1={b.z + b.d / 2} x2={b.entrance.x} y2={b.entrance.z} stroke="#536052" strokeWidth=".25" />
            <circle cx={b.entrance.x} cy={b.entrance.z} r={b.enterable ? .8 : .5} fill={b.enterable ? "#a45221" : "#536052"} />
          </g>)}
          {layout.blocks.map(b => <text key={`label-${b.id}`} x={b.x + 1} y={b.z + 3.2} fontSize="2.5" fill="#20362f" fontWeight="700" pointerEvents="none">{b.label}</text>)}
          <text x="22" y="75.5" fontSize="2.5" fill="#fff1d2" pointerEvents="none">Rue des Alizés · commercial road</text>
          {layout.expansions.map(e => <text key={e.id} x={e.x} y={e.z} textAnchor="middle" fontSize="2" fill="#20362f">{e.label}</text>)}
          <polyline points={[marker, ...route.current].map(p => `${p.x},${p.z}`).join(" ")} fill="none" stroke="#a45221" strokeWidth=".6" pointerEvents="none" />
          <circle cx={marker.x} cy={marker.z} r="1.1" fill="#fff" stroke="#20362f" strokeWidth=".5" pointerEvents="none" />
          <text x="21" y={layout.depth + 3} fontSize="2" fill="#20362f">N ↑ · 20 m</text><path d={`M40 ${layout.depth + 2}h20`} stroke="#20362f" strokeWidth=".5" />
        </svg>
        <aside className="max-h-[38vh] shrink-0 overflow-auto rounded-lg bg-[#20362f] p-3 md:max-h-none md:w-64">
          <h2 className="font-semibold">Plot inspector</h2>
          <p className="mt-1 text-xs text-[#e7d5b9]">Select a building. Brown dots mark enterable doorways. White dot is your character.</p>
          <label className="mt-3 block text-xs">Building plot<select value={selected} onChange={event => setSelected(event.target.value)} className="mt-1 min-h-11 w-full rounded border border-white/30 bg-[#152b25] px-2 text-sm">{layout.buildings.map(b => <option key={b.id} value={b.id}>{b.label}</option>)}</select></label>
          {selectedBuilding && <form key={`${selected}-${revision}`} onSubmit={editPlot} className="mt-3">
            <h3 className="text-sm font-semibold">{selectedBuilding.label}</h3>
            <div className="mt-2 grid grid-cols-2 gap-2">{(["x", "z", "w", "d", "height"] as const).map(key => <label key={key} className="text-xs">{{ x: "East (m)", z: "South (m)", w: "Width (m)", d: "Depth (m)", height: "Height (m)" }[key]}<input name={key} type="number" step=".5" required defaultValue={selectedBuilding[key]} className="mt-1 min-h-11 w-full rounded border border-white/30 bg-[#152b25] px-2 text-sm" /></label>)}
              <label className="text-xs">Street facing<select name="facing" defaultValue={selectedBuilding.facing} className="mt-1 min-h-11 w-full rounded border border-white/30 bg-[#152b25] px-1 text-sm">{["north", "south", "east", "west"].map(v => <option key={v}>{v}</option>)}</select></label>
            </div>
            <button className={`${controlClass} mt-3 w-full`} type="submit">Apply plot edit</button>
            <button className={`${controlClass} mt-2 w-full`} type="button" onClick={() => { go(selectedBuilding.entrance, selectedBuilding.label); setDebug(false); }}>Walk to entrance</button>
          </form>}
          <div className="mt-3 flex flex-wrap gap-2"><button type="button" className={controlClass} onClick={exportLayout}>Export JSON</button><button type="button" className={controlClass} onClick={() => { route.current = []; setLayout(NEIGHBORHOOD_LAYOUT); setRevision(v => v + 1); setStatus("Original layout restored."); }}>Reset edits</button></div>
          <p className="mt-2 text-xs text-[#e7d5b9]">Edits stay in this session. Export to keep a copy. Character height: 1.8 m.</p>
        </aside>
      </section>}
      {!debug && <>
        <World3DControls input={touch} disabled={!ready} className="bottom-24" />
        {nearBuilding && <button className={`${controlClass} absolute bottom-28 right-3 z-10 max-w-[calc(100%-11rem)]`} onClick={() => interactRef.current()}>Enter {nearBuilding.label} · E</button>}
        <div className="absolute right-3 top-40 z-10 flex max-w-[65%] flex-col items-end gap-2 sm:top-28">
          <label className="rounded-lg bg-[#20362f] p-2 text-xs">Walk to<select aria-label="Walk to destination" value="" className="ml-2 min-h-11 max-w-48 rounded bg-[#152b25] px-2 text-sm" onChange={event => { const b = layout.buildings.find(b => b.id === event.target.value); if (b) { setSelected(b.id); go(b.entrance, b.label); } }}><option value="" disabled>Choose destination</option>{layout.buildings.filter(b => b.enterable).map(b => <option key={b.id} value={b.id}>{b.label}</option>)}</select></label>
        </div>
      </>}
      <footer className="pointer-events-none absolute inset-x-0 bottom-0 z-10 bg-[#20362f] px-4 pb-[max(.75rem,env(safe-area-inset-bottom))] pt-3 text-xs">
        <p role="status" aria-live="polite">{error || (!ready ? "Loading the playable neighborhood…" : status)}</p>
        <p className="mt-1 text-[#e7d5b9]">WASD / arrows · click to walk · drag to orbit · scroll to zoom · E enter · M layout map</p>
      </footer>
    </>}
    {room === "home" && <Home onLeave={closeRoom} onQuestEvent={emit} />}
    {room && room !== "home" && <Venue placeId={venueIds[room]} onLeave={closeRoom} onGoHome={goHome} onQuestEvent={emit} />}
  </main>;
}
