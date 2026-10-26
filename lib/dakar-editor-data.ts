/** Portable developer scene format. Angles are radians, dimensions are metres. */
export type EditorObject = {
  id: string; sourceId: string;
  position: [number, number, number]; rotation: [number, number, number]; scale: [number, number, number];
  color?: string; hidden?: boolean; assetUrl?: string; neighborhoodStyle?: "suburban" | "downtown";
  textureUrl?: string; textureRepeat?: [number, number]; textureRotation?: number; textureFlipY?: boolean;
};
export type EditorSurface = { color?: string; textureUrl?: string; metres?: number };
export type EditorSurfaceRole = 'ground' | 'paving' | 'asphalt' | 'grass';
export type EditorArea = { id: string; name: string; minX: number; maxX: number; minZ: number; maxZ: number; kind?: "city" | "blank" | "topo"; theme?: 'residential' | 'downtown'; groundRole?: 'ground' | 'grass'; surfaces?: Partial<Record<EditorSurfaceRole, EditorSurface>> };
export type EditorRoad = { id: string; points: { x: number; z: number }[]; width: number; kind: "arterial" | "local"; sidewalkWidth?: number };
export type EditorDocument = { version: 1; cityId?: "dakar" | "topoexport" | "topoexport-0e170d"; objects: EditorObject[]; areas?: EditorArea[]; roads?: EditorRoad[]; environmentVersion?: 1; designVersion?: 1; riverVersion?: 1; frontageVersion?: 1; gardenCityVersion?: 1 };
export const EDITOR_STORAGE_KEY = "dakarlife-developer-scene-v1";

export function parseEditorDocument(input: unknown): EditorDocument {
  const value = typeof input === "string" ? JSON.parse(input) : input;
  if (!value || typeof value !== "object" || value.version !== 1 || !Array.isArray(value.objects) || value.objects.length > 12000)
    throw new Error("Choose a version 1 Dakar scene with at most 12000 objects.");
  if (value.cityId !== undefined && value.cityId !== "dakar" && value.cityId !== "topoexport" && value.cityId !== "topoexport-0e170d") throw new Error("Unknown city.");
  const number = (n: unknown, min = -2000, max = 2000): number => {
    if (typeof n !== "number" || !Number.isFinite(n) || n < min || n > max) throw new Error("Invalid map coordinate or dimension.");
    return n;
  };
  const collection = (items: unknown, max: number): Record<string, unknown>[] => {
    if (!Array.isArray(items) || items.length > max) throw new Error("Map collection exceeds its limit.");
    const used = new Set<string>();
    return items.map(item => {
      if (!item || typeof item !== "object" || typeof item.id !== "string" || !/^[a-zA-Z0-9_-]{1,100}$/.test(item.id) || used.has(item.id)) throw new Error("Invalid or duplicate map ID.");
      used.add(item.id); return item;
    });
  };
  const areas = value.areas === undefined ? undefined : collection(value.areas, 16).map((a): EditorArea => {
    if (typeof a.name !== "string" || a.name.trim().length < 1 || a.name.length > 80) throw new Error("Map areas need a short name.");
    const minX = number(a.minX), maxX = number(a.maxX), minZ = number(a.minZ), maxZ = number(a.maxZ);
    if (maxX - minX < 1 || maxZ - minZ < 1) throw new Error("Map area must have positive dimensions.");
    if (a.kind !== undefined && a.kind !== "city" && a.kind !== "blank" && a.kind !== "topo") throw new Error("Invalid area kind.");
    if (a.theme !== undefined && a.theme !== 'residential' && a.theme !== 'downtown') throw new Error('Invalid neighborhood theme.');
    if (a.groundRole !== undefined && a.groundRole !== 'ground' && a.groundRole !== 'grass') throw new Error('Invalid ground surface role.');
    let surfaces: EditorArea['surfaces'];
    if (a.surfaces !== undefined) {
      if (!a.surfaces || typeof a.surfaces !== 'object' || Array.isArray(a.surfaces)) throw new Error('Invalid area surfaces.');
      surfaces = {};
      for (const [role, raw] of Object.entries(a.surfaces)) {
        if (!['ground', 'paving', 'asphalt', 'grass'].includes(role) || !raw || typeof raw !== 'object' || Array.isArray(raw)) throw new Error('Invalid surface role.');
        const s = raw as Record<string, unknown>;
        if (s.color !== undefined && (typeof s.color !== 'string' || !/^#[0-9a-fA-F]{6}$/.test(s.color))) throw new Error('Use a six digit surface color.');
        if (s.textureUrl !== undefined && (typeof s.textureUrl !== 'string' || !/^(?:\/textures\/imports\/[a-zA-Z0-9_-]+\.png|\/materials\/dakar-neighborhoods\/[a-zA-Z0-9_-]+\.jpg)$/.test(s.textureUrl))) throw new Error('Use an imported PNG or neighborhood texture.');
        surfaces[role as EditorSurfaceRole] = { ...(s.color !== undefined ? { color: s.color as string } : {}), ...(s.textureUrl !== undefined ? { textureUrl: s.textureUrl as string } : {}), ...(s.metres !== undefined ? { metres: number(s.metres, .25, 30) } : {}) };
      }
    }
    return { id: a.id as string, name: a.name, minX, maxX, minZ, maxZ, ...(a.kind ? { kind: a.kind as EditorArea["kind"] } : {}), ...(a.theme ? { theme: a.theme as EditorArea['theme'] } : {}), ...(a.groundRole ? { groundRole: a.groundRole as EditorArea['groundRole'] } : {}), ...(surfaces ? { surfaces } : {}) };
  });
  const roads = value.roads === undefined ? undefined : collection(value.roads, 1200).map((r): EditorRoad => {
    if (!Array.isArray(r.points) || r.points.length < 2 || r.points.length > 100 || !["arterial", "local"].includes(r.kind as string)) throw new Error("Roads need 2–100 points and a valid kind.");
    return { id: r.id as string, width: number(r.width, 2, 30), ...(r.sidewalkWidth !== undefined ? { sidewalkWidth: number(r.sidewalkWidth, 2, 10) } : {}), kind: r.kind as EditorRoad["kind"], points: r.points.map(p => {
      if (!p || typeof p !== "object") throw new Error("Invalid road point.");
      return { x: number(p.x), z: number(p.z) };
    }) };
  });
  const ids = new Set<string>();
  if (value.environmentVersion !== undefined && value.environmentVersion !== 1) throw new Error("Unsupported environment version.");
  if (value.designVersion !== undefined && value.designVersion !== 1) throw new Error('Unsupported design version.');
  if (value.gardenCityVersion !== undefined && value.gardenCityVersion !== 1) throw new Error('Unsupported garden city version.');
  if (value.frontageVersion !== undefined && value.frontageVersion !== 1) throw new Error('Unsupported frontage version.');
  if (value.riverVersion !== undefined && value.riverVersion !== 1) throw new Error('Unsupported river version.');
  const tuple = (v: unknown, min: number, max: number): [number, number, number] => {
    if (!Array.isArray(v) || v.length !== 3 || !v.every(n => typeof n === "number" && Number.isFinite(n) && n >= min && n <= max))
      throw new Error("Scene transforms contain an invalid number.");
    return [...v] as [number, number, number];
  };
  return { version: 1, ...(value.gardenCityVersion === 1 ? { gardenCityVersion: 1 } : {}), ...(value.frontageVersion === 1 ? { frontageVersion: 1 } : {}), ...(value.riverVersion === 1 ? { riverVersion: 1 } : {}), ...(value.cityId ? { cityId: value.cityId as EditorDocument["cityId"] } : {}), ...(value.designVersion === 1 ? { designVersion: 1 } : {}), ...(value.environmentVersion === 1 ? { environmentVersion: 1 } : {}), ...(areas !== undefined ? { areas } : {}), ...(roads !== undefined ? { roads } : {}), objects: value.objects.map((o: unknown): EditorObject => {
    if (!o || typeof o !== "object") throw new Error("Invalid scene object.");
    const item = o as Record<string, unknown>;
    if (typeof item.id !== "string" || !/^[a-zA-Z0-9_-]{1,100}$/.test(item.id) || ids.has(item.id) ||
      typeof item.sourceId !== "string" || !/^[a-zA-Z0-9_:-]{1,100}$/.test(item.sourceId)) throw new Error("Scene object IDs must be unique.");
    ids.add(item.id);
    if (item.neighborhoodStyle !== undefined && item.neighborhoodStyle !== 'suburban' && item.neighborhoodStyle !== 'downtown') throw new Error('Invalid neighborhood style.');
    if (item.color !== undefined && (typeof item.color !== "string" || !/^#[0-9a-fA-F]{6}$/.test(item.color))) throw new Error("Use a six digit hex color.");
    if (item.hidden !== undefined && typeof item.hidden !== "boolean") throw new Error("Invalid visibility value.");
    if (item.assetUrl !== undefined && (typeof item.assetUrl !== "string" || !/^\/models\/[a-zA-Z0-9_./-]+\.glb$/.test(item.assetUrl) || item.assetUrl.includes("..")))
      throw new Error("Replacement assets must be GLB files inside /models/.");
    if (item.textureUrl !== undefined && (typeof item.textureUrl !== "string" || !/^\/textures\/imports\/[a-zA-Z0-9_-]+\.png$/.test(item.textureUrl)))
      throw new Error("Custom textures must be PNG files inside /textures/imports/.");
    if (item.textureRepeat !== undefined && (!Array.isArray(item.textureRepeat) || item.textureRepeat.length !== 2 || !item.textureRepeat.every(n => typeof n === "number" && Number.isFinite(n) && n >= .05 && n <= 100)))
      throw new Error("Texture tiling must contain two values between 0.05 and 100.");
    if (item.textureRotation !== undefined && (typeof item.textureRotation !== "number" || !Number.isFinite(item.textureRotation) || item.textureRotation < -1000 || item.textureRotation > 1000))
      throw new Error("Texture rotation is invalid.");
    if (item.textureFlipY !== undefined && typeof item.textureFlipY !== "boolean") throw new Error("Texture flip setting is invalid.");
    return { id: item.id, sourceId: item.sourceId, ...(item.neighborhoodStyle ? {neighborhoodStyle: item.neighborhoodStyle as EditorObject["neighborhoodStyle"]} : {}), position: tuple(item.position, -2000, 2000), rotation: tuple(item.rotation, -1000, 1000),
      scale: tuple(item.scale, .05, 20), ...(item.color ? { color: item.color as string } : {}),
      ...(item.hidden !== undefined ? { hidden: item.hidden as boolean } : {}), ...(item.assetUrl ? { assetUrl: item.assetUrl as string } : {}),
      ...(item.textureUrl ? { textureUrl: item.textureUrl as string } : {}), ...(item.textureRepeat ? { textureRepeat: [item.textureRepeat[0], item.textureRepeat[1]] as [number, number] } : {}),
      ...(item.textureRotation !== undefined ? { textureRotation: item.textureRotation as number } : {}), ...(item.textureFlipY !== undefined ? { textureFlipY: item.textureFlipY as boolean } : {}) };
  }) };
}

const originalArea: EditorArea = { id: "dakar-original", name: "Original Dakar", minX: -108, maxX: 108, minZ: -72, maxZ: 72, kind: "city" };
export function editorMapBounds(document: EditorDocument): { minX: number; maxX: number; minZ: number; maxZ: number } {
  const areas = document.areas?.length ? document.areas : [originalArea];
  return { minX: Math.min(...areas.map(a => a.minX)), maxX: Math.max(...areas.map(a => a.maxX)),
    minZ: Math.min(...areas.map(a => a.minZ)), maxZ: Math.max(...areas.map(a => a.maxZ)) };
}
type Direction = "east" | "west" | "north" | "south";
function uniqueId(id: string, used: Set<string>): string {
  let n = 1, result = `${id.slice(0, 85)}-copy-${n}`;
  while (used.has(result)) result = `${id.slice(0, 85)}-copy-${++n}`;
  used.add(result); return result;
}
export function duplicateEditorMap(input: EditorDocument, direction: Direction): EditorDocument {
  const doc = parseEditorDocument(input), bounds = editorMapBounds(doc);
  const dx = direction === "east" ? bounds.maxX - bounds.minX : direction === "west" ? bounds.minX - bounds.maxX : 0;
  const dz = direction === "south" ? bounds.maxZ - bounds.minZ : direction === "north" ? bounds.minZ - bounds.maxZ : 0;
  const objects = new Set(doc.objects.map(o => o.id)), roads = new Set(doc.roads?.map(r => r.id)), areas = new Set(doc.areas?.map(a => a.id));
  const sourceAreas = doc.areas?.length ? doc.areas : [{ ...originalArea }];
  return parseEditorDocument({ ...doc,
    objects: [...doc.objects, ...doc.objects.map(o => ({ ...o, id: uniqueId(o.id, objects), position: [o.position[0] + dx, o.position[1], o.position[2] + dz] }))],
    roads: doc.roads ? [...doc.roads, ...doc.roads.map(r => ({ ...r, id: uniqueId(r.id, roads), points: r.points.map(p => ({ x: p.x + dx, z: p.z + dz })) }))] : undefined,
    areas: [...sourceAreas, ...sourceAreas.map(a => ({ ...a, id: uniqueId(a.id, areas), name: `${a.name.slice(0, 70)} copy`, minX: a.minX + dx, maxX: a.maxX + dx, minZ: a.minZ + dz, maxZ: a.maxZ + dz }))] });
}
export function appendEditorArea(input: EditorDocument, direction: Direction, size = { width: 216, depth: 144 }): EditorDocument {
  const doc = parseEditorDocument(input), bounds = editorMapBounds(doc);
  if (!Number.isFinite(size.width) || !Number.isFinite(size.depth) || size.width < 1 || size.depth < 1) throw new Error("Choose positive area dimensions.");
  const minX = direction === "east" ? bounds.maxX : direction === "west" ? bounds.minX - size.width : bounds.minX;
  const minZ = direction === "south" ? bounds.maxZ : direction === "north" ? bounds.minZ - size.depth : bounds.minZ;
  const areas = doc.areas?.length ? doc.areas : [{ ...originalArea }];
  return parseEditorDocument({ ...doc, areas: [...areas, { id: uniqueId("area", new Set(areas.map(a => a.id))), name: "New area", kind: "blank", minX, maxX: minX + size.width, minZ, maxZ: minZ + size.depth }] });
}

export function loadEditorDocument(): EditorDocument | null {
  if (typeof window === "undefined") return null;
  try { const raw = window.localStorage.getItem(EDITOR_STORAGE_KEY); return raw ? parseEditorDocument(raw) : null; }
  catch { return null; }
}
export function saveEditorDocument(document: EditorDocument): void {
  window.localStorage.setItem(EDITOR_STORAGE_KEY, JSON.stringify(parseEditorDocument(document)));
}
