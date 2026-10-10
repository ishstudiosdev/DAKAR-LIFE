"use client";

import { useRef, useState } from "react";
import { ZONES, LOCKED_DISTRICTS } from "@/lib/map-data";
import type { OnlinePlayer } from "@/lib/multiplayer";
import { Avatar, type AvatarAppearance } from "@/components/avatar/avatar";
import { LockedZoneMarker } from "./locked-zone-marker";
import { CentreVilleZone } from "./zones/centre-ville";
import { PlateauZone } from "./zones/plateau";
import { SandagaZone } from "./zones/sandaga";
import { AlmadiesZone } from "./zones/almadies";
import { YoffZone } from "./zones/yoff";
import { GrandTheatreZone } from "./zones/grand-theatre";

const HUB = ZONES.find((z) => z.id === "centre-ville")!;
// A zoom of 1 maps the 1000-unit viewBox 1:1 onto the viewport, which on a
// ~375px-wide phone renders avatars at ~10px and labels unreadably small.
// Default to a closer-in view so the map is actually usable without first
// having to zoom; MIN_ZOOM still allows zooming back out toward the 1:1
// view, MAX_ZOOM allows zooming in further than before.
const DEFAULT_ZOOM = 2.2;
const MIN_ZOOM = 1.2;
const MAX_ZOOM = 3.2;

export default function Map2D({
  appearance,
  playerPosition,
  walking,
  onlinePlayers = [],
  onZoneClick,
  onLockedClick,
}: {
  appearance: AvatarAppearance;
  playerPosition: [number, number];
  walking: boolean;
  onlinePlayers?: OnlinePlayer[];
  onZoneClick: (zoneName: string) => void;
  onLockedClick: (districtName: string) => void;
}) {
  const [zoom, setZoom] = useState(DEFAULT_ZOOM);
  const pinchStart = useRef<number | null>(null);

  const onTouchStart = (e: React.TouchEvent) => {
    if (e.touches.length === 2) {
      const [a, b] = [e.touches[0], e.touches[1]];
      pinchStart.current = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
    }
  };
  const onTouchMove = (e: React.TouchEvent) => {
    if (e.touches.length === 2 && pinchStart.current) {
      const [a, b] = [e.touches[0], e.touches[1]];
      const dist = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY);
      const delta = dist / pinchStart.current;
      setZoom((z) => Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, z * delta)));
      pinchStart.current = dist;
    }
  };
  const onTouchEnd = () => {
    pinchStart.current = null;
  };
  const onWheel = (e: React.WheelEvent) => {
    setZoom((z) => Math.min(MAX_ZOOM, Math.max(MIN_ZOOM, z - e.deltaY * 0.001)));
  };

  const [px, py] = playerPosition;
  const translateX = 500 - px;
  const translateY = 500 - py;

  return (
    <div
      className="dakar-map h-full w-full overflow-hidden"
      onTouchStart={onTouchStart}
      onTouchMove={onTouchMove}
      onTouchEnd={onTouchEnd}
      onWheel={onWheel}
    >
      <svg viewBox="0 0 1000 1000" className="h-full w-full">
        <g
          style={{ transition: "transform 120ms linear", transformOrigin: "500px 500px" }}
          transform={`scale(${zoom}) translate(${translateX}, ${translateY})`}
        >
          {LOCKED_DISTRICTS.map((d) => (
            <LockedZoneMarker key={d.name} district={d} onClick={onLockedClick} />
          ))}

          <Roads />

          <CentreVilleZone onClick={() => onZoneClick("Centre Ville Park")} />
          <PlateauZone onClick={() => onZoneClick("Plateau")} />
          <SandagaZone onClick={() => onZoneClick("Sandaga Market")} />
          <AlmadiesZone onClick={() => onZoneClick("Almadies")} />
          <YoffZone onClick={() => onZoneClick("Yoff")} />
          <GrandTheatreZone onClick={() => onZoneClick("Grand Theatre")} />

          <g
            style={{ transition: "transform 120ms linear" }}
            transform={`translate(${px}, ${py})`}
          >
            <g transform="translate(-14, -24)">
              <Avatar appearance={appearance} size={28} animation={walking ? "walk" : "idle"} />
            </g>
          </g>

          {onlinePlayers.slice(0, 12).map((p, i) => (
            <NetworkAvatar key={p.id} player={p} fallback={i} />
          ))}
        </g>
      </svg>
    </div>
  );
}

function Roads() {
  return (
    <>
      <g stroke="#c9a26a" strokeWidth={26} strokeLinecap="round" opacity={0.85}>
        {ZONES.filter((z) => z.id !== "centre-ville").map((z) => (
          <line key={z.id} x1={HUB.position[0]} y1={HUB.position[1]} x2={z.position[0]} y2={z.position[1]} />
        ))}
      </g>
      {/* Cars render as siblings of the stroked road <g>, not inside it —
          an inherited 26-unit road-colored stroke on a 10x6 car rect
          painted a blob the same color as the road, hiding it entirely. */}
      <Car points={[HUB.position, ZONES[2].position]} duration={9} />
      <Car points={[HUB.position, ZONES[4].position]} duration={7} />
    </>
  );
}

function Car({ points, duration }: { points: [number, number][]; duration: number }) {
  const id = `car-path-${points.map((p) => p.join(",")).join("-")}`;
  return (
    <>
      <path id={id} d={`M ${points[0][0]} ${points[0][1]} L ${points[1][0]} ${points[1][1]}`} fill="none" stroke="none" />
      <rect width={10} height={6} rx={2} fill="#2a1810" stroke="none">
        <animateMotion dur={`${duration}s`} repeatCount="indefinite">
          <mpath href={`#${id}`} />
        </animateMotion>
      </rect>
    </>
  );
}

function NetworkAvatar({ player, fallback }: { player: OnlinePlayer; fallback: number }) {
  const x = Number.isFinite(player.position_x) ? player.position_x : HUB.position[0] + (fallback % 2 ? 30 : -30);
  const y = Number.isFinite(player.position_z) ? player.position_z : HUB.position[1] + 40 - fallback * 10;
  return (
    <g style={{ transition: "transform 200ms linear" }} transform={`translate(${x - 14}, ${y - 24})`}>
      <Avatar
        appearance={{
          skinTone: player.skin_tone,
          outfitColor: player.outfit_color,
          hairStyle: player.hair_style as AvatarAppearance["hairStyle"],
          hairColor: player.hair_color,
          eyeShape: player.eye_shape as AvatarAppearance["eyeShape"],
        }}
        size={26}
        animation="idle"
      />
    </g>
  );
}
