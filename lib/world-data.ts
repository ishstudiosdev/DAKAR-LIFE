import { locations } from "./data";

export type PlatformId =
  | "centre-ville"
  | "plateau"
  | "sandaga"
  | "almadies"
  | "yoff"
  | "grand-theatre";

export type Platform = {
  id: PlatformId;
  name: string;
  position: [number, number, number];
  radius: number;
  color: string;
  accent: string;
  description: string;
};

export const PLATFORMS: Platform[] = [
  {
    id: "centre-ville",
    name: "Centre Ville Park",
    position: [0, 0, 0],
    radius: 9,
    color: "#2d6a4f",
    accent: "#e8c468",
    description: "Le parc central ou tout Dakar se retrouve.",
  },
  {
    id: "plateau",
    name: "Plateau",
    position: [-20, 0, -16],
    radius: 8,
    color: "#2b3a52",
    accent: "#8fa0b8",
    description: "Bureaux, ministeres et grandes ambitions.",
  },
  {
    id: "sandaga",
    name: "Sandaga Market",
    position: [20, 0, -16],
    radius: 8.5,
    color: "#e8a72f",
    accent: "#d14e3b",
    description: "Le grand marche, ses tissus et ses bonnes affaires.",
  },
  {
    id: "almadies",
    name: "Almadies",
    position: [-20, 0, 16],
    radius: 8,
    color: "#2f9c9a",
    accent: "#eaf4f1",
    description: "Ocean, restaurants et vie nocturne.",
  },
  {
    id: "yoff",
    name: "Yoff",
    position: [0, 0, 24],
    radius: 7,
    color: "#7a5a3c",
    accent: "#2f6a8f",
    description: "Peche, plage et traditions leboues.",
  },
  {
    id: "grand-theatre",
    name: "Grand Theatre",
    position: [20, 0, 16],
    radius: 8,
    color: "#5b3178",
    accent: "#e8c468",
    description: "Lumieres, scene et soirees animees.",
  },
];

export const HUB_ID: PlatformId = "centre-ville";

export function getPlatform(id: PlatformId): Platform {
  const found = PLATFORMS.find((p) => p.id === id);
  if (!found) throw new Error(`Unknown platform id: ${id}`);
  return found;
}

export function platformByName(name: string): Platform | undefined {
  return PLATFORMS.find((p) => p.name === name);
}

/** Point on a platform's edge facing the hub, where its bridge meets it. */
export function bridgeEntry(platform: Platform): [number, number, number] {
  if (platform.id === HUB_ID) return platform.position;
  const hub = getPlatform(HUB_ID);
  const dx = hub.position[0] - platform.position[0];
  const dz = hub.position[2] - platform.position[2];
  const len = Math.hypot(dx, dz) || 1;
  return [
    platform.position[0] + (dx / len) * platform.radius,
    0,
    platform.position[2] + (dz / len) * platform.radius,
  ];
}

/** Waypoints to walk from one platform to another (star topology via the hub). */
export function travelPath(
  from: PlatformId,
  to: PlatformId,
): [number, number, number][] {
  if (from === to) return [];
  const fromP = getPlatform(from);
  const toP = getPlatform(to);
  if (from === HUB_ID) return [bridgeEntry(toP), toP.position];
  if (to === HUB_ID) return [bridgeEntry(fromP), toP.position];
  return [
    bridgeEntry(fromP),
    getPlatform(HUB_ID).position,
    bridgeEntry(toP),
    toP.position,
  ];
}

/** Clamp a local-movement target to stay within a platform's circular bounds. */
export function clampToPlatform(
  x: number,
  z: number,
  platform: Platform,
): [number, number] {
  const dx = x - platform.position[0];
  const dz = z - platform.position[2];
  const dist = Math.hypot(dx, dz);
  const maxDist = platform.radius - 0.6;
  if (dist <= maxDist || dist === 0) return [x, z];
  const scale = maxDist / dist;
  return [
    platform.position[0] + dx * scale,
    platform.position[2] + dz * scale,
  ];
}

export type LockedDistrict = {
  name: string;
  position: [number, number, number];
  cost: number;
  color: string;
};

const activeBaseNames = new Set(["Sandaga", "Plateau", "Almadies", "Yoff"]);

export const LOCKED_DISTRICTS: LockedDistrict[] = locations
  .filter((l) => !activeBaseNames.has(l.name))
  .map((l, i, arr) => {
    const angle = (i / arr.length) * Math.PI * 2;
    const distance = 70;
    return {
      name: l.name,
      position: [
        Math.cos(angle) * distance,
        0,
        Math.sin(angle) * distance,
      ] as [number, number, number],
      cost: l.cost,
      color: l.tone,
    };
  });
