import { EDITOR_STORAGE_KEY } from "./dakar-editor-data";

export type CityKey = "dakar" | "topoexport" | "topoexport-0e170d";
export const CITY_PROFILES = {
  dakar: { key: "dakar", name: "Original Dakar", storageKey: EDITOR_STORAGE_KEY, projectUrl: "/maps/dakar-editor.json", defaultUrl: null, previewUrl: "/game/dakar", editorUrl: "/dev/map", apiUrl: "/api/dev/map" },
  topoexport: { key: "topoexport", name: "Mapped Dakar", storageKey: "dakarlife-topoexport-scene-v1", projectUrl: "/maps/topoexport-city.json", defaultUrl: "/maps/topoexport-city.default.json", previewUrl: "/game/topo", editorUrl: "/dev/map/topo", apiUrl: "/api/dev/map?city=topoexport" },
  "topoexport-0e170d": { key: "topoexport-0e170d", name: "Mapped Dakar 02", storageKey: "dakarlife-topoexport-0e170d-scene-v1", projectUrl: "/maps/topoexport-0e170d-city.json", defaultUrl: "/maps/topoexport-0e170d-city.default.json", previewUrl: "/game/topo-0e170d", editorUrl: "/dev/map/topo-0e170d", apiUrl: "/api/dev/map?city=topoexport-0e170d" },
} as const;

/** URL values never become filesystem paths. */
export function parseCityKey(value?: string | null): CityKey {
  if (value === undefined || value === null || value === "dakar") return "dakar";
  if (value === "topoexport") return "topoexport";
  if (value === "topoexport-0e170d") return "topoexport-0e170d";
  throw new Error("Unknown city. Choose an available city from the map editor.");
}
export function cityProfile(key: CityKey) { return CITY_PROFILES[key]; }
