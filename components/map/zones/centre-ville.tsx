"use client";

import { getZone } from "@/lib/map-data";
import { NpcWanderer2D } from "../npc-wanderer-2d";

const zone = getZone("centre-ville");

export function CentreVilleZone({ onClick }: { onClick: () => void }) {
  const [cx, cy] = zone.position;
  return (
    <g onClick={onClick} className="map-zone" style={{ cursor: "pointer" }}>
      <circle cx={cx} cy={cy} r={zone.radius} fill={zone.color} />
      <circle cx={cx} cy={cy} r={zone.radius} fill="none" stroke="#1e4a35" strokeWidth={6} />

      {/* fountain, offset from the spawn point */}
      <circle cx={cx} cy={cy - 60} r={30} fill={zone.accent} />
      <circle cx={cx} cy={cy - 60} r={20} fill="#6fc7d8" opacity={0.85} />
      <circle cx={cx} cy={cy - 60} r={4} fill="#d4a94a" />

      {/* trees */}
      {[[-70, -30], [70, -30], [-70, 40], [70, 40], [-40, 80], [40, -90]].map(([dx, dy], i) => (
        <g key={i} transform={`translate(${cx + dx}, ${cy + dy})`}>
          <rect x={-3} y={0} width={6} height={14} fill="#5a3d22" />
          <circle cx={0} cy={-6} r={14} fill="#2c7a49" />
        </g>
      ))}

      {/* benches */}
      {[[-45, 0], [45, 0]].map(([dx, dy], i) => (
        <rect key={i} x={cx + dx - 14} y={cy + dy} width={28} height={8} rx={3} fill="#8a5b37" />
      ))}

      <text x={cx} y={cy - zone.radius - 14} textAnchor="middle" style={{ fill: "#fff", fontSize: 15, fontWeight: 900 }}>
        Centre Ville Park
      </text>

      <NpcWanderer2D zone={zone} seed={0} />
      <NpcWanderer2D zone={zone} seed={1} />
      <NpcWanderer2D zone={zone} seed={2} />
      <NpcWanderer2D zone={zone} seed={3} />
    </g>
  );
}
