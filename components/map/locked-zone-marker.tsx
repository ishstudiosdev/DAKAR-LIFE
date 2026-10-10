"use client";

import type { LockedDistrict } from "@/lib/map-data";

export function LockedZoneMarker({
  district,
  onClick,
}: {
  district: LockedDistrict;
  onClick: (name: string) => void;
}) {
  const [cx, cy] = district.position;
  return (
    <g
      onClick={() => onClick(district.name)}
      style={{ cursor: "pointer" }}
      opacity={0.55}
    >
      <circle cx={cx} cy={cy} r={55} fill={district.color} opacity={0.5} />
      <circle cx={cx} cy={cy} r={55} fill="none" stroke="#2a241e" strokeWidth={3} strokeDasharray="6 5" />
      <text x={cx} y={cy - 4} textAnchor="middle" style={{ fill: "#2a241e", fontSize: 18, fontWeight: 900 }}>
        🔒
      </text>
      <text x={cx} y={cy + 16} textAnchor="middle" style={{ fill: "#2a241e", fontSize: 11, fontWeight: 700 }}>
        {district.name}
      </text>
      <text x={cx} y={cy + 30} textAnchor="middle" style={{ fill: "#2a241e", fontSize: 9 }}>
        Bientôt
      </text>
    </g>
  );
}
