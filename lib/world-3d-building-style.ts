import { districtAt, type NeighborhoodId, type Place } from "./isometric-world";

type BuildingStyle = { district: NeighborhoodId; wall: string; roof: string; trim: string; accent: string; glass: string };

const DISTRICT_STYLES: Record<NeighborhoodId, Omit<BuildingStyle, "district">> = {
  "centre-ville": { wall: "#cbc5ad", roof: "#c8ae84", trim: "#eee0bd", accent: "#54745b", glass: "#527e82" },
  sandaga: { wall: "#c9906c", roof: "#a75d45", trim: "#f0cb9c", accent: "#416d61", glass: "#4f8488" },
  plateau: { wall: "#c3d0ca", roof: "#899e9e", trim: "#ecdfc4", accent: "#5a766f", glass: "#406d83" },
  almadies: { wall: "#e3d6bd", roof: "#ae9a7e", trim: "#f8e9c9", accent: "#3f7775", glass: "#568fa0" },
  yoff: { wall: "#dac09c", roof: "#ae785d", trim: "#f5ddad", accent: "#427c88", glass: "#4b8898" },
  "grand-theatre": { wall: "#d5c1c7", roof: "#a8859b", trim: "#f2decb", accent: "#785e7a", glass: "#6a7c91" },
};

/** District identity is data-driven; a place's own color still tints its walls. */
export function world3DBuildingStyle(place: Place): BuildingStyle {
  const district = districtAt({ x: place.x + place.w / 2, y: place.y + place.d / 2 }).id;
  return { district, ...DISTRICT_STYLES[district] };
}
