import { DISTRICTS, type NeighborhoodId } from "./isometric-world";

/** Four-angle infill architecture, separate from the six landmarks and first
 * two authored lots in each district. The map key is an exact world footprint
 * origin so camera rotation cannot silently pick another building. */
export const INFILL_FAMILIES: Record<NeighborhoodId, readonly [string, string]> = {
  "centre-ville": ["centre-balcony", "centre-courtyard"],
  sandaga: ["sandaga-terrace", "sandaga-brick"],
  plateau: ["plateau-glass", "plateau-bureau"],
  almadies: ["almadies-terrace", "almadies-courtyard"],
  yoff: ["yoff-courtyard", "yoff-lodge"],
  "grand-theatre": ["theatre-arcade", "theatre-brise"],
};

export const SECONDARY_ART_LOTS: Record<NeighborhoodId, string> = {
  "centre-ville": "55,4",
  sandaga: "31,39",
  plateau: "56,39",
  almadies: "15,4",
  yoff: "82,4",
  "grand-theatre": "97,39",
};

export const footprintKey = ({ x, y }: { x: number; y: number }) => `${x},${y}`;

/** Every remaining block and Plateau tower receives a named art family. */
export const INFILL_ART_LOTS = new Map<string, string>();
for (const district of DISTRICTS) {
  const primary = district.props
    .filter((prop) => prop.kind === "block" && prop.w >= 4 && prop.d >= 4)
    .sort(
      (a, b) =>
        Math.hypot(a.x - district.spawn.x, a.y - district.spawn.y) -
        Math.hypot(b.x - district.spawn.x, b.y - district.spawn.y),
    )[0];
  const remaining = district.props
    .filter(
      (prop) =>
        (prop.kind === "block" || prop.kind === "tower") &&
        footprintKey(prop) !== footprintKey(primary ?? { x: -1, y: -1 }) &&
        footprintKey(prop) !== SECONDARY_ART_LOTS[district.id],
    )
    .sort((a, b) => a.x - b.x || a.y - b.y);
  remaining.forEach((prop, index) => {
    INFILL_ART_LOTS.set(footprintKey(prop), INFILL_FAMILIES[district.id][index % 2]);
  });
}
