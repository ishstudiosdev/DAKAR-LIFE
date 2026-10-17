"use client";
import { useEffect, useRef, useState } from "react";
import type { AvatarAppearance } from "../avatar/avatar";
const views = [
  {label: "Face", x: 1, y: 1}, {label: "Gauche", x: -1, y: 1},
  {label: "Droite", x: 1, y: -1}, {label: "Dos", x: -1, y: -1},
];
/** Actual game rig, including direction and walking; no substitute portrait. */
export function ClothingPreview({appearance}: {appearance: AvatarAppearance}) {
  const host = useRef<HTMLDivElement>(null);
  const [view, setView] = useState(0), [walk, setWalk] = useState(false), [error, setError] = useState("");
  const state = useRef({appearance, view, walk});
  state.current = {appearance, view, walk};
  useEffect(() => {
    let cancelled = false;
    let dispose = () => {};
    (async () => {
      const [{Application, Graphics}, {CharacterRig}] = await Promise.all([import("pixi.js"), import("./character-rig")]);
      if (cancelled) return;
      const app = new Application();
      await app.init({width: 320, height: 230, resolution: Math.min(window.devicePixelRatio || 1, 1.5), antialias: true, background: "#eadac0", preference: "webgl"});
      if (cancelled) { app.destroy(true, {children: true}); return; }
      host.current?.appendChild(app.canvas);
      Object.assign(app.canvas.style, {width: "100%", height: "230px", objectFit: "contain"});
      app.canvas.setAttribute("aria-label", "Aperçu de la tenue avec le moteur du jeu");
      app.stage.addChild(new Graphics().ellipse(160, 213, 57, 9).fill({color: "#8f7755", alpha: .18}));
      const rig = new CharacterRig(); rig.scale.set(2); app.stage.addChild(rig);
      const tick = () => {
        const s = state.current;
        rig.update({x: 0, y: 0}, 0, s.appearance, "", performance.now() / 1000, s.walk ? "walk" : "idle", false, views[s.view]);
        rig.position.set(160, 212);
      };
      app.ticker.maxFPS=20;
      const visibility=()=>document.hidden?app.stop():app.start();
      document.addEventListener('visibilitychange',visibility);
      app.ticker.add(tick); tick(); visibility();
      dispose = () => { document.removeEventListener('visibilitychange',visibility);app.ticker.remove(tick); app.destroy(true, {children: true}); };
    })().catch(() => { if (!cancelled) setError("WebGL indisponible. Recharge la page pour réessayer l’aperçu."); });
    return () => { cancelled = true; dispose(); };
  }, []);
  return <div className="mt-4 overflow-hidden rounded-2xl border border-[#ecd3a1]/30 bg-[#eadac0]">
    <div ref={host} className="h-[230px]" />
    {error && <p role="status" className="px-3 text-sm text-[#6b3024]">{error}</p>}
    <div className="flex flex-wrap justify-center gap-1 p-2">
      {views.map((v, i) => <button key={v.label} aria-pressed={view === i} onClick={() => setView(i)} className={`min-h-10 rounded-lg px-3 text-xs font-semibold ${view === i ? "bg-[#344c3f] text-white" : "bg-white/60 text-[#342b1e]"}`}>{v.label}</button>)}
      <button aria-pressed={walk} onClick={() => setWalk(!walk)} className={`min-h-10 rounded-lg px-3 text-xs font-semibold ${walk ? "bg-[#344c3f] text-white" : "bg-white/60 text-[#342b1e]"}`}>Marche</button>
    </div>
    <p className="pb-2 text-center text-[10px] text-[#63553e]">Moteur du jeu · essayage gratuit</p>
  </div>;
}
