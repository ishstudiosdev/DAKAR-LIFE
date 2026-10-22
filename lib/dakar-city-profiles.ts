import { EDITOR_STORAGE_KEY } from "./dakar-editor-data";
export type CityKey = "dakar";
export const CITY_PROFILES = {
  dakar: { key: "dakar", name: "Original Dakar", storageKey: EDITOR_STORAGE_KEY, projectUrl: "/maps/dakar-editor.json", defaultUrl: null as string | null, previewUrl: "/game/dakar", editorUrl: "/dev/map", apiUrl: "/api/dev/map" },
} as const;
export function parseCityKey(value?: string | null): CityKey {
  if (value === undefined || value === null || value === "dakar") return "dakar";
  throw new Error("This checkout includes only the original Dakar city.");
}
export function cityProfile(key: CityKey) { return CITY_PROFILES[key]; }
