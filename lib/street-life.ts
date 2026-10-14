import type { NeighborhoodId, Place, Point } from "./isometric-world";

export type StreetEventKind = "market-rush" | "fishing-return" | "theatre-crowd" | "park-games" | "cafe-evening" | "office-rush";
export type StreetEvent = {
  id: StreetEventKind;
  district: NeighborhoodId;
  icon: string;
  title: string;
  detail: string;
  crowd: number;
};

const EVENTS: Array<StreetEvent & { from: number; to: number }> = [
  { id:"market-rush",district:"sandaga",icon:"🧺",title:"Rush de Sandaga",detail:"Les étals débordent et les prix se négocient.",crowd:1.35,from:9,to:17 },
  { id:"fishing-return",district:"yoff",icon:"🐟",title:"Retour des pirogues",detail:"La pêche du jour arrive sur la plage.",crowd:1.3,from:6,to:10 },
  { id:"theatre-crowd",district:"grand-theatre",icon:"🎭",title:"Le public arrive",detail:"La place se remplit avant le spectacle.",crowd:1.4,from:18,to:23.5 },
  { id:"park-games",district:"centre-ville",icon:"🎲",title:"Parties au parc",detail:"Ludo et dama attirent les habitués.",crowd:1.25,from:15,to:20 },
  { id:"cafe-evening",district:"almadies",icon:"☕",title:"Soirée aux Almadies",detail:"Les terrasses s’animent face à l’océan.",crowd:1.25,from:17,to:23.5 },
  { id:"office-rush",district:"plateau",icon:"🏢",title:"Sortie des bureaux",detail:"Plateau s’active autour des bureaux.",crowd:1.2,from:7.5,to:9.5 },
];

export function streetEvent(district: NeighborhoodId, hour: number): StreetEvent | null {
  return EVENTS.find((event) => event.district === district && hour >= event.from && hour < event.to) ?? null;
}

export type StreetContext = {
  placeId: string;
  icon: string;
  action: string;
  name: string;
  distance: number;
};

export function contextForPlace(place: Place, player: Point): StreetContext | null {
  const center={x:place.x+place.w/2,y:place.y+place.d/2};
  const distance=Math.hypot(center.x-player.x,center.y-player.y);
  if(distance>7.25)return null;
  const action=place.kind==="food"?"Commander":place.kind==="fashion"?"Regarder les tenues":place.kind==="activity"?"Jouer":place.kind==="home"?"Entrer":place.kind==="landmark"?"Visiter":"Entrer";
  const icon=place.kind==="food"?"🍽️":place.kind==="fashion"?"👗":place.kind==="activity"?"🎲":place.kind==="home"?"🏠":place.kind==="landmark"?"📍":"🚪";
  return {placeId:place.id,icon,action,name:place.name,distance};
}

export function nearestContext(places: Place[], player: Point) {
  return places.map((place)=>contextForPlace(place,player)).filter((value):value is StreetContext=>!!value).sort((a,b)=>a.distance-b.distance)[0]??null;
}
