"use client";

import { getZone } from "@/lib/map-data";
import { NpcWanderer2D } from "../npc-wanderer-2d";

const zone = getZone("almadies");

const palmPositions: [number, number][] = [
  [-55, -40], [55, -40], [-55, 45], [55, 45],
];
// dy values keep every building's top edge well south of the spawn
// point (zone.spawn is 80 units north of center) — a direct fix for the
// class of bug this plan's Review Focus calls out (player spawning
// inside a decorative prop).
const buildingPositions: [number, number, number][] = [
  [-15, 10, 46], [10, 35, 58], [35, -10, 36],
];

export function AlmadiesZone({ onClick }: { onClick: () => void }) {
  const [cx, cy] = zone.position;
  return (
    <g onClick={onClick} className="map-zone" style={{ cursor: "pointer" }}>
      <circle cx={cx} cy={cy} r={zone.radius} fill={zone.color} />
      {/* ocean edge, offset so it doesn't cover the spawn point (80 units north of center) */}
      <path
        d={`M ${cx - zone.radius} ${cy + zone.radius * 0.5} A ${zone.radius} ${zone.radius} 0 0 0 ${cx + zone.radius} ${cy + zone.radius * 0.5}`}
        fill="#3fa0b8"
        opacity={0.6}
      />
      <circle cx={cx} cy={cy} r={zone.radius} fill="none" stroke="#1f6d6b" strokeWidth={6} />

      {buildingPositions.map(([dx, dy, h], i) => (
        <rect key={i} x={cx + dx - 11} y={cy + dy - h} width={22} height={h} rx={3} fill={zone.accent} />
      ))}

      {palmPositions.map(([dx, dy], i) => (
        <g key={i} transform={`translate(${cx + dx}, ${cy + dy})`}>
          <rect x={-2.5} y={-28} width={5} height={28} fill="#73502e" />
          <circle cx={0} cy={-32} r={12} fill="#2c7a49" />
        </g>
      ))}

      <text x={cx} y={cy - zone.radius - 14} textAnchor="middle" style={{ fill: "#fff", fontSize: 15, fontWeight: 900 }}>
        Almadies
      </text>

      <NpcWanderer2D zone={zone} seed={30} />
      <NpcWanderer2D zone={zone} seed={31} />
      <NpcWanderer2D zone={zone} seed={32} />
    </g>
  );
}
