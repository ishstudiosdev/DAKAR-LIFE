"use client";

import { getZone } from "@/lib/map-data";
import { NpcWanderer2D } from "../npc-wanderer-2d";

const zone = getZone("plateau");

const towers: { dx: number; dy: number; w: number; h: number }[] = [
  { dx: -55, dy: -20, w: 26, h: 60 },
  { dx: -10, dy: 10, w: 30, h: 85 },
  { dx: 35, dy: -30, w: 22, h: 48 },
  { dx: 60, dy: 25, w: 26, h: 65 },
];

export function PlateauZone({ onClick }: { onClick: () => void }) {
  const [cx, cy] = zone.position;
  return (
    <g onClick={onClick} className="map-zone" style={{ cursor: "pointer" }}>
      <circle cx={cx} cy={cy} r={zone.radius} fill={zone.color} />
      <circle cx={cx} cy={cy} r={zone.radius} fill="none" stroke="#182636" strokeWidth={6} />

      {towers.map((t, i) => (
        <g key={i} transform={`translate(${cx + t.dx}, ${cy + t.dy})`}>
          <rect x={-t.w / 2} y={-t.h} width={t.w} height={t.h} rx={2} fill={zone.accent} />
          {Array.from({ length: Math.floor(t.h / 14) }).map((_, row) => (
            <rect
              key={row}
              x={-t.w / 2 + 4}
              y={-t.h + 6 + row * 14}
              width={t.w - 8}
              height={6}
              fill="#ffe08a"
              opacity={0.7}
              className="window-flicker"
              style={{ animationDelay: `${(row + i) * 0.3}s` }}
            />
          ))}
        </g>
      ))}

      <text x={cx} y={cy - zone.radius - 14} textAnchor="middle" style={{ fill: "#fff", fontSize: 15, fontWeight: 900 }}>
        Plateau
      </text>

      <NpcWanderer2D zone={zone} seed={10} />
      <NpcWanderer2D zone={zone} seed={11} />
      <NpcWanderer2D zone={zone} seed={12} />
    </g>
  );
}
