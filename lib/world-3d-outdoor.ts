import type { Place } from "./isometric-world";

export type OutdoorMarker = "surf" | "fishing" | "training" | "gathering";

const MARKERS: Record<string, OutdoorMarker> = {
  "beach-ngor": "surf",
  "beach-yoff": "fishing",
  "beach-sport": "training",
};

/** Outdoor activities need visible landmarks even though they have no building. */
export function outdoorMarker(place: Place): OutdoorMarker | null {
  return place.outdoor ? MARKERS[place.id] ?? "gathering" : null;
}
