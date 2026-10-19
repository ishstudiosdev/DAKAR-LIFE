import { BEACH_SECTIONS, districtAt, type Point } from "./isometric-world";
import type { Ambience } from "./sound";

/** Surf belongs to the shoreline, not an entire coastal district. */
export function world3DAmbienceAt(point: Point): Ambience {
  const nearShore = BEACH_SECTIONS.some((beach) => {
    const dx = Math.max(beach.x - point.x, 0, point.x - (beach.x + beach.w));
    const dy = Math.max(beach.y - point.y, 0, point.y - (beach.y + beach.d));
    return Math.hypot(dx, dy) <= 4;
  });
  if (nearShore) return "shore";
  const district = districtAt(point).id;
  return district === "almadies" ? "coastal-city" : district;
}
