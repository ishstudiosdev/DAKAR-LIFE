export type Point = { x: number; y: number };
export type Place = {
  id: string;
  name: string;
  seller: string;
  role: string;
  x: number;
  y: number;
  w: number;
  d: number;
  color: string;
  kind: "home" | "food" | "fashion" | "furniture" | "car" | "landmark";
  /** Wall height in pixels; defaults to a two-storey shop. */
  h?: number;
  architecture?: "terrace" | "market" | "glass" | "pavilion" | "arena" | "civic";
  /** Menu line for food places. */
  offer?: string;
  outdoor?: boolean;
};
export type Footprint = { x: number; y: number; w: number; d: number };
export type Prop = Footprint & {
  kind: "fountain" | "stall" | "boat" | "bench" | "tower" | "parasol" | "statue";
  color?: string;
  h?: number;
};
export type NeighborhoodId =
  | "centre-ville"
  | "sandaga"
  | "plateau"
  | "almadies"
  | "yoff"
  | "grand-theatre";
export type Neighborhood = {
  id: NeighborhoodId;
  name: string;
  tagline: string;
  color: string;
  ground: [string, string];
  road: string;
  /** Two-tile-wide road bands; walkable, purely visual. */
  roads: { axis: "x" | "y"; at: number }[];
  /** Walkable ground patches drawn over the base tiles (parks, sand, plazas). */
  zones: (Footprint & { colors: [string, string] })[];
  places: Place[];
  /** Lot used for the player's home when this is their neighborhood. */
  home: Footprint;
  props: Prop[];
  trees: [number, number, boolean][];
  labels: [string, number, number][];
  spawn: Point;
};
export const DISTRICT_SIZE = 36;
// Compact street blocks frame generous public spaces. Destinations and collision
// footprints share this data; decorative buildings are real, navigable businesses.
const shop = (id:string,name:string,seller:string,role:string,x:number,y:number,w:number,d:number,color:string,
  kind:Place["kind"]="landmark",architecture:Place["architecture"]="terrace",h=78):Place =>
  ({id,name,seller,role,x,y,w,d,color,kind,architecture,h});
const streets = (xs:number[],ys:number[]):Neighborhood["roads"] => [
  ...xs.map(at=>({axis:"x" as const,at})),...ys.map(at=>({axis:"y" as const,at}))];
const patch = (x:number,y:number,w:number,d:number,a:string,b=a) => ({x,y,w,d,colors:[a,b] as [string,string]});
const palms = (...points:[number,number][]):Neighborhood["trees"] => points.map(([x,y])=>[x,y,true]);
const stall = (x:number,y:number,i:number):Prop => ({kind:"stall",x,y,w:1,d:1,color:["#ff6b58","#ffc83d","#15bfa0","#6085ee"][i%4]});
export const NEIGHBORHOODS: Neighborhood[] = [
  {
    id:"centre-ville",name:"Centre Ville Park",tagline:"Jardins, jeux et terrasses au cœur de Dakar",
    color:"#19b58b",ground:["#f3e3c4","#eeddbb"],road:"#53677c",roads:streets([11,22],[11,22]),
    zones:[patch(13,13,9,9,"#69c875","#72ce7c"),patch(17,13,2,9,"#ffe4a8"),patch(13,17,9,2,"#ffe4a8"),
      patch(13,25,8,7,"#88bff0","#91c7f5"),patch(24,13,8,8,"#f1c7a1")],
    places:[
      shop("cafe","Café Teranga","Awa","Café Touba, fataya et terrasse animée",13,5,7,4,"#ff795b","food","terrace",68),
      shop("wave","Point Wave","Aïda","Transferts et services du quartier",25,5,5,4,"#28bddd","landmark","glass",72),
      shop("salon","Salon Marième","Marième","Coiffure, barbe et nouvelles du quartier",25,26,6,4,"#e75eaa","fashion","terrace",82),
      shop("arcade","Pixel Dakar","Ibra","Tournois d’arcade et défis entre amis",4,25,5,5,"#7562dc","landmark","pavilion",72),
      shop("skate-park","Parc des riders","Saliou","Figures, initiations et défis de skate",14,26,6,3,"#259fc5","landmark","arena",24),
      shop("garden-club","Maison du jardin","Rama","Jardin partagé et missions solidaires",4,14,5,5,"#29af8c","landmark","pavilion",54),
      shop("book-cafe","Librairie Baobab","Sokhna","Ateliers d’écriture et commandes créatives",25,14,6,5,"#f4b632","landmark","terrace",94),
    ],
    home:{x:5,y:5,w:5,d:5},props:[{kind:"fountain",x:16,y:16,w:4,d:4},{kind:"bench",x:14,y:15,w:1,d:2},{kind:"bench",x:20,y:19,w:1,d:2}],
    trees:[...palms([14,14],[20,14],[14,20],[20,20],[32,8],[32,27],[8,32]),[3,20,false],[10,20,false]],
    labels:[["Jardin de la Teranga",18,13],["Place des riders",17,31]],spawn:{x:12,y:12},
  },
  {
    id:"sandaga",name:"Sandaga",tagline:"Halles colorées, artisans et commerce de rue",
    color:"#ffaf35",ground:["#f6d49b","#f1cc90"],road:"#59647b",roads:streets([11,23],[11,23]),
    zones:[patch(13,13,10,10,"#ffc772","#ffd38c"),patch(3,25,19,8,"#f6dfaf"),patch(25,13,8,10,"#efb9a4")],
    places:[
      shop("sandaga-market","Halles de Sandaga","Fatou","Épices, tissus et négociation au grand marché",14,14,8,6,"#f07838","landmark","market",88),
      shop("fashion","Atelier Ndeye","Ndeye","Créations sur mesure et tissus wax",4,4,5,5,"#24b7a1","fashion","terrace",86),
      shop("record-shop","Disques Dakar","Aziz","Sélections vinyles et sets de DJ",14,4,7,5,"#e5588f","landmark","terrace",78),
      shop("street-kitchen","Cour des saveurs","Binta","Défis de cuisine et plats du marché",4,15,5,5,"#f8b638","food","market",54),
      shop("delivery-hub","Teranga Express","Ousmane","Préparer et expédier les commandes locales",26,15,6,5,"#3da9e8","landmark","pavilion",64),
      shop("craft-house","Cour des artisans","Adama","Objets d’art, peinture et commandes",4,26,6,5,"#b572d4","landmark","market",66),
      shop("rooftop-radio","Radio Sandaga","Daba","Chroniques locales et rencontres sur le toit",14,26,7,5,"#fd8774","landmark","terrace",110),
      shop("juice-bar","Bissap Club","Amy","Jus frais et petites missions de service",26,26,6,5,"#31bd8b","food","pavilion",54),
    ],home:{x:26,y:4,w:5,d:5},
    props:[...[14,17,20].map((x,i)=>stall(x,21,i)),...[4,7].map((x,i)=>stall(x,21,i+2))],
    trees:palms([3,10],[32,10],[21,32],[32,32],[10,26]),labels:[["La place des épices",18,13],["Rue des créateurs",15,33]],spawn:{x:12,y:12},
  },
  {
    id:"plateau",name:"Plateau",tagline:"Le quartier des affaires autour de la place civique",
    color:"#4299dc",ground:["#dfe7df","#e7eee5"],road:"#4a5d75",roads:streets([11,22],[11,22]),
    zones:[patch(13,13,9,9,"#f7dea5","#ffe7b8"),patch(14,14,7,7,"#83ca91"),patch(17,13,1,9,"#fff0cc"),patch(13,17,9,1,"#fff0cc")],
    places:[
      shop("tour-diallo","Tour Diallo","M. Diallo","Contrats professionnels et rencontres d’affaires",4,4,5,5,"#4b9dd2","landmark","glass",172),
      shop("car","Garage Mamadou","Mamadou","Voitures, entretien et missions mécaniques",25,25,6,5,"#ffad37","car","pavilion",72),
      shop("tech-campus","Dakar Innovation","Aissatou","Prototypes, commandes numériques et projets tech",25,4,6,5,"#4ecdc4","landmark","glass",132),
      shop("design-studio","Studio Atlantique","Yacine","Contrats de design et campagnes de marque",14,25,6,5,"#8580e8","landmark","terrace",116),
      shop("business-cafe","Café des affaires","Mame","Déjeuners et service aux bureaux",4,14,5,5,"#fc8865","food","terrace",84),
      shop("city-hall","Maison citoyenne","Aminata","Missions publiques et entraide du quartier",25,14,6,5,"#47b693","landmark","civic",104),
    ],home:{x:4,y:25,w:5,d:5},
    props:[{kind:"tower",x:14,y:4,w:6,d:5,h:142,color:"#72aeda"},{kind:"statue",x:17,y:17,w:2,d:2,h:48}],
    trees:[...[ [13,13],[21,13],[13,21],[21,21],[3,11],[32,22] ].map(([x,y])=>[x,y,false] as [number,number,boolean])],
    labels:[["Place de l’Indépendance",18,20]],spawn:{x:12,y:12},
  },
  {
    id:"almadies",name:"Almadies",tagline:"Promenade de l’océan, surf et soirées en terrasse",
    color:"#13bcb7",ground:["#f5e4be","#efdab0"],road:"#597084",roads:streets([14,29],[18,30]),
    zones:[patch(2,7,31,3,"#f7d47b","#ffdd93"),patch(3,10,10,7,"#92d6bc"),patch(16,21,6,8,"#e3b8e5"),patch(3,32,29,2,"#a2d6a0")],
    places:[
      shop("la-pointe","Restaurant La Pointe","Khady","Cuisine de l’océan sur une terrasse panoramique",22,11,6,4,"#ff7e69","food","terrace",72),
      shop("furniture","Maison & Teranga","Moussa","Meubles et objets pour ton intérieur",5,24,5,5,"#f5be50","furniture","terrace",82),
      {...shop("beach-ngor","Plage de Ngor","Fadel","Initiation au surf et équilibre sur la planche",1,12,2,3,"#31c9ca","landmark","pavilion",26),outdoor:true},
      shop("surf-club","Nautilus Surf Club","Lamine","Cours de surf et défis sur la corniche",5,11,6,4,"#20bfc4","landmark","pavilion",48),
      shop("beach-club","Club de la Corniche","Nabou","Sets en terrasse et soirées mbalax",17,23,5,5,"#cf6ccb","landmark","terrace",94),
      shop("ocean-photo","Studio des vagues","Malick","Reportages photo et portraits en bord de mer",5,20,6,2,"#6e9bea","landmark","pavilion",44),
    ],home:{x:24,y:24,w:5,d:5},
    props:[...[5,11,20,27].map((x,i)=>({kind:"parasol" as const,x,y:7,w:1,d:1,color:["#ff7470","#ffc747","#27bba5","#7f89ee"][i]})),{kind:"bench",x:18,y:11,w:1,d:2}],
    trees:palms([3,10],[12,10],[19,10],[31,10],[3,22],[32,22],[11,32],[23,32]),
    labels:[["Promenade de l’océan",18,9],["Les terrasses de la Corniche",20,21]],spawn:{x:15,y:19},
  },
  {
    id:"yoff",name:"Yoff",tagline:"Pirogues peintes, sport et village des pêcheurs",
    color:"#27b4d2",ground:["#f5dbad","#eed09e"],road:"#637185",roads:streets([12,24],[15,30]),
    zones:[patch(3,21,9,9,"#edb670","#f8c782"),patch(26,18,5,11,"#a4dbcb"),patch(15,21,8,8,"#edd7b1")],
    places:[
      shop("fish-market","Marché aux poissons","Mbaye","Pêche du jour et livraisons des pirogues",16,6,6,5,"#29aeca","food","market",54),
      {...shop("beach-yoff","Plage de Yoff","Doudou","Accueil des pirogues et paniers de la pêche du jour",15,4,5,1,"#efae49","landmark","pavilion",22),outdoor:true},
      shop("arene-yoff","Arène de Yoff","Pape","Entraînement, lutte et tournois du quartier",4,22,7,6,"#ef9b42","landmark","arena",36),
      shop("boat-workshop","Atelier des pirogues","Cheikh","Peinture et réparation des bateaux",16,22,6,6,"#ec755e","landmark","market",64),
      shop("coast-fitness","Yoff Sport","Aïcha","Coaching sportif sur la promenade",27,21,4,5,"#5eb66b","landmark","pavilion",48),
      shop("fishing-coop","Coopérative lébou","Samba","Préparer les paniers et organiser la pêche",16,17,6,3,"#e9b741","landmark","terrace",66),
    ],home:{x:4,y:6,w:5,d:5},
    props:[...[9,17,25].map((y,i)=>({kind:"boat" as const,x:33,y,w:1,d:3,color:["#ff7358","#ffd047","#23b3bd"][i]}))],
    trees:palms([22,5],[10,20],[22,32],[3,16],[29,29],[30,12]),labels:[["Village des pirogues",21,13],["Place des champions",8,29]],spawn:{x:13,y:16},
  },
  {
    id:"grand-theatre",name:"Grand Théâtre",tagline:"La scène créative : musique, cinéma et danse",
    color:"#b86fdd",ground:["#ead8e6","#f1e2ed"],road:"#655f83",roads:streets([9,28],[21,32]),
    zones:[patch(11,12,17,9,"#f6cfab","#ffe1bc"),patch(12,13,9,7,"#f8cf78"),patch(3,24,24,7,"#e6c7e8")],
    places:[
      shop("grand-theatre","Grand Théâtre","Coumba","Concerts, scène ouverte et soirées mbalax",12,4,12,7,"#a16ed6","landmark","civic",112),
      shop("dibiterie","Dibiterie Chez Tapha","Tapha","Dibi et service après les spectacles",3,24,5,5,"#f97d56","food","market",58),
      shop("recording-studio","Studio Mbalax","Wally","Sessions d’enregistrement et jingles",3,13,5,5,"#648be0","landmark","terrace",88),
      shop("dance-school","Maison du sabar","Ndeye Fall","Cours de danse et répétitions de troupe",12,24,7,5,"#e767a3","landmark","pavilion",76),
      shop("cinema","Cinéma Étoile","Moussa Sène","Projections et accueil du public",23,14,4,5,"#ffbc45","landmark","civic",90),
      {...shop("beach-sport","Plage des champions","Awa Diop","Préparation physique et pas de lutte sur le sable",30,25,2,3,"#ef8268","landmark","arena",16),outdoor:true},
      shop("art-gallery","Galerie des couleurs","Selly","Expositions et commandes de portraits",12,14,7,5,"#24b5ab","landmark","terrace",68),
    ],home:{x:23,y:24,w:5,d:5},props:[{kind:"fountain",x:20,y:15,w:2,d:3}],
    trees:palms([3,8],[26,6],[3,31],[26,31],[8,20],[27,20]),
    labels:[["Parvis des artistes",18,12],["Rue du rythme",17,30]],spawn:{x:10,y:22},
  },
];
export const DEFAULT_NEIGHBORHOOD: NeighborhoodId = "centre-ville";
export function neighborhood(id: string): Neighborhood {
  return (
    NEIGHBORHOODS.find((n) => n.id === id) ??
    NEIGHBORHOODS.find((n) => n.id === DEFAULT_NEIGHBORHOOD)!
  );
}
const fold = (s: string) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "");
/**
 * The player's home neighborhood. Saves made before neighborhoods existed only
 * stored the chosen name in `location`, so fall back to matching that.
 */
export function resolveNeighborhood(
  id: string | undefined,
  location?: string,
): NeighborhoodId {
  if (id && NEIGHBORHOODS.some((n) => n.id === id)) return id as NeighborhoodId;
  const byName = location
    ? NEIGHBORHOODS.find((n) => fold(n.name) === fold(location))
    : undefined;
  return byName?.id ?? DEFAULT_NEIGHBORHOOD;
}
// ─── The connected city ────────────────────────────────────────────────────
// Districts keep their local 36×36 layouts above; the grid below places them
// side by side so the whole of Dakar is one walkable map:
//
//   Almadies │ Centre Ville Park │ Yoff
//   Sandaga  │ Plateau           │ Grand Théâtre
//
// Boulevards run along every seam, and each district's own streets run edge
// to edge, so the road network is connected end to end.
const GRID: Record<NeighborhoodId, [number, number]> = {
  almadies: [0, 0],
  "centre-ville": [1, 0],
  yoff: [2, 0],
  sandaga: [0, 1],
  plateau: [1, 1],
  "grand-theatre": [2, 1],
};
export const CITY_W = DISTRICT_SIZE * 3;
export const CITY_H = DISTRICT_SIZE * 2;
export const origin = (id: NeighborhoodId): Point => ({
  x: GRID[id][0] * DISTRICT_SIZE,
  y: GRID[id][1] * DISTRICT_SIZE,
});
const offset = <T extends Point>(r: T, o: Point): T => ({
  ...r,
  x: r.x + o.x,
  y: r.y + o.y,
});
/** A district in city coordinates. */
export type District = Omit<Neighborhood, "roads"> & {
  bounds: Footprint;
  roads: Footprint[];
};
export const DISTRICTS: District[] = NEIGHBORHOODS.map((n) => {
  const o = origin(n.id);
  return {
    ...n,
    bounds: { ...o, w: DISTRICT_SIZE, d: DISTRICT_SIZE },
    roads: n.roads.map((r) =>
      r.axis === "x"
        ? { x: o.x + r.at, y: o.y, w: 2, d: DISTRICT_SIZE }
        : { x: o.x, y: o.y + r.at, w: DISTRICT_SIZE, d: 2 },
    ),
    zones: n.zones.map((z) => offset(z, o)),
    places: n.places.map((p) => offset(p, o)),
    home: offset(n.home, o),
    props: n.props.map((p) => offset(p, o)),
    trees: n.trees.map(([x, y, palm]) => [x + o.x, y + o.y, palm]),
    labels: n.labels.map(([t, x, y]) => [t, x + o.x, y + o.y]),
    spawn: offset(n.spawn, o),
  };
});
/** Seam boulevards between districts. */
export const BOULEVARDS: Footprint[] = [
  { x: DISTRICT_SIZE - 1, y: 0, w: 2, d: CITY_H },
  { x: DISTRICT_SIZE * 2 - 1, y: 0, w: 2, d: CITY_H },
  { x: 0, y: DISTRICT_SIZE - 1, w: CITY_W, d: 2 },
];
export const district = (id: NeighborhoodId) =>
  DISTRICTS.find((d) => d.id === id)!;
export function districtAt(p: Point): District {
  const col = Math.min(2, Math.max(0, Math.floor(p.x / DISTRICT_SIZE))),
    row = Math.min(1, Math.max(0, Math.floor(p.y / DISTRICT_SIZE)));
  return DISTRICTS.find((d) => GRID[d.id][0] === col && GRID[d.id][1] === row)!;
}
export function homePlace(hood: NeighborhoodId): Place {
  const d = district(hood);
  return {
    id: "home",
    name: "Chez toi",
    seller: "",
    role: `Ton chez-toi à ${d.name}`,
    ...d.home,
    color: "#e6bc80",
    kind: "home",
  };
}
/** Every building in the city; the home exists only in the player's district. */
export function cityPlaces(homeHood: NeighborhoodId): Place[] {
  return [homePlace(homeHood), ...DISTRICTS.flatMap((d) => d.places)];
}
/** Finds a shop or landmark anywhere in the city (city coordinates). */
export function findPlace(id: string) {
  for (const d of DISTRICTS) {
    const place = d.places.find((p) => p.id === id);
    if (place) return { place, hood: d.id };
  }
  return undefined;
}
export const entrance = (p: Place): Point => ({
  x: p.x + Math.floor(p.w / 2),
  y: p.y + p.d,
});
const within = (r: Footprint, x: number, y: number) =>
  x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.d;
// One continuous coastline for the whole city: the Atlantic runs along the
// north and east edges and rounds the north-east corner in a smooth curve.
export const COAST_NORTH = 4;
export const COAST_WEST = 1;
export const COAST_EAST = CITY_W - 4;
export const BEACH_SECTIONS = [
  {id:'beach-ngor',side:'west',x:1,y:9,w:4,d:14},
  {id:'beach-yoff',side:'north',x:84,y:4,w:12,d:3},
  {id:'beach-sport',side:'east',x:101,y:57,w:3,d:11},
] as const;
const COAST_CORNER = 7;
export function isWater(x: number, y: number) {
  if (x < COAST_WEST || y < COAST_NORTH || x >= COAST_EAST) return true;
  const cx = COAST_EAST - COAST_CORNER,
    cy = COAST_NORTH + COAST_CORNER;
  return x >= cx && y < cy && Math.hypot(x + 0.5 - cx, y + 0.5 - cy) > COAST_CORNER;
}
/** Sand along the shore: land within two steps of the sea. */
export function isBeach(x: number, y: number) {
  if (isWater(x, y)) return false;
  if(BEACH_SECTIONS.some(r=>within(r,x,y)))return true;
  for (let dx = -2; dx <= 2; dx++)
    for (let dy = -2; dy <= 2; dy++)
      if (Math.abs(dx) + Math.abs(dy) <= 2 && isWater(x + dx, y + dy)) return true;
  return false;
}

/** Precomputed walkability for fast pathfinding over the whole city. */
export type CityMap = {
  homeHood: NeighborhoodId;
  solid: Uint8Array;
  road: Uint8Array;
  crosswalk: Uint8Array;
};
const at = (x: number, y: number) => y * CITY_W + x;
export function buildCity(homeHood: NeighborhoodId): CityMap {
  const solid = new Uint8Array(CITY_W * CITY_H),
    road = new Uint8Array(CITY_W * CITY_H);
  const fill = (r: Footprint, grid: Uint8Array) => {
    for (let x = Math.max(0, r.x); x < Math.min(CITY_W, r.x + r.w); x++)
      for (let y = Math.max(0, r.y); y < Math.min(CITY_H, r.y + r.d); y++)
        grid[at(x, y)] = 1;
  };
  for (let x = 0; x < CITY_W; x++)
    for (let y = 0; y < CITY_H; y++)
      if (x < 1 || y < 1 || x >= CITY_W - 1 || y >= CITY_H - 1)
        solid[at(x, y)] = 1;
  for (const d of DISTRICTS) {
    d.places.forEach((p) => fill(p, solid));
    d.props.forEach((p) => fill(p, solid));
    d.roads.forEach((r) => fill(r, road));
  }
  fill(homePlace(homeHood), solid);
  for (let x = 0; x < CITY_W; x++)
    for (let y = 0; y < CITY_H; y++) if (isWater(x, y)) solid[at(x, y)] = 1;
  BOULEVARDS.forEach((r) => fill(r, road));
  const crosswalk = new Uint8Array(CITY_W * CITY_H);
  const roadAt=(x:number,y:number)=>x>=0&&y>=0&&x<CITY_W&&y<CITY_H&&!!road[at(x,y)]&&!solid[at(x,y)];
  for(let x=1;x<CITY_W-1;x++)for(let y=1;y<CITY_H-1;y++) {
    if(!roadAt(x,y)||!roadAt(x-1,y)||!roadAt(x+1,y)||!roadAt(x,y-1)||!roadAt(x,y+1))continue;
    for(const [dx,dy] of [[0,0],[1,0],[-1,0],[0,1],[0,-1]])if(roadAt(x+dx,y+dy))crosswalk[at(x+dx,y+dy)]=1;
  }
  return { homeHood, solid, road, crosswalk };
}
export const walkable = (m: CityMap, x: number, y: number) =>
  x >= 0 && y >= 0 && x < CITY_W && y < CITY_H && !m.solid[at(x, y)];
export const isRoad = (m: CityMap, x: number, y: number) =>
  walkable(m, x, y) && !!m.road[at(x, y)];
export const pedestrianWalkable=(m:CityMap,x:number,y:number)=>
  walkable(m,x,y)&&(!m.road[at(x,y)]||!!m.crosswalk[at(x,y)]);

// Breadth-first search to the first tile `accept` likes, moving only through
// tiles `pass` allows. Returns the steps after `from` ([] when already there),
// or null when nothing acceptable is reachable.
function search(
  from: Point,
  accept: (x: number, y: number) => boolean,
  pass: (x: number, y: number) => boolean,
): Point[] | null {
  const sx = Math.round(from.x),
    sy = Math.round(from.y);
  if (accept(sx, sy)) return [];
  const prev = new Int32Array(CITY_W * CITY_H).fill(-1);
  const start = at(sx, sy);
  prev[start] = start;
  const queue = [start];
  for (let i = 0; i < queue.length; i++) {
    const cur = queue[i],
      cx = cur % CITY_W,
      cy = (cur - cx) / CITY_W;
    for (const [dx, dy] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ]) {
      const nx = cx + dx,
        ny = cy + dy;
      if (nx < 0 || ny < 0 || nx >= CITY_W || ny >= CITY_H) continue;
      const n = at(nx, ny);
      if (prev[n] !== -1 || !pass(nx, ny)) continue;
      prev[n] = cur;
      if (accept(nx, ny)) {
        const path: Point[] = [];
        for (let c = n; c !== start; c = prev[c])
          path.unshift({ x: c % CITY_W, y: Math.floor(c / CITY_W) });
        return path;
      }
      queue.push(n);
    }
  }
  return null;
}
/** Walking route; [] when unreachable or already there. */
export function cityPath(m: CityMap, from: Point, to: Point): Point[] {
  const tx = Math.round(to.x),
    ty = Math.round(to.y);
  if (!walkable(m, tx, ty)) return [];
  return (
    search(from, (x, y) => x === tx && y === ty, (x, y) => pedestrianWalkable(m,x,y)) ??
    []
  );
}
/** Driving route along roads only; null when the roads don't connect. */
export function roadPath(m: CityMap, from: Point, to: Point): Point[] | null {
  if(!isRoad(m,Math.round(from.x),Math.round(from.y))||!isRoad(m,Math.round(to.x),Math.round(to.y)))return null;
  const tx = Math.round(to.x),
    ty = Math.round(to.y);
  return search(from, (x, y) => x === tx && y === ty, (x, y) => isRoad(m, x, y));
}
/** Nearest road tile on foot, with the walking route to it. */
export function nearestRoad(m: CityMap, from: Point) {
  const path = search(from, (x, y) => isRoad(m, x, y) && !!m.crosswalk[at(x,y)], (x, y) => pedestrianWalkable(m, x, y));
  if (!path) return null;
  const tile = path.at(-1) ?? { x: Math.round(from.x), y: Math.round(from.y) };
  return { tile, path };
}

// ─── Getting around ────────────────────────────────────────────────────────
export type RideKind = "taxi" | "car-rapide" | "car";
export const CAR_RAPIDE_FARE = 150;
/** Movement speeds in tiles per second. */
export const WALK_SPEED = 3.5;
export const RIDE_SPEED: Record<RideKind, number> = {
  taxi: 12,
  "car-rapide": 8,
  car: 12,
};
export const CAR_ID = "car-504";
export const CAR_PRICE = 350000;
/** Each district's car rapide stop sits on the road at its spawn crossroads. */
export const carRapideStops = () =>
  DISTRICTS.map((d) => ({ hood: d.id, name: d.name, point: d.spawn }));
/** Dakar taxi pricing: a pickup charge plus distance, rounded to 50 VCFA. */
export const taxiFare = (tiles: number) =>
  Math.round((500 + tiles * 20) / 50) * 50;
export type RidePlan = {
  vehicleId?: string;
  kind: RideKind;
  /** Walk from the player to the pickup point. */
  walk: Point[];
  pickup: Point;
  /** Road route the vehicle drives with the player aboard. */
  route: Point[];
  dropoff: Point;
  /** Walk from the drop-off to the destination. */
  finish: Point[];
  fare: number;
};
/**
 * Plans a trip from `from` to `target`. Taxis and private cars pick up at the
 * nearest curb and drop off at the curb nearest the target; the car rapide
 * only runs between district stops. Null when no route exists.
 */
export function planRide(
  m: CityMap,
  from: Point,
  kind: RideKind,
  target: Point,
): RidePlan | null {
  let walk: Point[] | null, pickup: Point, dropoff: Point;
  if (kind === "car-rapide") {
    // Board at the stop that is quickest to walk to; alight at the stop
    // nearest the destination.
    const stops = carRapideStops().map((s) => s.point);
    const options = stops
      .map((p) => ({ p, walk: search(from, (x, y) => x === p.x && y === p.y, (x, y) => pedestrianWalkable(m, x, y)) }))
      .filter((o): o is { p: Point; walk: Point[] } => !!o.walk)
      .sort((a, b) => a.walk.length - b.walk.length);
    if (!options.length) return null;
    ({ p: pickup, walk } = options[0]);
    dropoff = [...stops].sort(
      (a, b) =>
        Math.abs(a.x - target.x) + Math.abs(a.y - target.y) -
        (Math.abs(b.x - target.x) + Math.abs(b.y - target.y)),
    )[0];
    if (dropoff.x === pickup.x && dropoff.y === pickup.y) return null;
  } else {
    const start = nearestRoad(m, from),
      end = nearestRoad(m, target);
    if (!start || !end) return null;
    ({ tile: pickup, path: walk } = start);
    dropoff = end.tile;
  }
  const route = roadPath(m, pickup, dropoff);
  if (!route || !route.length) return null;
  const finish = cityPath(m, dropoff, target);
  return {
    kind,
    walk: walk ?? [],
    pickup,
    route,
    dropoff,
    finish,
    fare:
      kind === "taxi" ? taxiFare(route.length) : kind === "car-rapide" ? CAR_RAPIDE_FARE : 0,
  };
}
/**
 * A short stretch of road leading up to `to`, so an arriving vehicle drives
 * in rather than popping into existence.
 */
export function approachRoute(m: CityMap, to: Point, steps = 8): Point[] {
  const prev = new Map<string, Point | null>([[`${to.x},${to.y}`, null]]);
  let frontier = [to],
    far = to;
  for (let i = 0; i < steps && frontier.length; i++) {
    const next: Point[] = [];
    for (const p of frontier)
      for (const [dx, dy] of [
        [1, 0],
        [-1, 0],
        [0, 1],
        [0, -1],
      ]) {
        const q = { x: p.x + dx, y: p.y + dy },
          k = `${q.x},${q.y}`;
        if (prev.has(k) || !isRoad(m, q.x, q.y)) continue;
        prev.set(k, p);
        next.push(q);
      }
    if (next.length) far = next[Math.floor(next.length / 2)];
    frontier = next;
  }
  // Walk back from the far tile to `to`.
  const route: Point[] = [];
  for (let c = prev.get(`${far.x},${far.y}`); c; c = prev.get(`${c.x},${c.y}`) ?? null)
    route.push(c);
  return [far, ...route];
}
/**
 * Interior walkability for the home (`true`) and the furniture shop
 * (`"shop"`); `furniture` lists footprints that block.
 */
export function blocked(
  x: number,
  y: number,
  inside: boolean | "shop" = false,
  furniture: Footprint[] = [],
): boolean {
  const hit = furniture.some(
    (p) => x >= p.x && x < p.x + p.w && y >= p.y && y < p.y + p.d,
  );
  if (inside === "shop") return x < 0 || y < 0 || x >= 10 || y >= 10 || hit;
  return (
    x < 0 ||
    y < 0 ||
    x >= 10 ||
    y >= 10 ||
    (y < 4 && (x < 3 || x > 6)) ||
    (x < 3 && y >= 7) ||
    hit
  );
}
// Four-neighbour BFS guarantees no diagonal clipping through shop corners.
export function findPath(
  from: Point,
  to: Point,
  inside: boolean | "shop" = false,
  furniture: Footprint[] = [],
): Point[] {
  const start = { x: Math.round(from.x), y: Math.round(from.y) };
  const end = { x: Math.round(to.x), y: Math.round(to.y) };
  if (blocked(end.x, end.y, inside, furniture)) return [];
  const key = (p: Point) => `${p.x},${p.y}`;
  const queue = [start],
    visited = new Map<string, Point | null>([[key(start), null]]);
  for (let i = 0; i < queue.length; i++) {
    const p = queue[i];
    if (key(p) === key(end)) {
      const path: Point[] = [];
      let cursor: Point | null = p;
      while (cursor && key(cursor) !== key(start)) {
        path.unshift(cursor);
        cursor = visited.get(key(cursor)) ?? null;
      }
      return path;
    }
    for (const [dx, dy] of [
      [1, 0],
      [-1, 0],
      [0, 1],
      [0, -1],
    ]) {
      const next = { x: p.x + dx, y: p.y + dy };
      if (
        !blocked(next.x, next.y, inside, furniture) &&
        !visited.has(key(next))
      ) {
        visited.set(key(next), p);
        queue.push(next);
      }
    }
  }
  return [];
}
export function project(p: Point, angle: number): Point {
  let { x, y } = p;
  for (let i = 0; i < angle; i++) [x, y] = [-y, x];
  return { x: (x - y) * 32, y: (x + y) * 16 };
}
export function unproject(p: Point, angle: number): Point {
  let x = p.x / 64 + p.y / 32,
    y = p.y / 32 - p.x / 64;
  for (let i = 0; i < angle; i++) [x, y] = [y, -x];
  return { x, y };
}
