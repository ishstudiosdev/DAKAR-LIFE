"use client";
import { useEffect, useRef, useState } from "react";
import * as THREE from "three";
import { createWorld3DPlayerAvatar, poseWorld3DAvatar, syncWorld3DAvatar } from "@/lib/world-3d-avatar";

/** Show the same FBX and idle animator as the playable world, never the illustrative 2D avatar. */
export function ModelPreview({ compact = false, skinTone = "#9b5e3c", hairStyle = "braids", accessory = "none", gender = "Femme", outfit = "streetwear" }: { compact?: boolean; skinTone?: string; hairStyle?: string; accessory?: string; gender?: string; outfit?: string }) {
  const mount = useRef<HTMLDivElement>(null);
  const [unavailable, setUnavailable] = useState(false);
  const zoomControl = useRef<(delta: number) => void>(() => {});
  const view = useRef({ angle: 0, distance: 3.8 });
  const appearance = useRef({ skinTone, outfitColor: "#2d6a4f", hairStyle, accessory, gender, outfit });
  appearance.current = { skinTone, outfitColor: "#2d6a4f", hairStyle, accessory, gender, outfit };
  useEffect(() => {
    const host = mount.current;
    if (!host) return;
    let renderer: THREE.WebGLRenderer;
    try { renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true }); }
    catch { setUnavailable(true); return; }
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 1.5));
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.05;
    host.appendChild(renderer.domElement);
    const scene = new THREE.Scene();
    scene.add(new THREE.HemisphereLight(0xffffff, 0x403c38, 1.3));
    scene.add(new THREE.AmbientLight(0xffffff, .65));
    const key = new THREE.DirectionalLight(0xfff4e8, 2); key.position.set(-2, 4, 4); scene.add(key);
    const fill = new THREE.DirectionalLight(0xffffff, 1); fill.position.set(2, 2, 5); scene.add(fill);
    const camera = new THREE.PerspectiveCamera(38, 1, 0.1, 20);
    camera.position.set(0, 1.15, 3.8); camera.lookAt(0, 0.94, 0);
    let distance = view.current.distance;
    zoomControl.current = delta => { distance = THREE.MathUtils.clamp(distance + delta, .75, 5); view.current.distance = distance; const close = 1 - THREE.MathUtils.clamp((distance - .75) / 3.05, 0, 1); const target = .94 + close * .64; camera.position.set(0, target + .21, distance); camera.lookAt(0,target,0); };
    zoomControl.current(0);
    const wheel = (e: WheelEvent) => { e.preventDefault(); zoomControl.current(e.deltaY * .003); };
    renderer.domElement.addEventListener("wheel", wheel, { passive: false });
    const model = createWorld3DPlayerAvatar(appearance.current, () => setUnavailable(true));
    scene.add(model);
    const resize = () => { const width = host.clientWidth, height = host.clientHeight; if (!width || !height) return; renderer.setSize(width, height); camera.aspect = width / height; camera.updateProjectionMatrix(); };
    const observer = new ResizeObserver(resize); observer.observe(host); resize();
    const clock = new THREE.Clock(); let frame = 0;
    let angle = view.current.angle, previousX = 0, pinchDistance = 0;
    const pointers = new Map<number, {x:number;y:number}>();
    const span = () => { const p = [...pointers.values()]; return p.length === 2 ? Math.hypot(p[0].x-p[1].x,p[0].y-p[1].y) : 0; };
    renderer.domElement.style.touchAction = "none";
    renderer.domElement.onpointerdown = e => { pointers.set(e.pointerId,{x:e.clientX,y:e.clientY}); previousX = e.clientX; pinchDistance = span(); renderer.domElement.setPointerCapture(e.pointerId); };
    renderer.domElement.onpointermove = e => {
      if (!pointers.has(e.pointerId)) return;
      pointers.set(e.pointerId,{x:e.clientX,y:e.clientY});
      if (pointers.size === 2) { const current = span(); zoomControl.current((pinchDistance-current)*.012); pinchDistance=current; }
      else { angle += (e.clientX-previousX)*.012; view.current.angle=angle; }
      previousX=e.clientX;
    };
    const release = (e: PointerEvent) => { pointers.delete(e.pointerId); const remaining=[...pointers.values()][0]; if(remaining) previousX=remaining.x; pinchDistance=span(); };
    renderer.domElement.onpointerup = release;
    renderer.domElement.onpointercancel = release;
    const draw = () => { frame = requestAnimationFrame(draw); syncWorld3DAvatar(model, appearance.current); poseWorld3DAvatar(model, false, null, clock.getElapsedTime()); model.rotation.y = angle; renderer.render(scene, camera); };
    draw();
    return () => { zoomControl.current = () => {}; renderer.domElement.removeEventListener("wheel",wheel); model.userData.disposed = true; cancelAnimationFrame(frame); observer.disconnect(); scene.traverse((part) => { if (!(part instanceof THREE.Mesh)) return; part.geometry.dispose(); for (const material of Array.isArray(part.material) ? part.material : [part.material]) material.dispose(); }); renderer.dispose(); renderer.domElement.remove(); };
  }, []);
  return <div className={`relative ${compact ? "h-full" : "h-[520px] sm:h-[620px]"} w-full overflow-hidden rounded-2xl border border-white/10 bg-[#32291f]`} aria-label="Aperçu du véritable personnage 3D"><div ref={mount} className="h-full w-full" />{unavailable && <p className="absolute inset-0 grid place-items-center p-4 text-center text-xs text-white/70">Aperçu 3D indisponible sur cet appareil.</p>}<span className="pointer-events-none absolute bottom-3 left-3 rounded bg-black/50 px-2 py-1 text-[10px] text-white/80">Glisse pour tourner · Défile pour zoomer</span><div className="absolute right-3 top-3 flex gap-2"><button type="button" aria-label="Zoom arrière" onClick={() => zoomControl.current(.4)} className="h-11 w-11 rounded-xl bg-black/60 text-xl text-white">−</button><button type="button" aria-label="Zoom avant" onClick={() => zoomControl.current(-.4)} className="h-11 w-11 rounded-xl bg-black/60 text-xl text-white">+</button></div></div>;
}
