"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";
import { RoomEnvironment } from "three/addons/environments/RoomEnvironment.js";
import { createCityStudy } from "@/lib/city-study-scene";
import { STUDY_BUILDINGS, STUDY_SPAWN, studyEntrance, studyPath, studyWalkable, type StudyPoint } from "@/lib/city-study-layout";
import { createWorld3DPlayerAvatar, poseWorld3DAvatar } from "@/lib/world-3d-avatar";
import { useGame } from "./game-provider";
import { World3DControls, type MovementInput } from "./world-3d-controls";
import { disposeStudy } from "@/lib/city-study-kit";

type Preset = "overview" | "street" | "garden" | "vehicles" | "interiors";
type Mode = "orbit" | "walk";
type StudyRuntime = {
  preset: (p: Preset) => void; cutaway: (on: boolean) => void; focus: (id: string) => void;
  mode: (mode: Mode) => void; diagnostics: () => Record<string, unknown>;
};
const presetLabels: [Preset, string][] = [["overview", "Both blocks"], ["street", "Market street"], ["garden", "Garden court"], ["vehicles", "Vehicles"], ["interiors", "Interiors"]];
const PRESETS: Record<Preset, { target: [number, number, number]; camera: [number, number, number] }> = {
  overview: { target: [0, 0, 0], camera: [67, 69, 83] },
  street: { target: [-11, 2.5, -12], camera: [-39, 14, 19] },
  garden: { target: [-3, 1, 23], camera: [-19, 23, 45] },
  vehicles: { target: [-9, 1, -4], camera: [-22, 6.2, 9] },
  interiors: { target: [-28, .5, -17], camera: [-21, 22, -.5] },
};

const buttonClass = "min-h-11 rounded-md border border-[#d9caac]/25 px-3 text-[13px] font-medium text-[#f0e5cf] transition-colors hover:bg-white/10 focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#e7c58b]";

export default function CityStudy() {
  const { player } = useGame();
  const appearance = useRef(player);
  const mount = useRef<HTMLDivElement>(null), runtime = useRef<StudyRuntime | null>(null);
  const touch = useRef<MovementInput>({ x: 0, y: 0 });
  const [ready, setReady] = useState(false), [error, setError] = useState("");
  const [mode, setMode] = useState<Mode>("orbit"), [preset, setPreset] = useState<Preset>("overview");
  const [cutaway, setCutaway] = useState(false), [selected, setSelected] = useState("cafe");
  const [panel, setPanel] = useState(false), [status, setStatus] = useState("Drag to orbit · scroll to zoom · right-drag to pan");
  const building = STUDY_BUILDINGS.find(b => b.id === selected)!;

  const choosePreset = (p: Preset) => {
    setPreset(p); setMode("orbit"); runtime.current?.mode("orbit"); runtime.current?.preset(p);
    const reveal = p === "interiors"; setCutaway(reveal); runtime.current?.cutaway(reveal);
    setStatus(p === "interiors" ? "Roofs and front walls are open. Choose any destination to inspect its room." : "Drag to orbit · scroll to zoom · right-drag to pan");
  };
  const selectBuilding = (id: string) => { setSelected(id); runtime.current?.focus(id); };
  const switchMode = () => {
    const next = mode === "orbit" ? "walk" : "orbit"; setMode(next); runtime.current?.mode(next);
    setStatus(next === "walk" ? "WASD / arrows to walk · click a clear spot · drag to turn the camera" : "Drag to orbit · scroll to zoom · right-drag to pan");
  };

  useEffect(() => {
    const host = mount.current; if (!host) return;
    let disposed = false, animation = 0;
    let renderer: THREE.WebGLRenderer;
    try { renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: "high-performance" }); }
    catch { setError("This browser could not start the 3D view. Enable hardware acceleration and reload."); return; }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, window.innerWidth < 700 ? 1.5 : 1.75));
    renderer.setSize(host.clientWidth, host.clientHeight);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1.18;
    renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFShadowMap;
    renderer.domElement.style.touchAction = "none";
    renderer.domElement.setAttribute("aria-label", "Dakar Life two-block environment. Drag to orbit; scroll to zoom; switch to Walk to explore.");
    host.appendChild(renderer.domElement);
    const scene = new THREE.Scene(); scene.background = new THREE.Color("#bfd1c9");
    scene.fog = new THREE.Fog("#bfd1c9", 125, 260);
    const pmrem = new THREE.PMREMGenerator(renderer), environment = new RoomEnvironment();
    const envTarget = pmrem.fromScene(environment, .06); scene.environment = envTarget.texture; scene.environmentIntensity = .32;
    environment.dispose(); pmrem.dispose();
    scene.add(new THREE.HemisphereLight("#f3edda", "#9c9279", 2));
    const sun = new THREE.DirectionalLight("#fff0d4", 3.4); sun.position.set(-36, 61, 36); sun.castShadow = true;
    sun.shadow.mapSize.set(2048, 2048); Object.assign(sun.shadow.camera, { left: -68, right: 68, top: 62, bottom: -62, near: 1, far: 180 });
    sun.shadow.bias = -.00012; sun.shadow.normalBias = .045; sun.shadow.radius = 2; scene.add(sun, sun.target);
    const fill = new THREE.DirectionalLight("#d2e6df", .5); fill.position.set(25, 35, -30); scene.add(fill);
    const camera = new THREE.PerspectiveCamera(43, host.clientWidth / host.clientHeight, .15, 400);
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true; controls.dampingFactor = .09; controls.minDistance = 3.2; controls.maxDistance = 155;
    controls.minPolarAngle = .1; controls.maxPolarAngle = Math.PI * .485; controls.enablePan = true;
    controls.screenSpacePanning = false; controls.zoomSpeed = .75; controls.rotateSpeed = .7;
    controls.target.set(...PRESETS.overview.target); camera.position.set(...PRESETS.overview.camera); controls.update();
    const city = createCityStudy(); scene.add(city.root);
    const actor = createWorld3DPlayerAvatar(appearance.current, () => { if (!disposed) setError("The character could not load. The environment is still available."); });
    scene.add(actor); actor.position.set(STUDY_SPAWN.x, .22, STUDY_SPAWN.z);
    let currentMode: Mode = "orbit", currentPreset: Preset = "overview", currentCutaway = false, selectedId = "cafe", paused = false;
    let route: StudyPoint[] = [], clockTime = 0, last = performance.now(), frames = 0, frameSum = 0, lastUi = 0;
    const keys = new Set<string>(), velocity = new THREE.Vector2(), direction = new THREE.Vector3(), right = new THREE.Vector3(), cameraOffset = new THREE.Vector3();
    const smoothTarget = new THREE.Vector3(), smoothCamera = new THREE.Vector3();
    let transitioning = false;
    const resize = () => {
      camera.aspect = host.clientWidth / Math.max(host.clientHeight, 1); camera.updateProjectionMatrix();
      renderer.setPixelRatio(Math.min(window.devicePixelRatio, host.clientWidth < 700 ? 1.5 : 1.75)); renderer.setSize(host.clientWidth, host.clientHeight);
    };
    const observer = new ResizeObserver(resize); observer.observe(host);
    const focus = (id: string) => {
      const b = STUDY_BUILDINGS.find(item => item.id === id); if (!b) return;
      selectedId = id;
      if (currentMode === "walk") {
        route = studyPath({ x: actor.position.x, z: actor.position.z }, studyEntrance(b), city.obstacles) ?? [];
        setStatus(route.length ? `Walking to ${b.name}` : "Walk to a clear part of the sidewalk, then try again.");
        return;
      }
      smoothTarget.set(b.x, currentCutaway ? .5 : 2.2, b.z);
      smoothCamera.set(b.x - 10, currentCutaway ? 23 : 13.5, b.z + b.facing * (currentCutaway ? 16 : 23));
      transitioning = true;
    };
    const applyPreset = (p: Preset, instant = false) => {
      currentPreset = p; currentMode = "orbit"; controls.enablePan = true; route = [];
      const view = PRESETS[p]; smoothTarget.set(...view.target); smoothCamera.set(...view.camera);
      if (host.clientWidth < 700 && p === "overview") smoothCamera.multiplyScalar(1.3);
      if (instant) { controls.target.copy(smoothTarget); camera.position.copy(smoothCamera); controls.update(); transitioning = false; }
      else transitioning = true;
    };
    const applyMode = (next: Mode) => {
      currentMode = next; keys.clear(); velocity.set(0, 0); touch.current = { x: 0, y: 0 }; route = []; transitioning = false;
      controls.enablePan = next === "orbit";
      if (next === "walk") {
        controls.target.set(actor.position.x, 1.5, actor.position.z);
        camera.position.set(actor.position.x + 8, 8, actor.position.z + 12); controls.maxDistance = 35;
      } else controls.maxDistance = 155;
      controls.update();
    };
    const diag = () => ({
      ready: city.root.userData.ready === true, mode: currentMode, preset: currentPreset, cutaway: currentCutaway, selected: selectedId,
      position: { x: actor.position.x, y: actor.position.y, z: actor.position.z }, routeRemaining: route.length,
      render: { calls: renderer.info.render.calls, triangles: renderer.info.render.triangles, geometries: renderer.info.memory.geometries, textures: renderer.info.memory.textures },
      frameMs: frames ? frameSum / frames : 0, dpr: renderer.getPixelRatio(), buildings: STUDY_BUILDINGS.length, vehicles: city.root.getObjectByName("Vehicles")?.children.length,
      canvas: { width: host.clientWidth, height: host.clientHeight },
    });
    runtime.current = { preset: applyPreset, focus, mode: applyMode, cutaway(on) { currentCutaway = on; city.setCutaway(on); }, diagnostics: diag };
    const keydown = (event: KeyboardEvent) => {
      if ((event.target as HTMLElement)?.closest("button,input,select,textarea,a")) return;
      const key = event.key.toLowerCase();
      if (["w", "a", "s", "d", "arrowup", "arrowdown", "arrowleft", "arrowright", " "].includes(key)) { event.preventDefault(); keys.add(key); route = []; }
    };
    const keyup = (e: KeyboardEvent) => keys.delete(e.key.toLowerCase());
    const release = () => { keys.clear(); velocity.set(0, 0); touch.current = { x: 0, y: 0 }; };
    window.addEventListener("keydown", keydown); window.addEventListener("keyup", keyup); window.addEventListener("blur", release);
    const visibility = () => { if (document.hidden) release(); }; document.addEventListener("visibilitychange", visibility);
    let down: { x: number; y: number; button: number } | null = null;
    const raycaster = new THREE.Raycaster(), ground = new THREE.Plane(new THREE.Vector3(0, 1, 0), -.22), hit = new THREE.Vector3();
    const pointerdown = (e: PointerEvent) => { down = { x: e.clientX, y: e.clientY, button: e.button }; transitioning = false; };
    const pointerup = (e: PointerEvent) => {
      if (!down || down.button !== 0 || Math.hypot(e.clientX - down.x, e.clientY - down.y) > 5) { down = null; return; }
      down = null;
      if (currentMode !== "walk") return;
      const rect = renderer.domElement.getBoundingClientRect();
      raycaster.setFromCamera(new THREE.Vector2((e.clientX - rect.left) / rect.width * 2 - 1, -(e.clientY - rect.top) / rect.height * 2 + 1), camera);
      if (raycaster.ray.intersectPlane(ground, hit)) {
        const next = studyPath({ x: actor.position.x, z: actor.position.z }, { x: hit.x, z: hit.z }, city.obstacles);
        if (next) { route = next; setStatus("Walking to the selected spot"); }
        else setStatus("That spot is occupied. Choose a doorway, pavement or garden path.");
      }
    };
    renderer.domElement.addEventListener("pointerdown", pointerdown);
    renderer.domElement.addEventListener("pointerup", pointerup);
    const frame = (now: number) => {
      animation = requestAnimationFrame(frame);
      const dt = Math.min((now - last) / 1000, .05); last = now;
      if (document.hidden) return;
      if (!paused) clockTime += dt;
      if (transitioning) {
        camera.position.lerp(smoothCamera, 1 - Math.exp(-dt * 6)); controls.target.lerp(smoothTarget, 1 - Math.exp(-dt * 6));
        if (camera.position.distanceTo(smoothCamera) < .04 && controls.target.distanceTo(smoothTarget) < .04) transitioning = false;
      }
      let moving = false;
      if (currentMode === "walk" && !paused) {
        let ix = (keys.has("d") || keys.has("arrowright") ? 1 : 0) - (keys.has("a") || keys.has("arrowleft") ? 1 : 0) + touch.current.x;
        let iz = (keys.has("s") || keys.has("arrowdown") ? 1 : 0) - (keys.has("w") || keys.has("arrowup") ? 1 : 0) + touch.current.y;
        let dx = 0, dz = 0;
        if (Math.abs(ix) + Math.abs(iz) > 0) {
          route = []; const length = Math.hypot(ix, iz); ix /= Math.max(1, length); iz /= Math.max(1, length);
          camera.getWorldDirection(direction); direction.y = 0; direction.normalize(); right.crossVectors(direction, camera.up).normalize();
          dx = right.x * ix - direction.x * iz; dz = right.z * ix - direction.z * iz;
        } else if (route.length) {
          const next = route[0], distance = Math.hypot(next.x - actor.position.x, next.z - actor.position.z);
          if (distance < .14) route.shift();
          else { dx = (next.x - actor.position.x) / distance; dz = (next.z - actor.position.z) / distance; }
        }
        velocity.lerp(new THREE.Vector2(dx, dz).multiplyScalar(2.7), Math.min(1, dt * 12));
        const steps = Math.max(1, Math.ceil(velocity.length() * dt / .1)), beforeX = actor.position.x, beforeZ = actor.position.z;
        for (let i = 0; i < steps; i++) {
          const nx = actor.position.x + velocity.x * dt / steps, nz = actor.position.z + velocity.y * dt / steps;
          if (studyWalkable({ x: nx, z: actor.position.z }, city.obstacles)) actor.position.x = nx;
          if (studyWalkable({ x: actor.position.x, z: nz }, city.obstacles)) actor.position.z = nz;
        }
        moving = Math.hypot(actor.position.x - beforeX, actor.position.z - beforeZ) > .001;
        if (moving) actor.rotation.y = THREE.MathUtils.lerp(actor.rotation.y, Math.atan2(velocity.x, velocity.y), Math.min(1, dt * 15));
        actor.position.y = Math.abs(actor.position.z) < 7 || Math.abs(actor.position.x) > 37.5 ? .03 : .22;
        cameraOffset.subVectors(camera.position, controls.target);
        controls.target.lerp(new THREE.Vector3(actor.position.x, 1.3, actor.position.z), Math.min(1, dt * 8));
        camera.position.copy(controls.target).add(cameraOffset);
        if (now - lastUi > 900) {
          const nearby = STUDY_BUILDINGS.find(b => Math.hypot(actor.position.x - b.x, actor.position.z - (b.z + b.facing * b.d / 2)) < 3);
          if (nearby) setSelected(nearby.id);
          lastUi = now;
        }
      }
      poseWorld3DAvatar(actor, moving, null, clockTime);
      controls.update(); renderer.render(scene, camera);
      if (dt > 0) { frames++; frameSum += dt * 1000; if (frames > 300) { frames = 150; frameSum /= 2; } }
    };
    animation = requestAnimationFrame(frame);
    const readyPromise = city.ready.then(() => {
      if (!disposed) { city.root.userData.ready = true; setReady(true); }
    }).catch((reason: unknown) => { if (!disposed) { setReady(true); setError(`Some vehicles could not load: ${reason instanceof Error ? reason.message : "asset request failed"}`); } });
    // Read-only inspection diagnostics and deterministic camera hooks are opt-in.
    const debugWindow = window as unknown as { __cityStudy?: unknown };
    if (new URLSearchParams(location.search).get("inspect") === "1") debugWindow.__cityStudy = {
      diagnostics: diag, ready: readyPromise,
      async view(p: Preset) { if (!(p in PRESETS)) throw new Error("Unknown city view"); await readyPromise; applyPreset(p, true); currentCutaway = p === "interiors"; city.setCutaway(currentCutaway); setCutaway(currentCutaway); setPreset(p); setMode("orbit"); },
      pause(on: boolean) { paused = on; },
    };
    return () => {
      disposed = true; runtime.current = null; delete debugWindow.__cityStudy;
      cancelAnimationFrame(animation); observer.disconnect(); controls.dispose();
      window.removeEventListener("keydown", keydown); window.removeEventListener("keyup", keyup); window.removeEventListener("blur", release); document.removeEventListener("visibilitychange", visibility);
      renderer.domElement.removeEventListener("pointerdown", pointerdown); renderer.domElement.removeEventListener("pointerup", pointerup);
      city.dispose(); disposeStudy(actor); envTarget.dispose(); renderer.dispose(); renderer.domElement.remove();
    };
  }, []);

  return (
    <main className="relative h-[100dvh] w-full overflow-hidden bg-[#bfd1c9] font-sans text-[#f5e8cf]">
      <div ref={mount} className="absolute inset-0" />
      <header className="pointer-events-none absolute left-4 top-4 z-10 max-w-[calc(100%-100px)] sm:left-6 sm:top-5">
        <div className="border-l-2 border-[#d6ab6c] bg-[#243e38]/90 px-4 py-3 backdrop-blur-md">
          <p className="text-[10px] font-semibold uppercase tracking-[.2em] text-[#d6bd94]">Dakar Life · Environment study</p>
          <h1 className="mt-1 text-xl font-medium tracking-tight sm:text-2xl">Rue de la Teranga</h1>
          <p className="mt-1 hidden text-xs text-[#e4dac2]/75 sm:block">Market street & garden court · Two blocks from the branch city</p>
        </div>
      </header>
      <Link href="/game" className="absolute right-4 top-4 z-10 grid min-h-11 place-items-center rounded-md border border-white/20 bg-[#243e38]/90 px-3 text-xs text-[#f3e6cb] hover:bg-[#3b554a]">City ↗</Link>

      <nav aria-label="Inspection views" className="absolute left-3 right-3 top-[108px] z-10 flex gap-1 overflow-x-auto rounded-lg border border-[#d4c7aa]/20 bg-[#263e36]/95 p-1.5 shadow-lg sm:left-auto sm:right-6 sm:top-24">
        {presetLabels.map(([key, label]) => <button key={key} onClick={() => choosePreset(key)} aria-pressed={preset === key && mode === "orbit"} className={`${buttonClass} shrink-0 ${preset === key && mode === "orbit" ? "bg-[#e7d7b7] !text-[#2c473e]" : "border-transparent"}`}>{label}</button>)}
      </nav>

      {!ready && !error && <div role="status" className="pointer-events-none absolute inset-x-0 top-1/2 z-10 mx-auto w-fit rounded-lg bg-[#244038]/95 px-6 py-4 text-sm shadow-lg">Preparing the street and vehicles…</div>}
      {error && <div role="alert" className="absolute inset-x-4 top-44 z-20 mx-auto max-w-xl rounded-md border border-[#e0bda0] bg-[#6b4035]/95 p-3 text-sm">{error}</div>}

      <section aria-label="Destination inspector" className={`absolute bottom-[100px] right-3 z-10 w-[min(330px,calc(100%-24px))] rounded-lg border border-[#c5b48e]/30 bg-[#263d35]/95 shadow-xl backdrop-blur-md sm:bottom-24 sm:right-6 ${!panel ? "max-sm:hidden" : ""}`}>
        <div className="border-b border-[#d7c9a9]/15 px-4 py-3">
          <div className="flex items-center justify-between gap-3">
            <p className="text-[10px] uppercase tracking-[.18em] text-[#ccbb98]">{building.block === "market" ? "The market block" : "The garden block"}</p>
            <button aria-label="Close destination panel" onClick={() => setPanel(false)} className="min-h-9 min-w-9 text-lg sm:hidden">×</button>
          </div>
          <label className="sr-only" htmlFor="study-destination">Choose a destination</label>
          <select id="study-destination" value={selected} onChange={e => selectBuilding(e.target.value)} className="mt-1 min-h-11 w-full rounded-md border border-[#d1bf9b]/30 bg-[#2b453b] px-2 text-[15px] text-[#f4e6cc] focus:outline-[#e7c58b]">
            {STUDY_BUILDINGS.map(b => <option key={b.id} value={b.id}>{b.name}</option>)}
          </select>
          <p className="mt-2 text-xs leading-5 text-[#e0d5bc]">{building.activity}</p>
        </div>
        <div className="flex items-center gap-2 p-3">
          <button onClick={() => { const on = !cutaway; setCutaway(on); runtime.current?.cutaway(on); }} aria-pressed={cutaway} className={`${buttonClass} flex-1 ${cutaway ? "bg-[#dbc79f] !text-[#2c473e]" : ""}`}>{cutaway ? "Close interiors" : "Reveal interiors"}</button>
          <button onClick={() => runtime.current?.focus(selected)} className={buttonClass}>{mode === "walk" ? "Walk here" : "Focus"}</button>
        </div>
      </section>
      <World3DControls input={touch} disabled={mode !== "walk"} className={`bottom-28 ${mode !== "walk" ? "!hidden" : ""}`} />
      <footer className="absolute bottom-3 left-3 right-3 z-10 flex items-center gap-3 rounded-lg border border-[#d6c9a9]/20 bg-[#263e36]/95 p-2.5 shadow-lg backdrop-blur-md sm:bottom-5 sm:left-6 sm:right-6">
        <button onClick={switchMode} aria-pressed={mode === "walk"} className={`${buttonClass} shrink-0 ${mode === "walk" ? "bg-[#d9bd88] !text-[#263e36]" : "bg-white/5"}`}>{mode === "walk" ? "Orbit view" : "Walk the street"}</button>
        <p className="hidden flex-1 text-xs text-[#d9cfb6] sm:block">{status}</p>
        <span className="hidden text-[10px] uppercase tracking-widest text-[#bdad8c] md:block">1.8 m avatar · Original branch destinations</span>
        <button onClick={() => setPanel(!panel)} aria-expanded={panel} className={`${buttonClass} ml-auto sm:hidden`}>Destinations</button>
        <button onClick={() => choosePreset("overview")} aria-label="Reset camera to both blocks" className={`${buttonClass} hidden sm:block`}>Reset view</button>
      </footer>
    </main>
  );
}
