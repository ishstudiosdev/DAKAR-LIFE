"use client";

import { getZone } from "@/lib/map-data";
import { NpcWanderer2D } from "../npc-wanderer-2d";

const zone = getZone("yoff");

const housePositions: [number, number][] = [
  [-50, -35], [-20, -48], [15, -40], [48, -28], [0, -10],
];
const boatPositions: [number, number][] = [[-40, 35], [40, 40]];

export function YoffZone({ onClick }: { onClick: () => void }) {
  const [cx, cy] = zone.position;
  return (
    <g onClick={onClick} className="map-zone" style={{ cursor: "pointer" }}>
      <circle cx={cx} cy={cy} r={zone.radius} fill={zone.color} />
      <circle cx={cx} cy={cy} r={zone.radius} fill="none" stroke="#4a3220" strokeWidth={6} />

      {housePositions.map(([dx, dy], i) => (
        <g key={i} transform={`translate(${cx + dx}, ${cy + dy})`}>
          <rect x={-10} y={0} width={20} height={16} fill="#8a5b37" />
          <path d="M-13 0 L0 -14 L13 0 Z" fill="#2f6a8f" />
          {i === 0 && (
            <>
              <rect x={6} y={-20} width={3} height={10} fill="#5a3d22" />
              <circle className="chimney-smoke" cx={7.5} cy={-24} r={3} fill="#cfcfcf" opacity={0.6} />
            </>
          )}
        </g>
      ))}

      {boatPositions.map(([dx, dy], i) => (
        <g key={i} transform={`translate(${cx + dx}, ${cy + dy})`}>
          <rect x={-14} y={0} width={28} height={9} rx={4} fill="#c9833f" />
          <rect x={-1} y={-16} width={2} height={16} fill="#4a3a28" />
        </g>
      ))}

      <text x={cx} y={cy - zone.radius - 14} textAnchor="middle" style={{ fill: "#fff", fontSize: 15, fontWeight: 900 }}>
        Yoff
      </text>

      <NpcWanderer2D zone={zone} seed={40} />
      <NpcWanderer2D zone={zone} seed={41} />
      <NpcWanderer2D zone={zone} seed={42} />
    </g>
  );
}
