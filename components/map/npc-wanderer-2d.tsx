"use client";

import { useEffect, useRef, useState } from "react";
import { Avatar, type AvatarAppearance } from "@/components/avatar/avatar";
import type { Zone } from "@/lib/map-data";

const palette: AvatarAppearance[] = [
  { skinTone: "#70402b", outfitColor: "#d99f28", hairStyle: "braids", hairColor: "#150d09" },
  { skinTone: "#965b3b", outfitColor: "#1d7657", hairStyle: "short", hairColor: "#140c08" },
  { skinTone: "#4d291d", outfitColor: "#cc5d43", hairStyle: "afro", hairColor: "#100a08" },
  { skinTone: "#815035", outfitColor: "#3274a0", hairStyle: "bald" },
  { skinTone: "#9b5e3c", outfitColor: "#8d3d2f", hairStyle: "dreads", hairColor: "#1a0f08" },
];

function randomPointIn(zone: Zone): [number, number] {
  const angle = Math.random() * Math.PI * 2;
  const dist = Math.random() * Math.max(10, zone.radius - 25);
  return [zone.position[0] + Math.cos(angle) * dist, zone.position[1] + Math.sin(angle) * dist];
}

export function NpcWanderer2D({ zone, seed }: { zone: Zone; seed: number }) {
  const [pos, setPos] = useState<[number, number]>(() => randomPointIn(zone));
  const [walking, setWalking] = useState(false);
  const posRef = useRef(pos);
  const target = useRef<[number, number]>(pos);
  const idleUntil = useRef(0);
  const walkingRef = useRef(false);

  // All retarget/idle/walking decisions happen as sibling statements in
  // this one interval tick, never nested inside setPos's functional
  // updater — the same anti-pattern this project's orchestrator rewrite
  // (Task 12) avoids for the travel waypoint queue.
  useEffect(() => {
    const t = setInterval(() => {
      const now = performance.now() / 1000;
      if (now < idleUntil.current) return;
      const [x, y] = posRef.current;
      const [tx, ty] = target.current;
      const dx = tx - x;
      const dy = ty - y;
      const dist = Math.hypot(dx, dy);
      if (dist < 3) {
        idleUntil.current = now + 2 + Math.random() * 3;
        target.current = randomPointIn(zone);
        if (walkingRef.current) {
          walkingRef.current = false;
          setWalking(false);
        }
        return;
      }
      if (!walkingRef.current) {
        walkingRef.current = true;
        setWalking(true);
      }
      const step = 1.4;
      const next: [number, number] = [x + (dx / dist) * step, y + (dy / dist) * step];
      posRef.current = next;
      setPos(next);
    }, 60);
    return () => clearInterval(t);
  }, [zone]);

  // Avatar's own viewBox is "0 0 100 170", so at size=28 it renders a
  // 28x47.6 box with its top-left corner at the translate point, not
  // centered on it. Offsetting by roughly half-width/half-head-height
  // centers the character reasonably on the wander position without
  // needing exact centroid math.
  return (
    <g style={{ transition: "transform 60ms linear" }} transform={`translate(${pos[0] - 14}, ${pos[1] - 24})`}>
      <Avatar appearance={palette[seed % palette.length]} size={28} animation={walking ? "walk" : "idle"} />
    </g>
  );
}
