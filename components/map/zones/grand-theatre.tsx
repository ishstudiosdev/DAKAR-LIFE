"use client";

import { getZone } from "@/lib/map-data";
import { NpcWanderer2D } from "../npc-wanderer-2d";

const zone = getZone("grand-theatre");

// Stage lights pulse via CSS (window-flicker reused at a faster rate
// through inline animationDuration) rather than a real light source —
// there is no lighting model in 2D SVG, so "always lit" simply means
// these shapes are always drawn at full opacity/color, pulsing for life.
const lightColors = ["#ff5fb0", "#ffd34d", "#5fe0ff", "#9a6bff"];

export function GrandTheatreZone({ onClick }: { onClick: () => void }) {
  const [cx, cy] = zone.position;
  return (
    <g onClick={onClick} className="map-zone" style={{ cursor: "pointer" }}>
      <circle cx={cx} cy={cy} r={zone.radius} fill={zone.color} />
      <circle cx={cx} cy={cy} r={zone.radius} fill="none" stroke="#2f1a40" strokeWidth={6} />

      {/* building, offset up from the spawn point at [cx, cy+80] */}
      <rect x={cx - 48} y={cy - 60} width={96} height={70} rx={4} fill="#5b3178" />
      <rect x={cx - 30} y={cy - 40} width={60} height={24} fill={zone.accent} opacity={0.9} />

      {lightColors.map((color, i) => (
        <circle
          key={color}
          cx={cx - 45 + i * 30}
          cy={cy + 20}
          r={6}
          fill={color}
          className="window-flicker"
          style={{ animationDuration: "1.1s", animationDelay: `${i * 0.15}s` }}
        />
      ))}

      <text x={cx} y={cy - zone.radius - 14} textAnchor="middle" style={{ fill: "#fff", fontSize: 15, fontWeight: 900 }}>
        Grand Theatre
      </text>

      <NpcWanderer2D zone={zone} seed={50} />
      <NpcWanderer2D zone={zone} seed={51} />
      <NpcWanderer2D zone={zone} seed={52} />
    </g>
  );
}
