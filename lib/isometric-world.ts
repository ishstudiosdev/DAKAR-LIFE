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
  kind: "home" | "food" | "fashion" | "furniture" | "car" | "landmark" | "activity";
  /** Wall height in pixels; defaults to a two-storey shop. */
  h?: number;
  /** Menu line for food places. */
  offer?: string;
};
export type Footprint = { x: number; y: number; w: number; d: number };
export type Prop = Footprint & {
  kind: "fountain" | "stall" | "boat" | "bench" | "tower" | "block" | "kiosk" | "vendor" | "lamp" | "parasol" | "statue" | "renaissance" | "billboard";
  color?: string;
  h?: number;
  label?: string;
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
  /** Two-tile-wide local streets; boulevards are wider. */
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
const STALL_COLORS = ["#d14e3b", "#e8a72f", "#2d8a6e", "#3b6fb0"];
const stall = (x: number, y: number, i: number): Prop => ({
  kind: "stall",
  x,
  y,
  w: 1,
  d: 1,
  color: STALL_COLORS[i % STALL_COLORS.length],
});
export const NEIGHBORHOODS: Neighborhood[] = [
  {
    id: "centre-ville",
    name: "Centre Ville Park",
    tagline: "Le parc central où tout Dakar se retrouve",
    color: "#2d6a4f",
    ground: ["#e5d2af", "#dcc8a3"],
    road: "#777e79",
    roads: [
      { axis: "x", at: 11 },
      { axis: "x", at: 22 },
      { axis: "y", at: 11 },
      { axis: "y", at: 22 },
    ],
    zones: [
      { x: 12, y: 12, w: 12, d: 12, colors: ["#8eaa68", "#98b374"] },
      { x: 14, y: 14, w: 8, d: 8, colors: ["#88a862", "#90af6a"] },
      { x: 17, y: 12, w: 2, d: 12, colors: ["#e3d09e", "#e3d09e"] },
      { x: 12, y: 17, w: 12, d: 2, colors: ["#e3d09e", "#e3d09e"] },
    ],
    places: [
      {
        id: "cafe",
        name: "Café Teranga",
        seller: "Awa",
        role: "Café Touba, fataya et bonnes nouvelles",
        x: 13,
        y: 5,
        w: 5,
        d: 4,
        color: "#dc906e",
        kind: "food",
        offer: "☕ Café Touba & fataya",
      },
      {
        id: "wave",
        name: "Point Wave",
        seller: "Aïda",
        role: "Transferts, recharges et nouvelles du quartier",
        x: 24,
        y: 5,
        w: 5,
        d: 4,
        color: "#4fa9d8",
        kind: "landmark",
      },
      {
        id: "salon",
        name: "Salon Marième",
        seller: "Marième",
        role: "Coiffure, barbe et détails qui changent tout",
        x: 25,
        y: 26,
        w: 5,
        d: 4,
        color: "#a76755",
        kind: "fashion",
      },
      {
        id: "park-dama",
        name: "Table de Dama",
        seller: "",
        role: "Une partie rapide à deux, sous les arbres du parc",
        x: 12,
        y: 20,
        w: 2,
        d: 2,
        h: 24,
        color: "#b86a3c",
        kind: "activity",
      },
      {
        id: "park-ludo",
        name: "Table de Ludo",
        seller: "",
        role: "Deux ou quatre joueurs, des dés et beaucoup de revanche",
        x: 22,
        y: 20,
        w: 2,
        d: 2,
        h: 24,
        color: "#d09a2d",
        kind: "activity",
      },
    ],
    home: { x: 5, y: 5, w: 5, d: 5 },
    props: [
      { kind: "renaissance", x: 16, y: 13, w: 4, d: 5, h: 128, color: "#9a6535" },
      { kind: "bench", x: 13, y: 14, w: 1, d: 2 },
      { kind: "bench", x: 22, y: 14, w: 1, d: 2 },
      { kind: "bench", x: 15, y: 22, w: 2, d: 1 },
      { kind: "bench", x: 19, y: 22, w: 2, d: 1 },
      { kind: "stall", x: 12, y: 25, w: 1, d: 1, color: "#d85d43" },
      { kind: "stall", x: 23, y: 25, w: 1, d: 1, color: "#e3ad37" },
      { kind: "block", x: 4, y: 26, w: 5, d: 4, h: 62, color: "#d8a36f" },
      { kind: "block", x: 19, y: 4, w: 4, d: 4, h: 84, color: "#dec193" },
      { kind: "block", x: 25, y: 14, w: 5, d: 5, h: 82, color: "#d68b6d" },
      { kind: "block", x: 4, y: 31, w: 6, d: 4, h: 54, color: "#d0a06f" },
      { kind: "block", x: 14, y: 26, w: 7, d: 5, h: 68, color: "#c98564" },
      { kind: "block", x: 29, y: 31, w: 4, d: 4, h: 48, color: "#e0b47c" },
      { kind: "parasol", x: 30, y: 20, w: 1, d: 1, color: "#c96e4d" },
      { kind: "kiosk", x: 7, y: 15, w: 1, d: 1, color: "#3f8469", label: "MANGO" },
      { kind: "lamp", x: 10, y: 10, w: 1, d: 1 },
      { kind: "lamp", x: 24, y: 22, w: 1, d: 1 },
    ],
    trees: [
      [14, 14, true],
      [20, 14, true],
      [14, 20, true],
      [20, 20, true],
      [3, 12, false],
      [3, 20, false],
      [32, 8, true],
      [32, 22, true],
      [10, 32, true],
      [22, 32, true],
      [25, 10, false],
    ],
    labels: [["PLACE DE LA RENAISSANCE", 18, 12]],
    spawn: { x: 12, y: 17 },
  },
  {
    id: "sandaga",
    name: "Sandaga",
    tagline: "Commerce, foule et bonnes affaires",
    color: "#e8b52d",
    ground: ["#e3c48f", "#dab983"],
    road: "#9b7c62",
    roads: [
      { axis: "x", at: 11 },
      { axis: "y", at: 11 },
      { axis: "y", at: 23 },
    ],
    zones: [
      { x: 13, y: 13, w: 10, d: 9, colors: ["#d8b98a", "#cfae7e"] },
      { x: 12, y: 24, w: 12, d: 9, colors: ["#cba779", "#cba779"] },
      { x: 3, y: 14, w: 7, d: 9, colors: ["#e6c591", "#dfbd88"] },
    ],
    places: [
      {
        id: "sandaga-market",
        name: "Marché Sandaga",
        seller: "Fatou",
        role: "Le grand marché de Dakar, ses tissus et ses épices",
        x: 14,
        y: 14,
        w: 8,
        d: 6,
        h: 96,
        color: "#c9643e",
        kind: "landmark",
      },
      {
        id: "fashion",
        name: "Atelier Ndeye",
        seller: "Ndeye",
        role: "Des couleurs qui te ressemblent",
        x: 4,
        y: 4,
        w: 5,
        d: 4,
        color: "#80a99e",
        kind: "fashion",
      },
    ],
    home: { x: 25, y: 4, w: 5, d: 5 },
    props: [
      ...[14, 16, 18, 20].flatMap((x, i) => [
        stall(x, 26, i),
        stall(x, 29, i + 1),
      ]),
      ...[15, 17, 19].map((y, i) => stall(4, y, i + 2)),
      ...[26, 28, 30].map((x, i) => stall(x, 15, i + 3)),
      ...[7, 9].flatMap((x, i) => [stall(x, 16, i + 1), stall(x, 19, i + 3)]),
      { kind: "billboard", x: 7, y: 24, w: 2, d: 1, color: "#e2a62f", label: "MANGO 4G" },
      { kind: "block", x: 25, y: 25, w: 5, d: 5, h: 70, color: "#d7925f" },
      { kind: "block", x: 31, y: 3, w: 4, d: 4, h: 68, color: "#ba7654" },
      { kind: "block", x: 4, y: 26, w: 5, d: 4, h: 48, color: "#e1bd84" },
      { kind: "block", x: 14, y: 4, w: 7, d: 5, h: 62, color: "#d98458" },
      { kind: "block", x: 14, y: 32, w: 7, d: 3, h: 52, color: "#ba704f" },
      { kind: "block", x: 26, y: 31, w: 6, d: 4, h: 66, color: "#cf8c5d" },
      { kind: "vendor", x: 14, y: 25, w: 1, d: 1, color: "#d14e3b", label: "TISSUS" },
      { kind: "vendor", x: 18, y: 25, w: 1, d: 1, color: "#2d8a6e", label: "FRUITS" },
      { kind: "vendor", x: 21, y: 25, w: 1, d: 1, color: "#e8a72f", label: "ÉPICES" },
      { kind: "vendor", x: 8, y: 25, w: 1, d: 1, color: "#e8a72f", label: "MANGUES" },
      { kind: "kiosk", x: 27, y: 20, w: 1, d: 1, color: "#2d8a6e", label: "MANGO" },
    ],
    trees: [
      [3, 12, true],
      [32, 8, true],
      [9, 32, false],
      [32, 31, true],
    ],
    labels: [["SANDAGA", 18, 12]],
    spawn: { x: 12, y: 17 },
  },
  {
    id: "plateau",
    name: "Plateau",
    tagline: "Bureaux, banques et grandes ambitions",
    color: "#d9783e",
    ground: ["#d3cec3", "#c8c3b8"],
    road: "#5f6566",
    roads: [
      { axis: "x", at: 11 },
      { axis: "x", at: 22 },
      { axis: "y", at: 11 },
      { axis: "y", at: 22 },
    ],
    zones: [
      { x: 13, y: 13, w: 9, d: 9, colors: ["#e5ddcc", "#ddd3c0"] },
      { x: 23, y: 13, w: 10, d: 10, colors: ["#d6cebc", "#d6cebc"] },
      { x: 3, y: 13, w: 7, d: 10, colors: ["#bbbcb5", "#c4c5bd"] },
    ],
    places: [
      {
        id: "tour-diallo",
        name: "Tour Diallo",
        seller: "M. Diallo",
        role: "Bureaux, banques et grandes ambitions",
        x: 4,
        y: 4,
        w: 5,
        d: 5,
        h: 150,
        color: "#5d7a99",
        kind: "landmark",
      },
      {
        id: "car",
        name: "Garage Mamadou",
        seller: "Mamadou",
        role: "Ta première voiture commence ici",
        x: 24,
        y: 25,
        w: 6,
        d: 4,
        color: "#869da7",
        kind: "car",
      },
      {
        id: "palais-presidentiel",
        name: "Palais de la République",
        seller: "Garde républicaine",
        role: "Résidence et bureau du président élu de DakarLife",
        x: 24,
        y: 14,
        w: 7,
        d: 6,
        h: 86,
        color: "#e2d4b5",
        kind: "landmark",
      },
    ],
    home: { x: 4, y: 25, w: 5, d: 5 },
    props: [
      { kind: "tower", x: 14, y: 4, w: 5, d: 5, h: 130, color: "#7b8ea3" },
      { kind: "block", x: 20, y: 3, w: 4, d: 4, h: 118, color: "#d0c9b5" },
      { kind: "tower", x: 25, y: 4, w: 5, d: 5, h: 110, color: "#9aa7a0" },
      { kind: "tower", x: 14, y: 25, w: 5, d: 5, h: 90, color: "#a58f78" },
      { kind: "tower", x: 19, y: 25, w: 3, d: 5, h: 72, color: "#b59a7e" },
      { kind: "billboard", x: 14, y: 14, w: 2, d: 1, color: "#2f7257", label: "DAKAR VOTE" },
      { kind: "statue", x: 17, y: 17, w: 2, d: 2, h: 60 },
      { kind: "block", x: 4, y: 14, w: 5, d: 5, h: 104, color: "#b7aa96" },
      { kind: "block", x: 25, y: 32, w: 5, d: 3, h: 58, color: "#8d9da6" },
      { kind: "tower", x: 25, y: 10, w: 6, d: 1, h: 72, color: "#899aa1" },
      { kind: "block", x: 14, y: 31, w: 7, d: 4, h: 78, color: "#a99884" },
      { kind: "kiosk", x: 20, y: 14, w: 1, d: 1, color: "#d1a847", label: "PRESSE" },
      { kind: "lamp", x: 13, y: 20, w: 1, d: 1 },
    ],
    trees: [
      [3, 12, false],
      [3, 20, false],
      [32, 8, false],
      [32, 20, false],
      [13, 13, false],
      [21, 13, false],
      [13, 21, false],
      [21, 21, false],
    ],
    labels: [["PLACE DE L'INDÉPENDANCE", 17, 13]],
    spawn: { x: 12, y: 17 },
  },
  {
    id: "almadies",
    name: "Almadies",
    tagline: "Océan, restaurants et nuits animées",
    color: "#c9573f",
    ground: ["#ecdcb4", "#e6d4a8"],
    road: "#7a7f7a",
    roads: [
      { axis: "y", at: 18 },
      { axis: "x", at: 14 },
    ],
    zones: [
      { x: 4, y: 6, w: 27, d: 5, colors: ["#f2e5c4", "#eadbb7"] },
      { x: 5, y: 21, w: 6, d: 11, colors: ["#b6bd92", "#c0c79a"] },
      { x: 22, y: 21, w: 11, d: 10, colors: ["#dec8a2", "#e6d4ae"] },
    ],
    places: [
      {
        id: "la-pointe",
        name: "Restaurant La Pointe",
        seller: "Khady",
        role: "Poisson frais face à l'océan",
        x: 22,
        y: 11,
        w: 6,
        d: 4,
        color: "#e07a5f",
        kind: "food",
        offer: "🦞 Fruits de mer & bissap",
      },
      {
        id: "furniture",
        name: "Maison & Teranga",
        seller: "Moussa",
        role: "Un petit changement, une nouvelle maison",
        x: 5,
        y: 24,
        w: 5,
        d: 5,
        color: "#d7ae6f",
        kind: "furniture",
      },
    ],
    home: { x: 24, y: 24, w: 5, d: 5 },
    props: [
      { kind: "parasol", x: 6, y: 5, w: 1, d: 1, color: "#e8a72f" },
      { kind: "parasol", x: 11, y: 5, w: 1, d: 1, color: "#d14e3b" },
      { kind: "parasol", x: 20, y: 5, w: 1, d: 1, color: "#2d8a6e" },
      { kind: "parasol", x: 28, y: 5, w: 1, d: 1, color: "#3b6fb0" },
      { kind: "block", x: 16, y: 24, w: 5, d: 5, h: 54, color: "#f0c48c" },
      { kind: "block", x: 15, y: 4, w: 4, d: 4, h: 75, color: "#eed9ba" },
      { kind: "block", x: 26, y: 16, w: 5, d: 4, h: 64, color: "#e79b7d" },
      { kind: "block", x: 24, y: 5, w: 7, d: 5, h: 88, color: "#e7b584" },
      { kind: "vendor", x: 13, y: 6, w: 1, d: 1, color: "#df6750", label: "COCO" },
      { kind: "lamp", x: 17, y: 13, w: 1, d: 1 },
    ],
    trees: [
      [3, 7, true],
      [9, 7, true],
      [17, 7, true],
      [31, 7, true],
      [3, 22, true],
      [32, 22, true],
      [10, 32, true],
      [22, 32, true],
    ],
    labels: [["PLAGE DES ALMADIES", 20, 6]],
    spawn: { x: 15, y: 19 },
  },
  {
    id: "yoff",
    name: "Yoff",
    tagline: "Plage, pêche et traditions léboues",
    color: "#3e9dad",
    ground: ["#e5d2af", "#dcc8a3"],
    road: "#857e74",
    roads: [
      { axis: "x", at: 12 },
      { axis: "y", at: 15 },
    ],
    zones: [
      { x: 18, y: 4, w: 13, d: 8, colors: ["#e6d3ac", "#ead9b7"] },
      { x: 15, y: 17, w: 15, d: 13, colors: ["#c9b28d", "#d3bd99"] },
      { x: 3, y: 21, w: 10, d: 11, colors: ["#dbc89f", "#e1cfa8"] },
    ],
    places: [
      {
        id: "fish-market",
        name: "Marché aux poissons",
        seller: "Mbaye",
        role: "La pêche du jour, tout droit des pirogues",
        x: 16,
        y: 5,
        w: 6,
        d: 4,
        color: "#5b9bb0",
        kind: "food",
        offer: "🐟 Thiof grillé & attiéké",
      },
      {
        id: "arene-yoff",
        name: "Arène de Yoff",
        seller: "Pape",
        role: "Lutte, sabar et entraînement",
        x: 4,
        y: 22,
        w: 7,
        d: 6,
        h: 40,
        color: "#c98a4b",
        kind: "landmark",
      },
    ],
    home: { x: 4, y: 5, w: 5, d: 5 },
    props: [
      // Pirogues moored just offshore so they ride the swell.
      { kind: "boat", x: 33, y: 9, w: 1, d: 3, color: "#2f6a8f" },
      { kind: "boat", x: 32, y: 14, w: 1, d: 3, color: "#d14e3b" },
      { kind: "boat", x: 33, y: 20, w: 1, d: 3, color: "#e8a72f" },
      { kind: "boat", x: 32, y: 27, w: 1, d: 3, color: "#3e9d6e" },
      { kind: "block", x: 4, y: 17, w: 6, d: 4, h: 42, color: "#d7b17d" },
      { kind: "block", x: 10, y: 4, w: 4, d: 4, h: 55, color: "#d6bc95" },
      { kind: "block", x: 21, y: 23, w: 6, d: 5, h: 48, color: "#c98563" },
      { kind: "block", x: 21, y: 17, w: 7, d: 4, h: 54, color: "#d79c71" },
      { kind: "block", x: 24, y: 5, w: 5, d: 5, h: 46, color: "#e0b581" },
      { kind: "block", x: 4, y: 30, w: 6, d: 5, h: 44, color: "#c97d5f" },
      { kind: "vendor", x: 18, y: 17, w: 1, d: 1, color: "#4f93a1", label: "GLACE" },
      { kind: "vendor", x: 23, y: 7, w: 1, d: 1, color: "#5b9bb0", label: "POISSON" },
      { kind: "kiosk", x: 11, y: 17, w: 1, d: 1, color: "#2d8a6e", label: "MANGO" },
    ],
    trees: [
      [22, 5, true],
      [22, 20, true],
      [10, 32, true],
      [2, 16, true],
      [20, 32, true],
    ],
    labels: [["PLAGE DE YOFF", 29, 17]],
    spawn: { x: 13, y: 16 },
  },
  {
    id: "grand-theatre",
    name: "Grand Théâtre",
    tagline: "Lumières, scène et soirées animées",
    color: "#b96291",
    ground: ["#e2d6c2", "#d9ccb6"],
    road: "#6f6a72",
    roads: [
      { axis: "y", at: 21 },
      { axis: "x", at: 28 },
    ],
    zones: [
      { x: 10, y: 13, w: 16, d: 7, colors: ["#efe6d6", "#e6dccb"] },
      { x: 10, y: 12, w: 16, d: 2, colors: ["#c9ae9e", "#c9ae9e"] },
      { x: 16, y: 20, w: 4, d: 10, colors: ["#d9c3b7", "#d9c3b7"] },
      { x: 3, y: 23, w: 12, d: 10, colors: ["#d4c7ab", "#d9ccb3"] },
    ],
    places: [
      {
        id: "grand-theatre",
        name: "Grand Théâtre",
        seller: "Coumba",
        role: "Concerts, théâtre et soirées mbalax",
        x: 12,
        y: 4,
        w: 12,
        d: 7,
        h: 110,
        color: "#9a86b8",
        kind: "landmark",
      },
      {
        id: "dibiterie",
        name: "Dibiterie Chez Tapha",
        seller: "Tapha",
        role: "La meilleure dibi du quartier",
        x: 4,
        y: 24,
        w: 5,
        d: 4,
        color: "#b5653f",
        kind: "food",
        offer: "🍖 Dibi & oignons",
      },
    ],
    home: { x: 23, y: 24, w: 5, d: 5 },
    props: [
      { kind: "fountain", x: 16, y: 15, w: 4, d: 4 },
      { kind: "block", x: 4, y: 4, w: 5, d: 5, h: 58, color: "#c98672" },
      { kind: "block", x: 24, y: 8, w: 4, d: 5, h: 74, color: "#8f86a2" },
      { kind: "block", x: 4, y: 12, w: 6, d: 6, h: 66, color: "#b97168" },
      { kind: "block", x: 25, y: 3, w: 4, d: 4, h: 94, color: "#c69b87" },
      { kind: "block", x: 23, y: 16, w: 4, d: 6, h: 82, color: "#85799a" },
      { kind: "block", x: 15, y: 23, w: 4, d: 4, h: 58, color: "#c88969" },
      { kind: "kiosk", x: 30, y: 24, w: 1, d: 1, color: "#a55f7e", label: "SNACK" },
      { kind: "kiosk", x: 10, y: 22, w: 1, d: 1, color: "#b96291", label: "BILLETS" },
      { kind: "vendor", x: 13, y: 23, w: 1, d: 1, color: "#b5653f", label: "DIBI" },
      { kind: "lamp", x: 25, y: 14, w: 1, d: 1 },
    ],
    trees: [
      [8, 14, false],
      [27, 14, false],
      [8, 19, false],
      [27, 19, false],
      [3, 3, true],
      [26, 2, true],
      [3, 33, true],
      [27, 33, true],
    ],
    labels: [["PLACE DU GRAND THÉÂTRE", 18, 13]],
    spawn: { x: 18, y: 21 },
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
  { x: DISTRICT_SIZE - 1, y: 0, w: 4, d: CITY_H },
  { x: DISTRICT_SIZE * 2 - 1, y: 0, w: 4, d: CITY_H },
  { x: 0, y: DISTRICT_SIZE - 1, w: CITY_W, d: 4 },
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
  y: p.y + p.d + 1,
});
const within = (r: Footprint, x: number, y: number) =>
  x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.d;
// One continuous coastline for the whole city: the Atlantic runs along the
// north and east edges and rounds the north-east corner in a smooth curve.
export const COAST_NORTH = 4;
export const COAST_EAST = CITY_W - 4;
const COAST_CORNER = 7;
export function isWater(x: number, y: number) {
  if (y < COAST_NORTH || x >= COAST_EAST) return true;
  const cx = COAST_EAST - COAST_CORNER,
    cy = COAST_NORTH + COAST_CORNER;
  return x >= cx && y < cy && Math.hypot(x + 0.5 - cx, y + 0.5 - cy) > COAST_CORNER;
}
/** Sand along the shore: land within two steps of the sea. */
export function isBeach(x: number, y: number) {
  if (isWater(x, y)) return false;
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
  return { homeHood, solid, road };
}
export const walkable = (m: CityMap, x: number, y: number) =>
  x >= 0 && y >= 0 && x < CITY_W && y < CITY_H && !m.solid[at(x, y)];
export const isRoad = (m: CityMap, x: number, y: number) =>
  walkable(m, x, y) && !!m.road[at(x, y)];
/** Walkable curb tile bordering a road, shared by rendering and walking. */
export const isSidewalk = (m: CityMap, x: number, y: number) =>
  walkable(m, x, y) && !m.road[at(x, y)] &&
  ([[1,0],[-1,0],[0,1],[0,-1]] as const).some(([dx,dy]) => {
    const nx=x+dx,ny=y+dy;
    return nx>=0&&ny>=0&&nx<CITY_W&&ny<CITY_H&&!!m.road[at(nx,ny)];
  });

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
  // Prefer the paved, walkable land beside streets. A road crossing is still
  // possible when a destination or the connected city requires one.
  const sx = Math.round(from.x), sy = Math.round(from.y);
  if (!walkable(m,sx,sy)) return [];
  const start=at(sx,sy), goal=at(tx,ty);
  if(start===goal) return [];
  const cost=new Float64Array(CITY_W*CITY_H).fill(Infinity);
  const prev=new Int32Array(CITY_W*CITY_H).fill(-1);
  const heap: [number,number][]=[];
  const push=(item:[number,number])=>{let i=heap.length;heap.push(item);while(i>0){const p=(i-1)>>1;if(heap[p][0]<=item[0])break;heap[i]=heap[p];i=p;}heap[i]=item;};
  const pop=()=>{const first=heap[0],last=heap.pop()!;if(heap.length){let i=0;while(i*2+1<heap.length){let child=i*2+1;if(child+1<heap.length&&heap[child+1][0]<heap[child][0])child++;if(heap[child][0]>=last[0])break;heap[i]=heap[child];i=child;}heap[i]=last;}return first;};
  cost[start]=0;push([0,start]);
  while(heap.length){
    const [distance,cell]=pop();if(distance!==cost[cell])continue;
    if(cell===goal)break;
    const x=cell%CITY_W,y=(cell-x)/CITY_W;
    for(const [dx,dy] of [[1,0],[-1,0],[0,1],[0,-1]]){
      const nx=x+dx,ny=y+dy;if(!walkable(m,nx,ny))continue;
      const next=at(nx,ny),road=!!m.road[next];
      const nextCost=distance+(road?12:isSidewalk(m,nx,ny)?1:2);
      if(nextCost>=cost[next])continue;
      cost[next]=nextCost;prev[next]=cell;push([nextCost,next]);
    }
  }
  if(prev[goal]<0)return [];
  const route:Point[]=[];
  for(let cell=goal;cell!==start;cell=prev[cell])route.push({x:cell%CITY_W,y:Math.floor(cell/CITY_W)});
  return route.reverse();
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
  const path = search(from, (x, y) => isRoad(m, x, y), (x, y) => walkable(m, x, y));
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
      .map((p) => ({ p, walk: search(from, (x, y) => x === p.x && y === p.y, (x, y) => walkable(m, x, y)) }))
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
