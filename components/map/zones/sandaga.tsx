"use client";

import { getZone } from "@/lib/map-data";
import { NpcWanderer2D } from "../npc-wanderer-2d";

const zone = getZone("sandaga");

const stallPositions: [number, number][] = [
  [-60, -50], [-30, -60], [0, -55], [30, -60], [60, -50],
  [-55, 30], [-20, 35], [15, 30], [50, 35],
];
const awningColors = ["#e6ad27", "#d14e3b", "#24785b", "#e8c064"];

export function SandagaZone({ onClick }: { onClick: () => void }) {
  const [cx, cy] = zone.position;
  return (
    <g onClick={onClick} className="map-zone" style={{ cursor: "pointer" }}>
      <circle cx={cx} cy={cy} r={zone.radius} fill={zone.color} />
      <circle cx={cx} cy={cy} r={zone.radius} fill="none" stroke="#a66a18" strokeWidth={6} />

      {/* Position via an outer <g transform>, flutter via an inner <g
          className>. A CSS animation on `transform` (the flutter) fully
          replaces an element's own `transform` attribute rather than
          composing with it — putting both on the same <g> silently drops
          the translate and collapses every stall to the same spot. */}
      {stallPositions.map(([dx, dy], i) => (
        <g key={i} transform={`translate(${cx + dx}, ${cy + dy})`}>
          <g
            className="stall-flutter"
            style={{ animationDelay: `${i * 0.2}s`, transformBox: "fill-box", transformOrigin: "center" }}
          >
            <rect x={-12} y={0} width={24} height={16} fill="#77502f" />
            <rect x={-15} y={-6} width={30} height={7} rx={2} fill={awningColors[i % awningColors.length]} />
          </g>
        </g>
      ))}

      <text x={cx} y={cy - zone.radius - 14} textAnchor="middle" style={{ fill: "#fff", fontSize: 15, fontWeight: 900 }}>
        Sandaga Market
      </text>

      <NpcWanderer2D zone={zone} seed={20} />
      <NpcWanderer2D zone={zone} seed={21} />
      <NpcWanderer2D zone={zone} seed={22} />
      <NpcWanderer2D zone={zone} seed={23} />
      <NpcWanderer2D zone={zone} seed={24} />
    </g>
  );
}
