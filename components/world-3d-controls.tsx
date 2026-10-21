"use client";

import type { MutableRefObject } from "react";

export type MovementInput = { x: number; y: number };

/** Held pointer controls share the same camera-relative movement as WASD. */
export function World3DControls({ input, disabled = false, className = "bottom-48" }: { input: MutableRefObject<MovementInput>; disabled?: boolean; className?: string }) {
  const button = (label: string, glyph: string, x: number, y: number, className: string) => <button
    type="button"
    aria-label={label}
    disabled={disabled}
    className={`grid size-12 select-none place-items-center rounded-xl border border-white/15 bg-[#17221f]/90 text-xl font-semibold text-white shadow-lg touch-none active:bg-[#d8aa73] active:text-[#17221f] disabled:opacity-40 ${className}`}
    onPointerDown={(event) => { event.preventDefault(); event.currentTarget.setPointerCapture(event.pointerId); input.current = { x, y }; }}
    onPointerUp={() => { input.current = { x: 0, y: 0 }; }}
    onPointerCancel={() => { input.current = { x: 0, y: 0 }; }}
    onLostPointerCapture={() => { input.current = { x: 0, y: 0 }; }}
  >{glyph}</button>;
  return <div aria-label="Commandes de déplacement" className={`absolute left-3 z-10 hidden grid-cols-3 gap-1 max-[640px]:grid [@media(pointer:coarse)]:grid ${className}`}>
    {button("Avancer", "↑", 0, -1, "col-start-2 row-start-1")}
    {button("Gauche", "←", -1, 0, "col-start-1 row-start-2")}
    {button("Reculer", "↓", 0, 1, "col-start-2 row-start-2")}
    {button("Droite", "→", 1, 0, "col-start-3 row-start-2")}
  </div>;
}
