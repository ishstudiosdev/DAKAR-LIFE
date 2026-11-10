import {applyDakarGardenCity} from './dakar-garden-city';
import {applyDakarMonumentPark} from './dakar-monument-park';
import {applyDakarYoff} from './dakar-yoff';
import {addDakarVillage,inDakarVillage,villageShoreHeight} from './dakar-village';
import {addMasalikulJinaan} from './dakar-masalikul';
import {dakarCoastHeight,dakarCoastEdge} from './dakar-yoff-shore';
import {applyDakarParcelles} from './dakar-parcelles';
import {applyGrandDakar} from './dakar-grand-dakar';
import {applyDakarColobane} from './dakar-colobane';
import {applyDakarAlmadies,applyAlmadiesHouseRow,sizeAlmadiesCourtyardHouses,updateAlmadiesVillaRow,addAlmadiesFourthVilla,addAlmadiesCoastalVilla,addAlmadiesHotel,addAlmadiesSupermarket,addAlmadiesVHomes} from './dakar-almadies';
import {neighborhoodObstacles} from './dakar-neighborhood-props';
import {applyDakarBusinessFrontages} from './dakar-business-frontages';
import {applyDakarRiver,dakarRiverBlocked} from './dakar-river';
import {applyDakarDistrictDesign} from './dakar-district-design';
import { NEIGHBORHOODS, type NeighborhoodId } from "./isometric-world";
import { containsEditorArea, editorMapBounds, parseEditorDocument, type EditorDocument } from "./dakar-editor-data";
import { createDefaultEnvironmentObjects } from "./dakar-editor-environment";
export { duplicateEditorMap, appendEditorArea, editorMapBounds } from "./dakar-editor-data";

export type Point = { x: number; z: number };
export type CityFacing = 0 | 1 | 2 | 3;
export type CityBuilding = {
  id: string; name: string; seller: string; activity: string; district: NeighborhoodId; kind: string;
  /** Center and extents in WORLD axes; w/d do not swap when the facade turns. */
  x: number; z: number; w: number; d: number; floors: number; facing: CityFacing;
  wall: string; trim: string; roof: "hip" | "terrace" | "pergola"; home?: boolean; outdoor?: boolean;
};
export type CityRoad = { id: string; points: Point[]; width: number; kind: "arterial" | "local"; sidewalkWidth?: number };
export type CityPlaza = {
  id: string; name: string; x: number; z: number; w: number; d: number;
  kind: "square" | "park" | "beach" | "courtyard"; radius?: number; statue?: boolean;
};
export type CityObstacle = { id: string; x: number; z: number; w: number; d: number };

/**
 * The committed original branch is 108 × 72 tiles. This reconstruction interprets
 * each original tile as 2 m: 216 × 144 m, without the later southern suburbs.
 * NEIGHBORHOODS supplies identity only: its runtime coordinates may be rescaled
 * elsewhere and are deliberately never used here or mutated by this module.
 *
 * Urban sequence: shaded central garden → compact Sandaga commercial frontages →
 * civic roundabout → theatre forecourt. Two continuous north/south avenues, the
 * bent corniche, connected east/west boulevards and T-junction lanes form loops.
 * Door setbacks and 5.5–8 m streets are authored around a 1.8 m person.
 */
type Lot = [x: number, z: number, w: number, d: number, floors: number, facing: CityFacing, roof?: CityBuilding["roof"]];
const LOTS: Record<string, Lot> = {
  // Almadies: attached-scale coastal terraces around an inner planted court.
  "la-pointe": [-74, -60, 12, 12, 2, 0, "pergola"],
  furniture: [-47, -24, 12, 10, 2, 0],
  "beach-ngor": [-98, -42, 6, 16, 0, 1],
  "surf-club": [-74, -36, 12, 12, 1, 2, "hip"],
  "beach-club": [-47, -60, 12, 12, 2, 0, "pergola"],
  "ocean-photo": [-74, -24, 12, 10, 2, 0],
  // Centre Ville: continuous paired shopfronts facing the garden and two streets.
  cafe: [-24, -60, 10, 12, 2, 0, "hip"],
  wave: [-11, -60, 10, 12, 2, 0],
  arcade: [10.5, -60, 10, 12, 2, 0],
  "garden-club": [23, -60, 10, 12, 1, 0, "pergola"],
  "book-cafe": [-24, -24, 10, 10, 2, 0],
  salon: [-11, -24, 10, 10, 2, 0],
  "skate-park": [17, -31, 23, 18, 1, 0],
  // Yoff: the working waterfront fronts the northern shore; arenas sit inland.
  "fish-market": [48, -60, 14, 12, 1, 0, "hip"],
  "fishing-coop": [64, -60, 13, 12, 2, 0],
  "boat-workshop": [82, -60, 16, 12, 1, 0, "hip"],
  "beach-yoff": [72, -69, 18, 4, 0, 0],
  "arene-yoff": [49, -30, 18, 20, 1, 0],
  "coast-fitness": [82, -24, 14, 10, 1, 0, "pergola"],
  // Sandaga: market streets and back-to-back commercial terraces, no lawn lots.
  "sandaga-market": [-48.25, 5, 15, 14, 2, 0, "hip"],
  fashion: [-74, 5, 12, 14, 2, 0],
  "record-shop": [-74, 32, 12, 12, 2, 2],
  "street-kitchen": [-48.25, 32.4, 15, 11.2, 1, 2, "hip"],
  "delivery-hub": [-48.25, 65, 15, 10, 2, 2],
  "craft-house": [-74, 43, 12, 10, 1, 0, "pergola"],
  "rooftop-radio": [-48.25, 43, 15, 10, 3, 0, "pergola"],
  "juice-bar": [-74, 65, 12, 10, 1, 2, "pergola"],
  // Plateau frames the roundabout, with taller offices as orientation landmarks.
  "tour-diallo": [-23.5, 6, 12, 12, 5, 0],
  "tech-campus": [22.5, 3, 11, 14, 4, 0],
  "city-hall": [-22.5, 42.5, 14, 12, 3, 2],
  "design-studio": [22, 42.5, 13, 12, 3, 2],
  car: [-22.5, 65, 14, 10, 1, 2],
  "business-cafe": [22, 65, 13, 10, 2, 2, "pergola"],
  // Grand Théâtre: forecourt, performance street and a southern sport strand.
  "grand-theatre": [79, 36, 24, 18, 3, 0, "hip"],
  dibiterie: [50, 41.75, 12, 13.5, 1, 0, "pergola"],
  "recording-studio": [50, 7, 12, 10, 2, 0],
  "dance-school": [66, 7, 14, 10, 2, 0, "hip"],
  cinema: [84, 5, 14, 14, 2, 0],
  "art-gallery": [51, 65, 14, 10, 2, 2],
  "beach-sport": [83, 66, 18, 7, 0, 2],
};
const COLORS: Record<NeighborhoodId, { walls: string[]; trim: string }> = {
  almadies: { walls: ["#e5d5b8", "#d9b9a0", "#d5dbcb"], trim: "#3c7e81" },
  "centre-ville": { walls: ["#eed9b7", "#d8c5a6", "#e6c4af"], trim: "#43786b" },
  yoff: { walls: ["#d9c495", "#dfcdb0", "#c4cbbb"], trim: "#427a83" },
  sandaga: { walls: ["#d9b476", "#c7977c", "#e4c49d"], trim: "#9c5943" },
  plateau: { walls: ["#dedccc", "#c0ccc9", "#e5d5b6"], trim: "#496e77" },
  "grand-theatre": { walls: ["#d9b4a0", "#c5c9b6", "#dfc18e"], trim: "#775b78" },
};
const businesses: CityBuilding[] = NEIGHBORHOODS.flatMap(district => district.places.map((place, index) => {
  const lot = LOTS[place.id];
  if (!lot) throw new Error(`Original branch destination has no city lot: ${place.id}`);
  const [x, z, w, d, floors, facing, roof = "terrace"] = lot, colors = COLORS[district.id];
  return { id: place.id, name: place.name, seller: place.seller, activity: place.role, district: district.id,
    kind: place.kind, x, z, w, d, floors, facing, wall: colors.walls[index % colors.walls.length], trim: colors.trim,
    roof, ...(place.outdoor ? { outdoor: true } : {}) };
}));
const homeLots: [id: string, name: string, district: NeighborhoodId, lot: Lot][] = [
  ["home-almadies-1", "Maison des alizés", "almadies", [-61, -60, 12, 12, 2, 0, "hip"]],
  ["home-almadies-2", "Maison de la corniche", "almadies", [-47, -36, 12, 12, 2, 2]],
  ["home-almadies-3", "Maison du patio", "almadies", [-61, -24, 12, 10, 2, 0]],
  ["home-centre-ville-1", "Maison des bougainvilliers", "centre-ville", [10.5, -2, 10, 8, 2, 2]],
  ["home-centre-ville-2", "Maison du jardin", "centre-ville", [-11, -2, 10, 8, 2, 2, "hip"]],
  ["home-yoff-1", "Maison des pirogues", "yoff", [77, -36.5, 10, 12, 2, 2]],
  ["home-yoff-2", "Maison des voisins", "yoff", [89, -36.5, 10, 12, 2, 2]],
  ["home-sandaga-1", "Maison des artisans", "sandaga", [-97.4, 30, 7.8, 12, 2, 1]],
  ["home-sandaga-2", "Maison du marché", "sandaga", [-97, 43, 7.8, 12, 2, 1, "hip"]],
  ["home-grand-theatre-1", "Maison des artistes", "grand-theatre", [66, 65, 12, 10, 2, 2]],
];
const homes: CityBuilding[] = homeLots.map(([id, name, district, [x, z, w, d, floors, facing, roof = "terrace"]], index) => ({
  id, name, district, x, z, w, d, floors, facing, roof, home: true, kind: "home", seller: "Résidence du quartier",
  activity: "Rentrer chez soi", wall: COLORS[district].walls[index % 3], trim: COLORS[district].trim,
}));
const road = (id: string, width: number, kind: CityRoad["kind"], ...points: [number, number][]): CityRoad =>
  ({ id, width, kind, points: points.map(([x, z]) => ({ x, z })) });
const circle = Array.from({ length: 33 }, (_, i): [number, number] => [Math.cos(i * Math.PI / 16) * 14, 21 + Math.sin(i * Math.PI / 16) * 14]);
const roads: CityRoad[] = [
  road("corniche", 7.5, "arterial", [-86, -66], [-86, -12], [-88, 18], [-86, 54], [-86, 65]),
  road("avenue-sandaga", 7, "arterial", [-35, -66], [-35, -12], [-35, 21], [-35, 65]),
  road("avenue-des-arts", 7, "arterial", [34, -66], [34, -12], [34, 21], [34, 65]),
  road("rue-du-port", 6.5, "local", [-86, -48], [-35, -48], [0, -48], [34, -48], [67, -48], [101, -48]),
  road("boulevard-teranga", 7, "arterial", [-86, -12], [-35, -12], [0, -12], [34, -12], [67, -12], [101, -12]),
  road("republique-ouest", 8, "arterial", [-88, 18], [-61, 18], [-35, 21], [-14, 21]),
  road("republique-est", 8, "arterial", [14, 21], [34, 21], [58, 18], [101, 18]),
  road("rue-des-ateliers", 6.5, "local", [-86, 54], [-61, 54], [-35, 54], [0, 54], [34, 54], [62, 54], [101, 54]),
  road("rond-point-independance", 7, "arterial", ...circle),
  road("allee-independance-nord", 7, "local", [0, -48], [0, -12], [0, 7]),
  road("allee-independance-sud", 7, "local", [0, 35], [0, 54], [0, 65]),
  road("rue-des-createurs", 5.5, "local", [-61, -12], [-61, 18], [-61, 54]),
  road("rue-des-pirogues", 5.5, "local", [67, -48], [67, -12], [67, -4]),
  road("promenade-des-artistes", 6, "local", [101, -48], [101, -12], [101, 18], [101, 54], [101, 63]),
];
const plazas: CityPlaza[] = [
  { id: "place-independance", name: "Place de l’Indépendance", x: 0, z: 21, w: 20, d: 20, kind: "square", radius: 10, statue: true },
  { id: "jardin-teranga", name: "Jardin de la Teranga", x: -18, z: -36, w: 24, d: 12, kind: "park" },
  { id: "patio-almadies", name: "Cour des alizés", x: -61, z: -36, w: 12, d: 12, kind: "courtyard" },
  { id: "jardin-corniche", name: "Jardin de la corniche", x: -97, z: -19, w: 8, d: 14, kind: "park" },
  { id: "place-epices", name: "Place des épices", x: -48, z: 24, w: 16, d: 3, kind: "square" },
  { id: "parvis-artistes", name: "Parvis des artistes", x: 79, z: 48, w: 26, d: 5, kind: "square" },
  { id: "place-champions", name: "Place des champions", x: 49, z: -42.5, w: 18, d: 4, kind: "square" },
  { id: "plage-ngor", name: "Plage de Ngor", x: -98, z: -42, w: 8, d: 20, kind: "beach" },
  { id: "plage-yoff", name: "Rivage de Yoff", x: 72, z: -69, w: 32, d: 5, kind: "beach" },
  { id: "plage-champions", name: "Sable des champions", x: 83, z: 66, w: 20, d: 8, kind: "beach" },
];
const obstacles: CityObstacle[] = [{ id: "independence-statue", x: -2.2, z: 18.8, w: 4.4, d: 4.4 }];
export const CITY_LAYOUT = {
  width: 216, depth: 144, tileScale: 2, originalTiles: { width: 108, depth: 72 },
  buildings: [...businesses, ...homes], roads, plazas, obstacles,
  spawn: { x: -17.5, z: -17 } as Point,
  /** The western edge is a walkable beach before the water. North Yoff faces sea beyond the map. */
  land: { minX: -102, maxX: 108, minZ: -72, maxZ: 72 },
};

/** Immutable authored templates: scene edits must never progressively rescale these. */
export const CITY_BASE_BUILDINGS: readonly CityBuilding[] = CITY_LAYOUT.buildings.map(b => Object.freeze({ ...b }));
export const CITY_BASE_ROADS: readonly CityRoad[] = roads.map(r => ({ ...r, points: r.points.map(p => ({ ...p })) }));
export const CITY_BASE_PLAZAS: readonly CityPlaza[] = plazas.map(p => ({ ...p }));
let activeEditorDocument: EditorDocument | null = null;
let activeYoffCoast=false;
export function createDefaultEditorDocument(): EditorDocument {
  const objects: EditorDocument["objects"] = CITY_BASE_BUILDINGS.map(b => ({ id: b.id, sourceId: b.id,
    position: [b.x, 0, b.z], rotation: [0, b.facing * Math.PI / 2, 0], scale: [1, 1, 1] }));
  objects.push({ id: "city-monument", sourceId: "prop:monument", position: [0, 1.45, 21], rotation: [0, 0, 0], scale: [1, 1, 1] });
  objects.push(...createDefaultEnvironmentObjects({ buildings: CITY_BASE_BUILDINGS.map(b => ({ ...b })), roads: CITY_BASE_ROADS.map(r => ({ ...r, points: r.points.map(p => ({ ...p })) })), plazas: CITY_BASE_PLAZAS.map(p => ({ ...p })) }));
  return { version: 1, environmentVersion: 1, objects, areas: [{ id: "dakar-original", name: "Original Dakar", minX: -108, maxX: 108, minZ: -72, maxZ: 72, kind: "city" }],
    roads: CITY_BASE_ROADS.map(r => ({ ...r, points: r.points.map(p => ({ ...p })) })) };
}
/** Migrate old editor scenes once; the version marker keeps deleted scenery deleted. */
export function normalizeEditorDocument(input: EditorDocument): EditorDocument {
  const document = applyDakarGardenCity(applyDakarBusinessFrontages(applyDakarRiver(applyDakarDistrictDesign(parseEditorDocument(input))))), defaults = createDefaultEditorDocument();
  if (document.environmentVersion !== 1) {
    const existing = new Set(document.objects.map(o => o.id));
    document.objects.push(...defaults.objects.filter(o => (o.id.startsWith("environment-") && !existing.has(o.id))));
    document.environmentVersion = 1;
  }
  return { ...document, roads: document.roads ?? defaults.roads, areas: document.areas ?? defaults.areas };
}
export function getActiveCityEditorDocument(): EditorDocument | null { return activeEditorDocument; }
export function cityGroundHeight(point:Point):number {
  return activeYoffCoast?(point.z< -72?villageShoreHeight(point.x,point.z):dakarCoastHeight(point.x,point.z)):0;
}

/** Rebuild destination footprints and invalidate the route graph after authoring edits. */
export function applyCityEditorDocument(input: EditorDocument): void {
  const document = addMasalikulJinaan(addDakarVillage(addAlmadiesVHomes(addAlmadiesSupermarket(addAlmadiesHotel(addAlmadiesCoastalVilla(addAlmadiesFourthVilla(updateAlmadiesVillaRow(sizeAlmadiesCourtyardHouses(applyAlmadiesHouseRow(applyDakarAlmadies(applyDakarColobane(applyGrandDakar(applyDakarParcelles(applyDakarYoff(applyDakarMonumentPark(normalizeEditorDocument(input)))))))))))))))));
  const templates = new Map(CITY_BASE_BUILDINGS.map(b => [b.id, b]));
  const buildings: CityBuilding[] = [];
  for (const object of document.objects) {
    const base = templates.get(object.sourceId) ?? templates.get(object.id);
    if (!base) {
      if (object.sourceId.startsWith("furniture:") || object.sourceId.startsWith("prop:") || object.sourceId.startsWith("foliage:") || object.assetUrl) continue;
      throw new Error(`Unknown building template: ${object.sourceId}`);
    }
    if (object.hidden) continue;
    const yaw = object.rotation[1], identity = templates.get(object.id) ?? base;
    const localWidth = base.facing % 2 ? base.d : base.w, localDepth = base.facing % 2 ? base.w : base.d;
    const c = Math.abs(Math.cos(yaw)), s = Math.abs(Math.sin(yaw));
    // Arbitrary yaw retains conservative world-space collision bounds.
    buildings.push({ ...base, name: identity.name, seller: identity.seller, activity: identity.activity,
      district: identity.district, home: identity.home, outdoor: identity.outdoor,
      id: object.id, x: object.position[0], z: object.position[2],
      w: c * localWidth * object.scale[0] + s * localDepth * object.scale[2],
      d: s * localWidth * object.scale[0] + c * localDepth * object.scale[2],
      facing: ((Math.round(yaw / (Math.PI / 2)) % 4 + 4) % 4) as CityFacing,
      ...(object.color ? { wall: object.color } : {}),
      ...(!templates.has(object.id) ? { home: true, name: `${base.name} (copy)` } : {}) });
  }
  CITY_LAYOUT.buildings.splice(0, CITY_LAYOUT.buildings.length, ...buildings);
  const bounds = document.areas?.length ? editorMapBounds(document) : { minX: -102, maxX: 108, minZ: -72, maxZ: 72 };
  Object.assign(CITY_LAYOUT.land, bounds);
  CITY_LAYOUT.width = document.areas?.length ? bounds.maxX - bounds.minX : 216;
  CITY_LAYOUT.depth = bounds.maxZ - bounds.minZ;
  roads.splice(0, roads.length, ...(document.roads ?? CITY_BASE_ROADS).map(r => ({ ...r, points: r.points.map(p => ({ ...p })) })));
  const cityAreas = document.areas?.filter(a => a.kind !== "blank");
  plazas.splice(0, plazas.length, ...(cityAreas ? cityAreas.flatMap(a => CITY_BASE_PLAZAS.map(p => ({ ...p,
    id: `${a.id}-${p.id}`, x: p.x + (a.minX + a.maxX) / 2, z: p.z + (a.minZ + a.maxZ) / 2 }))) : CITY_BASE_PLAZAS.map(p => ({ ...p }))));
  obstacles.splice(0, obstacles.length, ...document.objects.filter(o => !o.hidden && o.sourceId === "prop:monument").map(o => ({
    id: o.id, x: o.position[0] - 2.2 * o.scale[0], z: o.position[2] - 2.2 * o.scale[2], w: 4.4 * o.scale[0], d: 4.4 * o.scale[2] })));
  obstacles.push(...document.objects.filter(o=>!o.hidden).flatMap(neighborhoodObstacles));
  for(const o of document.objects.filter(o=>!o.hidden&&o.sourceId==='prop:renaissance-park')){
    obstacles.push({id:o.id+'-pedestal',x:o.position[0]-7.2,z:o.position[2]-7.2,w:14.4,d:14.4});
    for(let i=0;i<8;i++){const a=i*Math.PI/4,x=o.position[0]+Math.cos(a)*16,z=o.position[2]+Math.sin(a)*16;obstacles.push({id:o.id+'-garden-'+i,x:x-2.2,z:z-2.2,w:4.4,d:4.4});}
  }
  solids.splice(0, solids.length, ...buildings.filter(b => !b.outdoor).map(b => ({ id: b.id,
    x: b.x - b.w / 2, z: b.z - b.d / 2, w: b.w, d: b.d })), ...obstacles);
  walkingGrid = null; lastStart = -1; lastParents = null;
  COLS = Math.ceil((bounds.maxX - bounds.minX) / STEP) + 1;
  ROWS = Math.ceil((bounds.maxZ - bounds.minZ) / STEP) + 1;
  CELLS = COLS * ROWS;
  activeEditorDocument = document;
  activeYoffCoast=document.cityId==='dakar'&&document.objects.some(o=>o.id==='yoff-house-1');
}

/** Exterior destination, 1.15 m beyond the midpoint of the street-facing wall. */
export function cityEntrance(building: CityBuilding): Point {
  const { x, z, w, d, facing } = building, gap = 1.15;
  return facing === 0 ? { x, z: z + d / 2 + gap } : facing === 1 ? { x: x + w / 2 + gap, z }
    : facing === 2 ? { x, z: z - d / 2 - gap } : { x: x - w / 2 - gap, z };
}
const solids: CityObstacle[] = [
  ...CITY_LAYOUT.buildings.filter(b => !b.outdoor).map(b => ({ id: b.id, x: b.x - b.w / 2, z: b.z - b.d / 2, w: b.w, d: b.d })),
  ...obstacles,
];
const finite = (p: Point, radius: number) => Number.isFinite(p.x) && Number.isFinite(p.z) && Number.isFinite(radius) && radius >= 0;
const onLand = (p: Point, radius: number) => {
  if (!(p.x >= CITY_LAYOUT.land.minX + radius && p.x <= CITY_LAYOUT.land.maxX - radius &&
    p.z >= CITY_LAYOUT.land.minZ + radius && p.z <= CITY_LAYOUT.land.maxZ - radius)) return false;
  const areas = activeEditorDocument?.areas;
  if (!areas?.length) return true;
  if(activeYoffCoast&&p.z>=-72&&p.z<=72&&p.x-radius< -108&&[-radius,radius].some(dz=>p.x-radius<dakarCoastEdge(p.z+dz)))return false;
  // Check the union, so adjacent area seams remain walkable and L-shaped gaps stay water.
  return [-radius, 0, radius].every(dx => [-radius, 0, radius].every(dz => areas.some(a => {
    if (a.id === 'dakar-fishing-village' && !inDakarVillage(p.x + dx, p.z + dz)) return false;
    return containsEditorArea(a, p.x + dx, p.z + dz);
  })));
};

export function cityWalkable(point: Point, radius = .3): boolean {
  if (!finite(point, radius) || !onLand(point, radius) || dakarRiverBlocked(activeEditorDocument,point.x,point.z,radius)) return false;
  return !solids.some(o => point.x + radius > o.x && point.x - radius < o.x + o.w && point.z + radius > o.z && point.z - radius < o.z + o.d);
}
export function distanceToRoadSegment(point: Point, a: Point, b: Point): number {
  const dx = b.x - a.x, dz = b.z - a.z, length2 = dx * dx + dz * dz;
  const t = length2 ? Math.max(0, Math.min(1, ((point.x - a.x) * dx + (point.z - a.z) * dz) / length2)) : 0;
  return Math.hypot(point.x - a.x - t * dx, point.z - a.z - t * dz);
}
/** Road pavement only, reduced by the vehicle radius; buildings and statue remain solid. */
export function cityDriveable(point: Point, radius = .9): boolean {
  if (!cityWalkable(point, radius)) return false;
  return roads.some(r => r.width / 2 >= radius && r.points.some((p, i) => i > 0 && distanceToRoadSegment(point, r.points[i - 1], p) <= r.width / 2 - radius));
}

/** Manual movement and route planning must agree at building edges. */
export const CITY_WALK_RADIUS = .35;
const STEP = .5, ROUTE_RADIUS = CITY_WALK_RADIUS;
let COLS = Math.ceil((CITY_LAYOUT.land.maxX - CITY_LAYOUT.land.minX) / STEP) + 1;
let ROWS = Math.ceil((CITY_LAYOUT.land.maxZ - CITY_LAYOUT.land.minZ) / STEP) + 1, CELLS = COLS * ROWS;
let walkingGrid: Uint8Array | null = null;
let lastStart = -1, lastParents: Int32Array | null = null;
const gridPoint = (id: number): Point => ({ x: (id % COLS) * STEP + CITY_LAYOUT.land.minX, z: Math.floor(id / COLS) * STEP + CITY_LAYOUT.land.minZ });
const cellId = (point: Point) => Math.round((point.z - CITY_LAYOUT.land.minZ) / STEP) * COLS + Math.round((point.x - CITY_LAYOUT.land.minX) / STEP);
function clearSegment(a: Point, b: Point, radius = ROUTE_RADIUS): boolean {
  const steps = Math.max(1, Math.ceil(Math.hypot(b.x - a.x, b.z - a.z) / .12));
  for (let i = 0; i <= steps; i++) if (!cityWalkable({ x: a.x + (b.x - a.x) * i / steps, z: a.z + (b.z - a.z) * i / steps }, radius)) return false;
  return true;
}
function nearestCell(point: Point, grid: Uint8Array): number {
  const base = cellId(point), candidates: { id: number; distance: number }[] = [];
  for (let dz = -2; dz <= 2; dz++) for (let dx = -2; dx <= 2; dx++) {
    const id = base + dz * COLS + dx;
    if (id < 0 || id >= CELLS || !grid[id]) continue;
    const p = gridPoint(id), distance = Math.hypot(p.x - point.x, p.z - point.z);
    if (distance <= 1.1) candidates.push({ id, distance });
  }
  candidates.sort((a, b) => a.distance - b.distance);
  return candidates.find(c => clearSegment(point, gridPoint(c.id)))?.id ?? -1;
}
/** Radius-safe four-neighbour BFS. Null means invalid/unreachable; [] means already there. */
export function cityPath(from: Point, to: Point): Point[] | null {
  if (!cityWalkable(from, ROUTE_RADIUS) || !cityWalkable(to, ROUTE_RADIUS)) return null;
  if (Math.hypot(to.x - from.x, to.z - from.z) < .01) return [];
  if (!walkingGrid) {
    walkingGrid = new Uint8Array(CELLS);
    for (let id = 0; id < CELLS; id++) walkingGrid[id] = cityWalkable(gridPoint(id), ROUTE_RADIUS) ? 1 : 0;
  }
  const start = nearestCell(from, walkingGrid), end = nearestCell(to, walkingGrid);
  if (start < 0 || end < 0) return null;
  if (lastStart !== start || !lastParents) {
    const parents = new Int32Array(CELLS).fill(-2), queue = new Int32Array(CELLS);
    let count = 1; queue[0] = start; parents[start] = -1;
    for (let head = 0; head < count; head++) {
      const id = queue[head], x = id % COLS, z = Math.floor(id / COLS);
      for (const next of [x > 0 ? id - 1 : -1, x + 1 < COLS ? id + 1 : -1, z > 0 ? id - COLS : -1, z + 1 < ROWS ? id + COLS : -1]) {
        if (next < 0 || !walkingGrid[next] || parents[next] !== -2) continue;
        parents[next] = id; queue[count++] = next;
      }
    }
    lastStart = start; lastParents = parents;
  }
  if (lastParents[end] === -2) return null;
  const reversed: Point[] = [];
  for (let id = end; id !== -1; id = lastParents[id]) reversed.push(gridPoint(id));
  const points = reversed.reverse();
  // Keep only direction changes without cutting corners; retain exact endpoints.
  const route: Point[] = [];
  if (Math.hypot(points[0].x - from.x, points[0].z - from.z) > .01) route.push(points[0]);
  for (let i = 1; i + 1 < points.length; i++) {
    const a = points[i - 1], p = points[i], next = points[i + 1];
    if (p.x - a.x !== next.x - p.x || p.z - a.z !== next.z - p.z) route.push(p);
  }
  const finalGridPoint = points[points.length - 1];
  if (Math.hypot(finalGridPoint.x - to.x, finalGridPoint.z - to.z) > .01) route.push(finalGridPoint);
  route.push({ ...to });
  return route;
}
