import { locations } from "./data";

export type ZoneId =
  | "centre-ville"
  | "plateau"
  | "sandaga"
  | "almadies"
  | "yoff"
  | "grand-theatre";

export type Zone = {
  id: ZoneId;
  name: string;
  position: [number, number]; // SVG viewBox units, 0..1000
  spawn: [number, number];    // where the player stands on arrival — clear of decorative props
  radius: number;
  color: string;
  accent: string;
  description: string;
};

export const ZONES: Zone[] = [
  {
    id: "centre-ville",
    name: "Centre Ville Park",
    position: [500, 500],
    spawn: [500, 560],
    radius: 130,
    color: "#2d6a4f",
    accent: "#e8c468",
    description: "Le parc central ou tout Dakar se retrouve.",
  },
  {
    id: "plateau",
    name: "Plateau",
    position: [230, 230],
    spawn: [230, 290],
    radius: 110,
    color: "#2b3a52",
    accent: "#8fa0b8",
    description: "Bureaux, ministeres et grandes ambitions.",
  },
  {
    id: "sandaga",
    name: "Sandaga Market",
    position: [770, 230],
    spawn: [770, 290],
    radius: 120,
    color: "#e8a72f",
    accent: "#d14e3b",
    description: "Le grand marche, ses tissus et ses bonnes affaires.",
  },
  {
    id: "almadies",
    name: "Almadies",
    position: [230, 770],
    spawn: [230, 690],
    radius: 110,
    color: "#2f9c9a",
    accent: "#eaf4f1",
    description: "Ocean, restaurants et vie nocturne.",
  },
  {
    id: "yoff",
    name: "Yoff",
    position: [500, 900],
    spawn: [500, 850],
    radius: 95,
    color: "#7a5a3c",
    accent: "#2f6a8f",
    description: "Peche, plage et traditions leboues.",
  },
  {
    id: "grand-theatre",
    name: "Grand Theatre",
    position: [770, 770],
    spawn: [770, 850],
    radius: 110,
    color: "#5b3178",
    accent: "#e8c468",
    description: "Lumieres, scene et soirees animees.",
  },
];

export const HUB_ID: ZoneId = "centre-ville";

export function getZone(id: ZoneId): Zone {
  const found = ZONES.find((z) => z.id === id);
  if (!found) throw new Error(`Unknown zone id: ${id}`);
  return found;
}

const nameAliases: Record<string, ZoneId> = {
  // The character-creation wizard's neighborhood option is "Sandaga";
  // the zone's display name is "Sandaga Market". Without this alias,
  // picking "Sandaga" would silently fall through to the hub.
  Sandaga: "sandaga",
};

export function zoneByName(name: string): Zone | undefined {
  const direct = ZONES.find((z) => z.name === name);
  if (direct) return direct;
  const aliasId = nameAliases[name];
  return aliasId ? getZone(aliasId) : undefined;
}

/** Point on a zone's edge facing the hub, where its road meets it. */
export function bridgeEntry(zone: Zone): [number, number] {
  if (zone.id === HUB_ID) return zone.position;
  const hub = getZone(HUB_ID);
  const dx = hub.position[0] - zone.position[0];
  const dy = hub.position[1] - zone.position[1];
  const len = Math.hypot(dx, dy) || 1;
  return [
    zone.position[0] + (dx / len) * zone.radius,
    zone.position[1] + (dy / len) * zone.radius,
  ];
}

/** Waypoints to walk from one zone to another (star topology via the hub). */
export function travelPath(from: ZoneId, to: ZoneId): [number, number][] {
  if (from === to) return [];
  const fromZ = getZone(from);
  const toZ = getZone(to);
  if (from === HUB_ID) return [bridgeEntry(toZ), toZ.spawn];
  if (to === HUB_ID) return [bridgeEntry(fromZ), toZ.spawn];
  return [bridgeEntry(fromZ), getZone(HUB_ID).position, bridgeEntry(toZ), toZ.spawn];
}

/** Clamp a local-movement target to stay within a zone's circular bounds. */
export function clampToZone(x: number, y: number, zone: Zone): [number, number] {
  const dx = x - zone.position[0];
  const dy = y - zone.position[1];
  const dist = Math.hypot(dx, dy);
  const maxDist = zone.radius - 15;
  if (dist <= maxDist || dist === 0) return [x, y];
  const scale = maxDist / dist;
  return [zone.position[0] + dx * scale, zone.position[1] + dy * scale];
}

export type LockedDistrict = {
  name: string;
  position: [number, number];
  cost: number;
  color: string;
};

const activeBaseNames = new Set(["Sandaga", "Plateau", "Almadies", "Yoff"]);

export const LOCKED_DISTRICTS: LockedDistrict[] = locations
  .filter((l) => !activeBaseNames.has(l.name))
  .map((l, i, arr) => {
    const angle = (i / arr.length) * Math.PI * 2;
    const ringRadius = 600;
    return {
      name: l.name,
      position: [500 + Math.cos(angle) * ringRadius, 500 + Math.sin(angle) * ringRadius] as [number, number],
      cost: l.cost,
      color: l.tone,
    };
  });
