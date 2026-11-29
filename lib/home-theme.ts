// How the home interior looks for each rental in lib/data.ts `homes`.
export type FloorKind = "cement" | "tiles" | "planks" | "marble";
export type HomeTheme = {
  /** Wall box colours: top, lit side, shaded side. */
  wall: [string, string, string];
  skirting: string;
  /** Lower wall panel colour (wainscoting), when the home has one. */
  wainscot?: string;
  floor: FloorKind;
  /** Alternating floor colours (tiles, planks or slabs). */
  floorColors: string[];
  grout: string;
  /** A woven straw mat in modest rooms, a patterned rug elsewhere. */
  mat: "natte" | "rug";
  door: string;
  tv: boolean;
};

export const HOME_THEMES: Record<string, HomeTheme> = {
  "Chambre de bonne": {
    wall: ["#f1d4ac", "#e5ba88", "#bb8761"],
    skirting: "#9a958a",
    floor: "cement",
    floorColors: ["#b9b4aa", "#b3aea4", "#bebab0", "#aea99f"],
    grout: "#c9c4ba",
    mat: "natte",
    door: "#7f8b8f",
    tv: false,
  },
  "Chambre en colocation": {
    wall: ["#e6eff1", "#d6e3e6", "#bccfd3"],
    skirting: "#7d9499",
    floor: "tiles",
    floorColors: ["#dcd9d2", "#cfccc4"],
    grout: "#f3f0ea",
    mat: "natte",
    door: "#5f7f86",
    tv: false,
  },
  Studio: {
    wall: ["#f2e4ca", "#e8d5b4", "#cfba95"],
    skirting: "#a7865f",
    floor: "tiles",
    floorColors: ["#d8a479", "#cc976c"],
    grout: "#f2dcc0",
    mat: "rug",
    door: "#8a5a36",
    tv: false,
  },
  Appartement: {
    wall: ["#f2d6ad", "#ddb789", "#b98a65"],
    skirting: "#6f5640",
    floor: "planks",
    floorColors: ["#b98352", "#ad774a", "#c28c5a", "#a87146"],
    grout: "#7a5233",
    mat: "rug",
    door: "#6f4a2e",
    tv: true,
  },
  Villa: {
    wall: ["#f5ddbd", "#e6bf8d", "#c18c60"],
    skirting: "#c9a24e",
    wainscot: "#d8c39a",
    floor: "marble",
    floorColors: ["#f1eee8", "#e5e1d9"],
    grout: "#cdc6b8",
    mat: "rug",
    door: "#4e3424",
    tv: true,
  },
};

export const homeTheme = (home: string): HomeTheme =>
  HOME_THEMES[home] ?? HOME_THEMES["Chambre de bonne"];

export function mansionTheme(floor:number):HomeTheme{
  return {...HOME_THEMES.Villa,wall:floor===0?['#f7f1df','#e7e8d6','#bfd2c8']:floor===1?['#ece3f4','#d7c5e3','#b4a1c4']:['#ccebe8','#a5d5cf','#7eb9b4'],floor:floor===2?'planks':'marble',floorColors:floor===0?['#f3e9d6','#ded9cc']:floor===1?['#e6e1ed','#d6ccd9']:['#bb9f75','#c6ad83'],skirting:'#cfb25e',door:'#417b77'};
}

/** What the window looks out on: the player's own district. */
export type WindowView = {
  sky: [string, string];
  sea: boolean;
  /** Colours of the district's buildings, for the skyline. */
  buildings: string[];
  ground: string;
  palms: boolean;
  /** Night sky with stars. */
  stars?: boolean;
};

/** Moussa's showroom keeps its original warm stone look. */
export const SHOWROOM_THEME: HomeTheme = {
  wall: ["#eee2c5", "#e1d2af", "#c6b696"],
  skirting: "#aa8d69",
  floor: "tiles",
  floorColors: ["#d8bb90", "#dfc49b"],
  grout: "#fff3d5",
  mat: "rug",
  door: "#8a5a36",
  tv: false,
};
