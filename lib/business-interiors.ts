import type { Footprint } from './isometric-world';
import type { BUSINESS_IDENTITIES } from './business-identity';

export type BusinessId = keyof typeof BUSINESS_IDENTITIES;
export type Material = 'terrazzo' | 'wood' | 'tile' | 'concrete' | 'carpet' | 'sand' | 'rubber';
export type FixtureKind = 'counter' | 'table' | 'shelf' | 'plant' | 'planter' | 'lamp' | 'sofa' | 'chair' | 'screen' | 'arcade' | 'ramp' | 'bed' | 'rack' | 'car' | 'basin' | 'mirror' | 'grill' | 'pottery' | 'boat' | 'weights' | 'stage' | 'drum' | 'camera' | 'art' | 'speaker' | 'desk' | 'produce' | 'fish' | 'parcel' | 'surf' | 'mic';
export type InteriorFixture = Footprint & { kind: FixtureKind; id?: string; color?: string };
export type BusinessInterior = {
  id: BusinessId; title: string; width: number; depth: number; wall: string;
  floor: string; accent: string; trim: string; material: Material; fixtures: InteriorFixture[];
};
type Brief = [string, string, string, string, string, Material, FixtureKind[]];
// Every palette follows the work done here, rather than the district's exterior color.
const BRIEFS: Record<BusinessId, Brief> = {
  cafe: ['Le comptoir du quartier','#d96d53','#695046','#bd3f3a','#493832','wood',['counter','table','table','shelf','plant']],
  wave: ['Comptoirs & services','#d4f6f4','#8eb7c5','#23bfc9','#243f65','terrazzo',['counter','desk','screen','sofa','plant']],
  salon: ['Miroirs & soins','#ead2df','#c8b6bd','#ae5786','#53364f','tile',['basin','counter','chair','chair','mirror']],
  arcade: ['Le salon des champions','#302e56','#44385f','#54ebc9','#ed5baf','carpet',['arcade','arcade','arcade','screen','sofa']],
  'skate-park': ['La halle des riders','#b7d9ec','#8f9baf','#f2a04c','#294e7c','concrete',['ramp','ramp','rack','sofa','screen']],
  'garden-club': ['La serre des voisins','#cfe8bb','#c7aa80','#4c9560','#b66f46','tile',['planter','planter','planter','shelf','table']],
  'book-cafe': ['Pages & café','#eed8b4','#ac8058','#963e58','#514039','wood',['shelf','shelf','table','sofa','counter']],
  'sandaga-market': ['La halle aux épices','#f1ca8e','#c68c5d','#21a7aa','#934e36','terrazzo',['produce','produce','rack','shelf','counter']],
  fashion: ['L’atelier des couleurs','#c3dbca','#ac7f68','#ee826d','#255b53','wood',['rack','counter','rack','rack','mirror']],
  'record-shop': ['Les bacs à vinyles','#b5d5d0','#847358','#b56a9b','#30454e','wood',['shelf','shelf','desk','speaker','sofa']],
  'street-kitchen': ['La cuisine ouverte','#cce2ce','#c2b094','#e8ac3e','#476a5b','tile',['grill','counter','table','shelf','produce']],
  'delivery-hub': ['Le tri des colis','#d9e4ee','#a3a8b1','#ec9544','#315da1','concrete',['parcel','shelf','parcel','desk','rack']],
  'craft-house': ['La maison des artisans','#e6bf9d','#b9805e','#476cac','#814b3e','terrazzo',['pottery','table','shelf','pottery','rack']],
  'rooftop-radio': ['La régie sur les toits','#b4c8d9','#a38158','#efb952','#354b72','wood',['desk','mic','speaker','screen','sofa']],
  'juice-bar': ['La pause bissap','#f1cad6','#d1a17a','#b74479','#6d9c53','tile',['counter','produce','table','shelf','plant']],
  'tour-diallo': ['Les bureaux du Plateau','#dadbdc','#b2aea2','#d3ae58','#293e5d','terrazzo',['counter','desk','table','sofa','shelf']],
  car: ['Vente & atelier mécanique','#c7cdd0','#8a969c','#eab74d','#344551','concrete',['counter','rack','car','car','car']],
  'tech-campus': ['Le labo des idées','#d4ebeb','#a6c2c4','#5dd8bd','#454d8c','rubber',['desk','desk','screen','table','shelf']],
  'design-studio': ['La fabrique graphique','#e0d6ee','#c9b39b','#f4b74c','#645284','wood',['desk','art','table','rack','shelf']],
  'business-cafe': ['Les rendez-vous du Plateau','#e7decb','#b2a491','#cfad65','#344d62','terrazzo',['counter','table','desk','sofa','shelf']],
  'city-hall': ['La maison des citoyens','#e0e5ce','#c8bea1','#cfaf52','#46735d','terrazzo',['counter','desk','sofa','shelf','plant']],
  'la-pointe': ['La table de la corniche','#c2e8e6','#bfa180','#ed8c78','#376c77','wood',['counter','table','table','fish','plant']],
  furniture: ['Les pièces à vivre','#eee0bd','#bb9266','#d7a749','#655140','wood',['counter','sofa','table','plant','shelf']],
  'surf-club': ['Le hangar des vagues','#b5dfef','#c9b38e','#f28c66','#397795','wood',['surf','surf','table','rack','sofa']],
  'beach-club': ['Le salon des nuits bleues','#474569','#70617f','#e685bf','#49b6c5','wood',['desk','speaker','stage','sofa','counter']],
  'ocean-photo': ['Le studio de la corniche','#c2dae6','#b0b7bc','#e9ca8a','#3a556c','concrete',['camera','art','desk','screen','sofa']],
  'fish-market': ['La criée de Yoff','#d4eeec','#a4c5d1','#43a7bf','#315e87','tile',['fish','fish','counter','shelf','produce']],
  'arene-yoff': ['La salle des lutteurs','#e6c19a','#c4a477','#bf634c','#3d6d9a','sand',['weights','drum','stage','sofa','rack']],
  'boat-workshop': ['L’atelier des pirogues','#e6d7b8','#a09d8e','#d36f52','#3c678c','concrete',['boat','table','rack','shelf','produce']],
  'coast-fitness': ['Le club de la côte','#cddfcf','#7e9596','#81b169','#437393','rubber',['weights','weights','table','rack','sofa']],
  'fishing-coop': ['La maison des pêcheurs','#c2ded8','#b2b4a1','#e5bd54','#4b7e87','concrete',['fish','produce','table','shelf','desk']],
  'grand-theatre': ['La grande scène','#bba6c9','#76596e','#e7be66','#693957','carpet',['stage','chair','chair','drum','sofa']],
  dibiterie: ['Le feu & la braise','#e3c6a7','#aa8e78','#ed8453','#4a4446','tile',['grill','counter','table','shelf','produce']],
  'recording-studio': ['La cabine des voix','#67738b','#6c6379','#df9967','#303c59','carpet',['desk','mic','speaker','screen','drum']],
  'dance-school': ['Le parquet des rythmes','#e6bdb4','#c69b6c','#db8c68','#846047','wood',['mirror','drum','stage','sofa','rack']],
  cinema: ['La salle des premières','#7586aa','#71677d','#e2bb69','#894c61','carpet',['screen','chair','chair','chair','counter']],
  'art-gallery': ['La galerie des couleurs','#eee9da','#bdb9ad','#5e9b87','#d38573','terrazzo',['art','art','pottery','sofa','table']],
};
const f = (kind: FixtureKind, x: number, y: number, w: number, d: number, id?: string): InteriorFixture => ({ kind,x,y,w,d,id });

export function businessInterior(id: BusinessId): BusinessInterior {
  const [title,wall,floor,accent,trim,material,kinds] = BRIEFS[id];
  const large = ['grand-theatre','cinema','boat-workshop','arene-yoff','car'].includes(id);
  const width = large ? 14 : id === 'furniture' ? 12 : ['cafe','fashion','salon'].includes(id) ? 10 : 12;
  const depth = ['grand-theatre','cinema','arene-yoff'].includes(id) ? 14 : 10;
  let fixtures: InteriorFixture[] = [
    f(kinds[0],.7,.8,3,1.7), f(kinds[1],width-3.7,.8,3,1.7),
    f(kinds[2],.8,4.4,2.7,2), f(kinds[3],width-3.5,4.4,2.7,2),
    f(kinds[4],.7,depth-2.4,2.4,1.5), f('plant',width-1.6,depth-1.7,.8,.8),
  ];
  // Existing commerce targets retain their exact coordinates and catalogue ids.
  if(id==='cafe') fixtures=[f('counter',6.2,.7,3.2,1.7),f('table',1.1,4.1,2.2,2.1),f('table',5.6,5,2.2,2.1),f('shelf',.6,.6,3,.8)];
  if(id==='salon') fixtures=[f('basin',.6,.7,2.5,1.8),f('counter',6.4,.7,3,1.7),f('chair',1.2,4,2,2),f('chair',6.4,4,2,2),f('mirror',3.4,.4,2,.25)];
  if(id==='fashion') fixtures=[f('rack',.5,.7,2.4,2.7),f('counter',6.5,.8,2.7,1.6),f('rack',.9,4.8,3,.7),f('rack',6.1,5.4,3,.7)];
  if(id==='furniture') fixtures=[f('counter',3,1,4,2),f('sofa',1,4,2,3,'iso-sofa'),f('table',7,4,2,2,'iso-table'),f('plant',8,7,1,1,'iso-plant'),f('lamp',1,2,1,1,'iso-lamp'),f('bed',9.5,1,1.8,3)];
  if(id==='car') fixtures=[f('counter',6.7,.6,2.7,1.8),f('rack',.5,.6,2.6,2),f('car',.7,4.1,2.3,1.5,'car-504'),f('car',3.85,4.1,2.3,1.5,'car-ndar'),f('car',7,4.1,2.3,1.5,'car-sahel'),f('desk',10.6,1,2.5,2),f('car',10.6,5,2.5,1.7)];
  if(id==='grand-theatre'||id==='cinema') fixtures=[f(id==='cinema'?'screen':'stage',2,1,10,2.3),...Array.from({length:3},(_,row)=>[f('chair',1.5,5+row*2.3,4,1.4),f('chair',8.5,5+row*2.3,4,1.4)]).flat(),f('counter',.5,12,3,1.2)];
  if(id==='boat-workshop') fixtures=[f('boat',1,1,3.5,5.5),f('table',9.5,1,3.5,2),f('rack',9.5,4.5,3,1.5),f('shelf',.7,8,3,1),f('produce',10,8,2,1)];
  return {id,title,width,depth,wall,floor,accent,trim,material,fixtures};
}
