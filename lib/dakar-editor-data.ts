/** Portable developer scene format. Angles are radians, dimensions are metres. */
export type EditorObject = {
  id: string; sourceId: string;
  position: [number, number, number]; rotation: [number, number, number]; scale: [number, number, number];
  color?: string; hidden?: boolean; assetUrl?: string; neighborhoodStyle?: "suburban" | "downtown";
  textureUrl?: string; textureRepeat?: [number, number]; textureRotation?: number; textureFlipY?: boolean;
  districtId?: string; landmark?: boolean;
};
export type EditorPoint = { x: number; z: number };
export type EditorDistrict = { id: string; name: string };
export type EditorLot = { id: string; name: string; points: EditorPoint[]; districtId?: string };
export type EditorPrefab = { id: string; name: string; objects: EditorObject[] };
export type EditorSurface = { color?: string; textureUrl?: string; metres?: number };
export type EditorSurfaceRole = 'ground' | 'paving' | 'asphalt' | 'grass';
export type EditorArea = { id: string; name: string; minX: number; maxX: number; minZ: number; maxZ: number; points?: EditorPoint[]; districtId?: string; kind?: "city" | "blank" | "topo"; theme?: 'residential' | 'downtown'; groundRole?: 'ground' | 'grass'; surfaces?: Partial<Record<EditorSurfaceRole, EditorSurface>> };
export type EditorRoad = { id: string; points: EditorPoint[]; width: number; kind: "arterial" | "local"; surface?: "dirt" | "paved"; sidewalkWidth?: number; districtId?: string };
export type EditorDocument = { version: 1; cityId?: "dakar" | "dakar2" | "partner" | "merged" | "topoexport" | "topoexport-0e170d"; objects: EditorObject[]; areas?: EditorArea[]; roads?: EditorRoad[]; districts?: EditorDistrict[]; lots?: EditorLot[]; prefabs?: EditorPrefab[]; environmentVersion?: 1; designVersion?: 1; riverVersion?: 1; frontageVersion?: 1; gardenCityVersion?: 1 };
/** Original-style maps share terrain/tools, but retain separate drafts and saves. */
export const isOriginalDakarMap = (cityId: EditorDocument['cityId']) => !cityId || cityId === 'dakar' || cityId === 'dakar2' || cityId === 'partner' || cityId === 'merged';
export const EDITOR_STORAGE_KEY = "dakarlife-developer-scene-v1";

export function polygonBounds(points: EditorPoint[]) {
  return { minX: Math.min(...points.map(p => p.x)), maxX: Math.max(...points.map(p => p.x)), minZ: Math.min(...points.map(p => p.z)), maxZ: Math.max(...points.map(p => p.z)) };
}
const cross = (a: EditorPoint, b: EditorPoint, c: EditorPoint) => (b.x-a.x)*(c.z-a.z)-(b.z-a.z)*(c.x-a.x);
const onSegment = (a: EditorPoint,b: EditorPoint,p: EditorPoint) => Math.abs(cross(a,b,p)) < 1e-8 && p.x >= Math.min(a.x,b.x)-1e-8 && p.x <= Math.max(a.x,b.x)+1e-8 && p.z >= Math.min(a.z,b.z)-1e-8 && p.z <= Math.max(a.z,b.z)+1e-8;
/** Simple polygons only: no repeated closing point, crossing edges or zero area. */
export function validateEditorPolygon(input: unknown): EditorPoint[] {
  if (!Array.isArray(input) || input.length < 3 || input.length > 100) throw new Error('Land and lots need 3–100 boundary points.');
  const points: EditorPoint[] = input.map(p => {
    if (!p || typeof p !== 'object' || ![p.x,p.z].every(n => typeof n === 'number' && Number.isFinite(n) && Math.abs(n) <= 2000)) throw new Error('Invalid polygon coordinate.');
    return {x:p.x,z:p.z};
  });
  if (new Set(points.map(p => `${p.x},${p.z}`)).size !== points.length) throw new Error('Boundary points must be unique.');
  let area=0;
  for(let i=0;i<points.length;i++) {
    const a=points[i],b=points[(i+1)%points.length]; area+=a.x*b.z-b.x*a.z;
    for(let j=i+1;j<points.length;j++) {
      if(j===i+1 || (i===0 && j===points.length-1)) continue;
      const c=points[j],d=points[(j+1)%points.length],abC=cross(a,b,c),abD=cross(a,b,d),cdA=cross(c,d,a),cdB=cross(c,d,b);
      if((abC*abD<0 && cdA*cdB<0) || onSegment(a,b,c) || onSegment(a,b,d) || onSegment(c,d,a) || onSegment(c,d,b)) throw new Error('Boundary edges cannot cross or touch.');
    }
  }
  if(Math.abs(area)<.02) throw new Error('Boundary must enclose a usable area.');
  return points;
}
export function containsEditorArea(area: Pick<EditorArea,'minX'|'maxX'|'minZ'|'maxZ'|'points'>, x:number,z:number):boolean {
  if(x<area.minX || x>area.maxX || z<area.minZ || z>area.maxZ) return false;
  if(!area.points) return true;
  let inside=false;const p={x,z};
  for(let i=0,j=area.points.length-1;i<area.points.length;j=i++) {
    const a=area.points[j],b=area.points[i];if(onSegment(a,b,p)) return true;
    if((a.z>z)!==(b.z>z) && x<(b.x-a.x)*(z-a.z)/(b.z-a.z)+a.x) inside=!inside;
  }
  return inside;
}
export function createRoundaboutRoad(id:string,center:EditorPoint,radius:number,width=8):EditorRoad {
  if(!Number.isFinite(radius) || !Number.isFinite(width) || width<2 || width>30 || radius<=width/2+3 || radius>500) throw new Error('Roundabout radius must leave room for pavement, sidewalks and an island.');
  const points=Array.from({length:48},(_,i)=>({x:center.x+Math.cos(i*Math.PI/24)*radius,z:center.z+Math.sin(i*Math.PI/24)*radius}));
  points.push({...points[0]});
  if(points.some(p=>!Number.isFinite(p.x)||!Number.isFinite(p.z)||Math.abs(p.x)>2000||Math.abs(p.z)>2000)) throw new Error('Roundabout exceeds map coordinate limits.');
  return {id,points,width,sidewalkWidth:2.2,kind:'local'};
}

/** Round road corners into the existing portable road polyline. */
export function smoothEditorRoad(points: EditorRoad['points']): EditorRoad['points'] {
  if (points.length < 3) return points.map(p => ({...p}));
  // Quadratic corner rounding stays inside the control polygon and keeps both
  // endpoints fixed so connections to other streets remain intact.
  const result: EditorRoad['points'] = [{...points[0]}];
  const maxCorners = Math.min(points.length - 2, 24);
  if (points.length - 2 > maxCorners) throw new Error('Use at most 26 control points when smoothing a road.');
  for (let i=1;i<points.length-1;i++) {
    const a=points[i-1], b=points[i], c=points[i+1];
    const start={x:b.x+(a.x-b.x)*.25,z:b.z+(a.z-b.z)*.25};
    const end={x:b.x+(c.x-b.x)*.25,z:b.z+(c.z-b.z)*.25};
    for(let j=0;j<4;j++){const t=j/3,u=1-t;result.push({x:u*u*start.x+2*u*t*b.x+t*t*end.x,z:u*u*start.z+2*u*t*b.z+t*t*end.z});}
  }
  result.push({...points[points.length-1]});return result;
}

/** Snap a new road point to the nearest existing road centreline, including intersections. */
export function snapRoadPoint(point: {x:number;z:number}, roads: EditorRoad[], radius = 3): {x:number;z:number} {
  let best = radius * radius, result = point;
  for (const road of roads) for (let i = 1; i < road.points.length; i++) {
    const a = road.points[i-1], b = road.points[i], dx = b.x-a.x, dz = b.z-a.z, length = dx*dx+dz*dz;
    const t = length ? Math.max(0,Math.min(1,((point.x-a.x)*dx+(point.z-a.z)*dz)/length)) : 0;
    const candidate = {x:a.x+t*dx,z:a.z+t*dz}, distance = (candidate.x-point.x)**2+(candidate.z-point.z)**2;
    if (distance < best) { best = distance; result = candidate; }
  }
  return result;
}

export function parseEditorDocument(input: unknown): EditorDocument {
  const value = typeof input === "string" ? JSON.parse(input) : input;
  if (!value || typeof value !== "object" || value.version !== 1 || !Array.isArray(value.objects) || value.objects.length > 12000)
    throw new Error("Choose a version 1 Dakar scene with at most 12000 objects.");
  if (value.cityId !== undefined && value.cityId !== "dakar" && value.cityId !== "dakar2" && value.cityId !== "partner" && value.cityId !== "merged" && value.cityId !== "topoexport" && value.cityId !== "topoexport-0e170d") throw new Error("Unknown city.");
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
  const shortName = (name: unknown): string => {
    if(typeof name !== 'string' || !name.trim() || name.length>80) throw new Error('Use a name of 1–80 characters.');
    return name;
  };
  const districts = value.districts === undefined ? undefined : collection(value.districts,100).map(d=>({id:d.id as string,name:shortName(d.name)}));
  const districtIds=new Set(districts?.map(d=>d.id));
  const district = (id:unknown): {districtId?:string} => {
    if(id===undefined)return {};
    if(typeof id!=='string' || !districtIds.has(id)) throw new Error('Unknown district reference.');
    return {districtId:id};
  };
  const lots=value.lots===undefined?undefined:collection(value.lots,2000).map((lot):EditorLot=>({id:lot.id as string,name:shortName(lot.name),points:validateEditorPolygon(lot.points),...district(lot.districtId)}));
  const prefabs=value.prefabs===undefined?undefined:collection(value.prefabs,128).map((prefab):EditorPrefab=>{
    if(!Array.isArray(prefab.objects)||!prefab.objects.length||prefab.objects.length>200)throw new Error('A prefab needs 1–200 objects.');
    return {id:prefab.id as string,name:shortName(prefab.name),objects:parseEditorDocument({version:1,objects:prefab.objects,...(districts?{districts}:{})}).objects};
  });
  const areas = value.areas === undefined ? undefined : collection(value.areas, 100).map((a): EditorArea => {
    if (typeof a.name !== "string" || a.name.trim().length < 1 || a.name.length > 80) throw new Error("Map areas need a short name.");
    const points=a.points===undefined?undefined:validateEditorPolygon(a.points);
    const {minX,maxX,minZ,maxZ}=points?polygonBounds(points):{minX:number(a.minX),maxX:number(a.maxX),minZ:number(a.minZ),maxZ:number(a.maxZ)};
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
    return { id: a.id as string, name: a.name, minX, maxX, minZ, maxZ, ...(points?{points}:{}),...district(a.districtId), ...(a.kind ? { kind: a.kind as EditorArea["kind"] } : {}), ...(a.theme ? { theme: a.theme as EditorArea['theme'] } : {}), ...(a.groundRole ? { groundRole: a.groundRole as EditorArea['groundRole'] } : {}), ...(surfaces ? { surfaces } : {}) };
  });
  const roads = value.roads === undefined ? undefined : collection(value.roads, 1200).map((r): EditorRoad => {
    if (!Array.isArray(r.points) || r.points.length < 2 || r.points.length > 100 || !["arterial", "local"].includes(r.kind as string)) throw new Error("Roads need 2–100 points and a valid kind.");
    if(r.surface!==undefined&&r.surface!=='dirt'&&r.surface!=='paved')throw Error('Invalid road surface.');
    return { id: r.id as string,...district(r.districtId), ...(r.surface?{surface:r.surface as EditorRoad['surface']}:{}), width: number(r.width, 2, 30), ...(r.sidewalkWidth !== undefined ? { sidewalkWidth: number(r.sidewalkWidth, 2, 10) } : {}), kind: r.kind as EditorRoad["kind"], points: r.points.map(p => {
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
  return { version: 1, ...(districts!==undefined?{districts}:{}),...(lots!==undefined?{lots}:{}),...(prefabs!==undefined?{prefabs}:{}), ...(value.gardenCityVersion === 1 ? { gardenCityVersion: 1 } : {}), ...(value.frontageVersion === 1 ? { frontageVersion: 1 } : {}), ...(value.riverVersion === 1 ? { riverVersion: 1 } : {}), ...(value.cityId ? { cityId: value.cityId as EditorDocument["cityId"] } : {}), ...(value.designVersion === 1 ? { designVersion: 1 } : {}), ...(value.environmentVersion === 1 ? { environmentVersion: 1 } : {}), ...(areas !== undefined ? { areas } : {}), ...(roads !== undefined ? { roads } : {}), objects: value.objects.map((o: unknown): EditorObject => {
    if (!o || typeof o !== "object") throw new Error("Invalid scene object.");
    const item = o as Record<string, unknown>;
    if (typeof item.id !== "string" || !/^[a-zA-Z0-9_-]{1,100}$/.test(item.id) || ids.has(item.id) ||
      typeof item.sourceId !== "string" || !/^[a-zA-Z0-9_:-]{1,100}$/.test(item.sourceId)) throw new Error("Scene object IDs must be unique.");
    ids.add(item.id);
    if (item.neighborhoodStyle !== undefined && item.neighborhoodStyle !== 'suburban' && item.neighborhoodStyle !== 'downtown') throw new Error('Invalid neighborhood style.');
    if (item.color !== undefined && (typeof item.color !== "string" || !/^#[0-9a-fA-F]{6}$/.test(item.color))) throw new Error("Use a six digit hex color.");
    if (item.hidden !== undefined && typeof item.hidden !== "boolean") throw new Error("Invalid visibility value.");
    if (item.landmark !== undefined && typeof item.landmark !== 'boolean') throw new Error('Invalid landmark value.');
    if (item.assetUrl !== undefined && (typeof item.assetUrl !== "string" || !/^\/models\/[a-zA-Z0-9_./-]+\.glb$/.test(item.assetUrl) || item.assetUrl.includes("..")))
      throw new Error("Replacement assets must be GLB files inside /models/.");
    if (item.textureUrl !== undefined && (typeof item.textureUrl !== "string" || !/^\/textures\/imports\/[a-zA-Z0-9_-]+\.png$/.test(item.textureUrl)))
      throw new Error("Custom textures must be PNG files inside /textures/imports/.");
    if (item.textureRepeat !== undefined && (!Array.isArray(item.textureRepeat) || item.textureRepeat.length !== 2 || !item.textureRepeat.every(n => typeof n === "number" && Number.isFinite(n) && n >= .05 && n <= 100)))
      throw new Error("Texture tiling must contain two values between 0.05 and 100.");
    if (item.textureRotation !== undefined && (typeof item.textureRotation !== "number" || !Number.isFinite(item.textureRotation) || item.textureRotation < -1000 || item.textureRotation > 1000))
      throw new Error("Texture rotation is invalid.");
    if (item.textureFlipY !== undefined && typeof item.textureFlipY !== "boolean") throw new Error("Texture flip setting is invalid.");
    return { id: item.id, sourceId: item.sourceId, ...district(item.districtId),...(item.landmark!==undefined?{landmark:item.landmark as boolean}:{}), ...(item.neighborhoodStyle ? {neighborhoodStyle: item.neighborhoodStyle as EditorObject["neighborhoodStyle"]} : {}), position: tuple(item.position, -2000, 2000), rotation: tuple(item.rotation, -1000, 1000),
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
  const lots=new Set(doc.lots?.map(l=>l.id));
  const sourceAreas = doc.areas?.length ? doc.areas : [{ ...originalArea }];
  return parseEditorDocument({ ...doc,
    objects: [...doc.objects, ...doc.objects.map(o => ({ ...o, id: uniqueId(o.id, objects), position: [o.position[0] + dx, o.position[1], o.position[2] + dz] }))],
    roads: doc.roads ? [...doc.roads, ...doc.roads.map(r => ({ ...r, id: uniqueId(r.id, roads), points: r.points.map(p => ({ x: p.x + dx, z: p.z + dz })) }))] : undefined,
    ...(doc.lots?{lots:[...doc.lots,...doc.lots.map(l=>({...l,id:uniqueId(l.id,lots),points:l.points.map(p=>({x:p.x+dx,z:p.z+dz}))}))]}:{}),
    areas: [...sourceAreas, ...sourceAreas.map(a => ({ ...a, id: uniqueId(a.id, areas), name: `${a.name.slice(0, 70)} copy`, minX: a.minX + dx, maxX: a.maxX + dx, minZ: a.minZ + dz, maxZ: a.maxZ + dz,...(a.points?{points:a.points.map(p=>({x:p.x+dx,z:p.z+dz}))}:{}) }))] });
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
