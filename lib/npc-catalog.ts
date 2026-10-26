import { DISTRICTS } from './isometric-world';
import { RESIDENT_NAMES } from './residents';
import type { World3DAppearance } from './world-3d-avatar';
import type { FacialFeatures } from './facial-features';

export type NpcWardrobe = 'salon' | 'market' | 'service' | 'tailor' | 'office' | 'garden' | 'sport' | 'arts' | 'workshop';
export type NpcProfile = {
  id: string; name: string; placeId: string | null; place: string; role: string;
  gender: 'female' | 'male'; kind: 'host' | 'resident' | 'planned-guide';
  wardrobe: NpcWardrobe; hair: 'cornrows' | 'bun' | 'puffs' | 'wrap';
  colors: { cloth: string; trousers: string; trim: string };
  appearance: World3DAppearance;
  assetStatus: 'approved' | 'prototype' | 'male-integration-pending';
  design: string;
};

// Explicit fictional casting decisions, not gender inference in the renderer.
const FEMALE_HOSTS = new Set(['cafe','wave','salon','garden-club','book-cafe','sandaga-market','fashion','street-kitchen','rooftop-radio','juice-bar','tech-campus','design-studio','city-hall','la-pointe','beach-club','coast-fitness','grand-theatre','dance-school','beach-sport','art-gallery']);
const FEMALE_RESIDENTS = new Set(['Aminata','Mariama','Bineta','Astou','Rokhaya','Sokhna','Yacine','Adja','Dieynaba','Khadija','Nogaye','Penda','Seynabou','Marème','Fanta','Ramatoulaye','Anta','Maïmouna','Ndella','Arame']);
const WARDROBES: Record<string, NpcWardrobe> = {
  cafe:'service', wave:'office', salon:'salon', arcade:'sport', 'skate-park':'sport',
  'garden-club':'garden', 'book-cafe':'office', 'sandaga-market':'market', fashion:'tailor',
  'record-shop':'arts', 'street-kitchen':'service', 'delivery-hub':'workshop', 'craft-house':'workshop',
  'rooftop-radio':'arts','juice-bar':'service','tour-diallo':'office',car:'workshop',
  'tech-campus':'office','design-studio':'tailor','business-cafe':'service','city-hall':'office',
  'la-pointe':'service',furniture:'workshop','beach-ngor':'sport','surf-club':'sport',
  'beach-club':'arts','ocean-photo':'arts','fish-market':'market','beach-yoff':'market',
  'arene-yoff':'sport','boat-workshop':'workshop','coast-fitness':'sport','fishing-coop':'market',
  'grand-theatre':'arts',dibiterie:'service','recording-studio':'arts','dance-school':'sport',
  cinema:'office','beach-sport':'sport','art-gallery':'tailor',
};
export const WARDROBE_BRIEFS: Record<NpcWardrobe,string> = {
  salon:'Haut prune, pantalon anthracite et chignon tressé signature.',
  market:'Robe longue évasée à motifs, ceinture et foulard assorti.',
  service:'Blouse à manches, tablier de service ajusté et pantalon pratique.',
  tailor:'Veste d’atelier ouverte, détails de couture et pantalon contrasté.',
  office:'Tenue structurée et sobre, chaussures pratiques et finitions discrètes.',
  garden:'Tenue de jardinage, tablier à poches et couleurs naturelles.',
  sport:'Tenue de coaching sportive, coiffure dégagée et baskets.',
  arts:'Tunique de scène ou tenue créative, silhouette et couleurs expressives.',
  workshop:'Veste de travail, tablier robuste et poches utilitaires.',
};
// Design briefs only: these never imply a male mesh has been supplied.
const MALE_WARDROBE_BRIEFS: Record<NpcWardrobe,string> = {
  salon:'Tunique de salon et pantalon droit, coiffure personnelle à définir.',
  market:'Boubou ou tunique ample, pantalon et sandales adaptés au marché.',
  service:'Chemise de service, tablier ajusté et pantalon pratique.',
  tailor:'Veste d’atelier ouverte et pantalon contrasté.',
  office:'Chemise structurée, pantalon droit et chaussures sobres.',
  garden:'Chemise de travail, tablier à poches et pantalon robuste.',
  sport:'Tenue de coaching, pantalon sportif et baskets.',
  arts:'Chemise ou tunique créative, coupe et couleurs expressives.',
  workshop:'Veste de travail, pantalon renforcé et poches utilitaires.',
};
const PALETTES = [
  ['#a74d31','#28323b','#edca86'],['#254869','#c6b99b','#d2a653'],
  ['#62703e','#343b2d','#d6bd88'],['#8a3859','#303448','#e5bc78'],
  ['#e3d9bd','#263d43','#9d5837'],['#334a72','#34313e','#b3c4c7'],
  ['#327f73','#302f29','#e6ba53'],['#c8943f','#243a4b','#ece0be'],
];
function hash(value:string) { let h=2166136261;for(const c of value)h=Math.imul(h^c.charCodeAt(0),16777619);return h>>>0; }
function features(seed:number):FacialFeatures {
  return { face:(['round','oval','square','heart','long'] as const)[seed%5],
    nose:(['original','narrow','wide','rounded','defined'] as const)[Math.floor(seed/5)%5],
    mouth:(['original','thin','full','wide','narrow'] as const)[Math.floor(seed/25)%5],
    eyes:(['original','small','large','almond','round'] as const)[Math.floor(seed/125)%5] };
}
function make(id:string,name:string,placeId:string|null,place:string,role:string,gender:NpcProfile['gender'],kind:NpcProfile['kind'],wardrobe:NpcWardrobe):NpcProfile {
  const seed=hash(id),palette=PALETTES[seed%PALETTES.length];
  const hair:NpcProfile['hair']=wardrobe==='market' || (wardrobe==='service' && seed%2===0) ? 'wrap' : (['cornrows','bun','puffs'] as const)[seed%3];
  const skin=['#49271a','#70402b','#9b5e3c','#b97952','#ce946b'][Math.floor(seed/7)%5];
  return {id,name,placeId,place,role,gender,kind,wardrobe,hair,
    colors:{cloth:palette[0],trousers:palette[1],trim:palette[2]},
    appearance:{gender:gender==='female'?'Femme':'Homme',skinTone:skin,outfitColor:palette[0],
      outfit:`indigo-tank|dakar-print|${wardrobe==='sport'?'everyday-sneakers':'leather-sandals'}`,
      hairStyle:hair==='puffs'?'short':hair==='wrap'?'bald':'braids',accessory:'none',facialFeatures:features(seed)},
    assetStatus:gender==='male'?'male-integration-pending':id==='marieme'?'approved':'prototype',
    design:(gender==='male'?MALE_WARDROBE_BRIEFS:WARDROBE_BRIEFS)[wardrobe]};
}

export const NPC_HOSTS: NpcProfile[] = DISTRICTS.flatMap(d=>d.places.map(p=>make(
  p.id==='salon'?'marieme':p.id==='sandaga-market'?'fatou':p.id,
  p.seller,p.id,p.name,p.role,FEMALE_HOSTS.has(p.id)?'female':'male','host',WARDROBES[p.id]??'workshop',
)));
export const NPC_RESIDENTS: NpcProfile[] = RESIDENT_NAMES.map((name,i)=>make(
  `resident-${i}`,name,null,'Habitant de Dakar','Rencontre dans le quartier',FEMALE_RESIDENTS.has(name)?'female':'male','resident',
  (['tailor','sport','office','arts','garden'] as const)[i%5],
));
// A design entry only. The introduction/quest route is deliberately not added
// while the partner is building the world and gameplay is out of this pass.
export const GRAN_BADU = make('gran-badu','Gran Badu',null,'Accueil de Dakar · à placer','Guide d’accueil prévu', 'male','planned-guide','market');
export const NPC_CAST: NpcProfile[]=[...NPC_HOSTS,...NPC_RESIDENTS,GRAN_BADU];
const byId=new Map(NPC_CAST.map(p=>[p.id,p]));
const byPlace=new Map(NPC_HOSTS.map(p=>[p.placeId,p]));
const byResident=new Map(NPC_RESIDENTS.map(p=>[p.name,p]));
export const npcById=(id:string)=>byId.get(id);
export const npcForPlace=(id:string)=>byPlace.get(id);
export const npcForResident=(name:string)=>byResident.get(name);
