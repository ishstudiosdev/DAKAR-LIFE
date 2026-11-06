import { EDITOR_STORAGE_KEY } from "./dakar-editor-data";

export type CityKey = "dakar" | "dakar2" | "partner";
export const CITY_PROFILES = {
  dakar: { key: "dakar", name: "Original Dakar", storageKey: EDITOR_STORAGE_KEY, projectUrl: "/maps/dakar-editor.json", defaultUrl: null, previewUrl: "/game/dakar", editorUrl: "/dev/map", apiUrl: "/api/dev/map" },
  dakar2: { key: "dakar2", name: "Dakar 2", storageKey: "dakarlife-dakar2-scene-v1", projectUrl: "/maps/dakar2-editor.json", defaultUrl: "/maps/dakar2-editor.default.json", previewUrl: "/game/dakar2", editorUrl: "/dev/map/dakar2", apiUrl: "/api/dev/map?city=dakar2" },
  partner: { key: "partner", name: "Partner Dakar", storageKey: "dakarlife-partner-scene-v1", projectUrl: "/maps/partner-editor.json", defaultUrl: "/maps/partner-editor.default.json", previewUrl: "/game/partner", editorUrl: "/dev/map/partner", apiUrl: "/api/dev/map?city=partner" },
} as const;

/** URL values never become filesystem paths. */
export function parseCityKey(value?: string | null): CityKey {
  if (value === undefined || value === null || value === "dakar") return "dakar";
  if (value === "dakar2") return "dakar2";
  if (value === "partner") return "partner";
  throw new Error("Unknown city. Choose an available city from the map editor.");
}
export function cityProfile(key: CityKey) { return CITY_PROFILES[key]; }
