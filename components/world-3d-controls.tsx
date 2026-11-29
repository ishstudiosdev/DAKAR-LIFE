"use client";

import { useEffect, useRef, type MutableRefObject, type PointerEvent } from "react";

export type MovementInput = { x: number; y: number };

/** Held pointer controls share the same camera-relative movement as WASD. */
export function World3DControls({ input, disabled = false, className = "bottom-48" }: { input: MutableRefObject<MovementInput>; disabled?: boolean; className?: string }) {
  const held = useRef(new Map<number, MovementInput>());
  const sync = () => {
    let x = 0, y = 0;
    for (const direction of held.current.values()) { x += direction.x; y += direction.y; }
    input.current = { x: Math.sign(x), y: Math.sign(y) };
  };
  const release = (event: PointerEvent<HTMLButtonElement>) => {
    if (held.current.delete(event.pointerId)) sync();
  };
  useEffect(() => {
    const pointers = held.current;
    const reset = () => { pointers.clear(); input.current = { x: 0, y: 0 }; };
    if (disabled) reset();
    window.addEventListener('blur', reset);
    return () => { window.removeEventListener('blur', reset); reset(); };
  }, [disabled, input]);
  const button = (label: string, glyph: string, x: number, y: number, className: string) => <button
    type="button"
    aria-label={label}
    disabled={disabled}
    className={`grid size-12 select-none place-items-center rounded-xl border border-white/15 bg-[#17221f]/90 text-xl font-semibold text-white shadow-lg touch-none active:bg-[#d8aa73] active:text-[#17221f] disabled:opacity-40 ${className}`}
    onPointerDown={(event) => { event.preventDefault(); event.currentTarget.setPointerCapture(event.pointerId); held.current.set(event.pointerId, { x, y }); sync(); }}
    onPointerUp={release}
    onPointerCancel={release}
    onLostPointerCapture={release}
  >{glyph}</button>;
  return <div aria-label="Commandes de déplacement" className={`absolute left-3 z-10 hidden grid-cols-3 gap-1 max-[640px]:grid [@media(pointer:coarse)]:grid ${className}`}>
    {button("Avancer", "↑", 0, -1, "col-start-2 row-start-1")}
    {button("Gauche", "←", -1, 0, "col-start-1 row-start-2")}
    {button("Reculer", "↓", 0, 1, "col-start-2 row-start-2")}
    {button("Droite", "→", 1, 0, "col-start-3 row-start-2")}
  </div>;
}
