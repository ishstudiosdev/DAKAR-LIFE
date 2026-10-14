import type { Footprint, Point } from "./isometric-world";
export type TheatreStationId="sound"|"lights"|"stage"|"entrance";
export const THEATRE_SPAWN:Point={x:5,y:8.7},THEATRE_EXIT:Point={x:5,y:9};
export const THEATRE_FIXTURES:Array<Footprint&{id:string}>=[
 {id:"manager",x:6.7,y:.35,w:2.65,d:1.35},{id:"sound",x:.55,y:.65,w:2.65,d:1.55},
 {id:"lights",x:.55,y:4.15,w:2.45,d:1.65},{id:"stage",x:3.9,y:2.9,w:2.6,d:2.8},
 {id:"entrance",x:7,y:4.15,w:2.35,d:1.65},
];
export const THEATRE_OBSTACLES:Footprint[]=[...THEATRE_FIXTURES,{x:0,y:0,w:10,d:.2}];
export const THEATRE_STOPS:Record<string,Point>={coumba:{x:8,y:7.2},sound:{x:3,y:6},lights:{x:3.75,y:6.75},stage:{x:5.2,y:6.2},entrance:{x:6.45,y:6.45},exit:THEATRE_EXIT};
export const THEATRE_SHIFT_ROUTE:readonly TheatreStationId[]=["sound","lights","stage","entrance"];
export const theatreNextStation=(step:number):TheatreStationId|null=>THEATRE_SHIFT_ROUTE[step]??null;
