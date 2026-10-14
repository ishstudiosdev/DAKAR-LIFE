export type CarBody = "sedan" | "hatchback" | "suv" | "coupe" | "pickup" | "roadster";
export const CAR_COLORS = [
  {key:"light-blue",name:"Bleu clair",hex:"#91c9e8",price:1,cap:100,speed:16,fuel:.44,effect:"Sillage azur"},
  {key:"purple",name:"Violet",hex:"#8253aa",price:1.25,cap:75,speed:18,fuel:.38,effect:"Ruban violet"},
  {key:"gold",name:"Or",hex:"#d4a638",price:1.5,cap:50,speed:20,fuel:.32,effect:"Étincelles dorées"},
  {key:"white",name:"Blanc",hex:"#fffaf0",price:1.8,cap:25,speed:22,fuel:.26,effect:"Sillage nacré"},
  {key:"black",name:"Noir",hex:"#20252d",price:2.2,cap:10,speed:24,fuel:.20,effect:"Aurore noire"},
] as const;
export const CAR_DESIGNS = [
  {key:"sunu",name:"Sunu 504",body:"sedan",price:12000,topTier:false,subtitle:"Une première berline accessible pour traverser Dakar."},
  {key:"ndar",name:"Ndar Compact",body:"hatchback",price:18000,topTier:false,subtitle:"Petite citadine abordable, idéale pour les premiers trajets."},
  {key:"medina",name:"Médina City",body:"hatchback",price:24000,topTier:false,subtitle:"Silhouette Golf : hayon court, pare-brise incliné et liseré rouge."},
  {key:"heritage",name:"Dakar Héritage",body:"sedan",price:30000,topTier:false,subtitle:"Silhouette de grande berline Mercedes, pavillon fluide et calandre chromée."},
  {key:"sahel",name:"Sahel X7",body:"suv",price:38000,topTier:false,subtitle:"SUV de départ, pratique pour découvrir tous les quartiers."},
  {key:"casamance",name:"Casamance Pick-up",body:"pickup",price:750000,topTier:true,subtitle:"Double cabine, ailes musclées et benne ouverte. Collection prestige."},
  {key:"expedition",name:"Sahel Expedition",body:"suv",price:950000,topTier:true,subtitle:"Silhouette Classe G, phares ronds et roue de secours. Collection prestige."},
  {key:"corniche",name:"Corniche GT",body:"coupe",price:1200000,topTier:true,subtitle:"Silhouette Lamborghini, nez en flèche et feux en Y. Collection prestige."},
  {key:"almadies",name:"Almadies Roadster",body:"roadster",price:1400000,topTier:true,subtitle:"Silhouette 911, ailes arrondies et habitacle ouvert. Collection prestige."},
] as const;
export const VEHICLE_EDITIONS = CAR_DESIGNS.flatMap(design => CAR_COLORS.map((paint,tier) => ({
  id:`car-edition-${design.key}-${paint.key}`,model:design.key,modelName:design.name,
  name:`${design.name} · ${paint.name}`,body:design.body,subtitle:design.subtitle,
  price:Math.round(design.price*paint.price),speed:design.topTier?paint.speed:10+tier*.5,
  fuelRate:design.topTier?paint.fuel:.55,condition:100,color:paint.hex,colorName:paint.name,
  colorKey:paint.key,tier,topTier:design.topTier,editionSize:design.topTier?paint.cap:undefined,
  upkeep:design.topTier?4500+tier*700:900+tier*150,
  effect:design.topTier?paint.effect:"Aucun effet",effectLevel:design.topTier?tier+1:0,
})));
export const LIMITED_VEHICLES = VEHICLE_EDITIONS.filter(car=>car.topTier);
const aliases:Record<string,string> = {
  "car-504":"car-edition-sunu-light-blue","car-ndar":"car-edition-ndar-light-blue","car-sahel":"car-edition-sahel-light-blue",
};
export function resolveVehicleId(id:string):string {
  return aliases[id] || id.replace(/-signature$/,"-light-blue").replace(/-jewel$/,"-purple");
}
export function legacyVehiclePrice(id:string):number|undefined {
  const base:Record<string,number>={"car-504":350000,"car-ndar":625000,"car-sahel":1150000};
  if(base[id])return base[id];
  const old:Record<string,number>={heritage:450000,medina:650000,expedition:1200000,corniche:1450000,casamance:950000,almadies:1750000};
  const match=/^car-edition-(\w+)-(signature|jewel|white)$/.exec(id);
  return match&&old[match[1]]?Math.round(old[match[1]]*({signature:1,jewel:1.25,white:1.6}[match[2]]??1)):undefined;
}
