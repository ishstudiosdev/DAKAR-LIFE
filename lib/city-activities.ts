import { needsCondition } from './needs-effects';
import type { Needs } from './needs-decay';
import {luxuryBonuses,type LuxuryLoadout} from './luxury';

export type CityActivity = {
  id:string; placeId:string; title:string; description:string;
  money:number; xp:number; status:number; seconds:number; cooldown:number;
  requiredStatus:number; energy:number; fun:number; social:number;
};
const mission=(placeId:string,title:string,description:string,money:number,xp:number,status:number,
  seconds=16,requiredStatus=0,fun=5,social=3):CityActivity=>
  ({id:placeId+':mission',placeId,title,description,money,xp,status,seconds,cooldown:120000,requiredStatus,energy:8,fun,social});

export const CITY_ACTIVITIES:CityActivity[]=[
  mission('beach-ngor','Surfer à Ngor','Travaille ton équilibre et accompagne une initiation sur la plage.',1000,38,8,20,0,18,6),
  mission('beach-yoff','Accueillir les pirogues','Aide les pêcheurs à préparer les paniers de la pêche du jour.',900,32,10,20,0,8,12),
  mission('beach-sport','S’entraîner sur le sable','Travaille les appuis et les mouvements de lutte avec le groupe.',750,40,10,22,0,16,10),
  mission('cafe','Servir la terrasse','Prépare les cafés Touba et accueille les voisins.',650,20,4),
  mission('wave','Aider les commerçants','Accompagne les voisins pour leurs services du quotidien.',850,24,5),
  mission('salon','Préparer les rendez-vous','Accueille la clientèle et prépare le salon.',750,22,5),
  mission('arcade','Remporter le défi arcade','Relève le défi du jour au Pixel Dakar.',500,35,7,18,0,16,4),
  mission('skate-park','Donner une initiation de skate','Aide les débutants à réussir leur première figure.',600,30,6,18,0,14,5),
  mission('garden-club','Cultiver le jardin partagé','Prépare les paniers pour les habitants du quartier.',450,25,8,15,0,10,8),
  mission('book-cafe','Écrire une chronique','Raconte la vie du quartier pour la librairie.',950,30,6,20),
  mission('sandaga-market','Négocier un lot au marché','Trouve un acheteur pour les épices de Fatou.',1000,28,6),
  mission('fashion','Créer une pièce en wax','Réalise une commande dans l’atelier de Ndeye.',1100,32,7,20),
  mission('record-shop','Mixer chez le disquaire','Prépare un set pour la cour du marché.',800,35,8,18,0,15,6),
  mission('street-kitchen','Cuisiner le plat du jour','Prépare les commandes de la cour des saveurs.',850,26,5),
  mission('delivery-hub','Préparer une tournée','Trie et emballe les colis pour les livreurs.',1000,28,5,18),
  mission('craft-house','Fabriquer une commande','Crée un objet artisanal pour un client du marché.',1100,32,7,20),
  mission('rooftop-radio','Animer la radio du quartier','Présente une chronique en direct de la terrasse.',1400,40,12,22,100,10,12),
  mission('juice-bar','Préparer les bissaps','Sers les jus frais aux commerçants.',650,22,4),
  mission('tour-diallo','Décrocher un contrat pro','Présente une proposition aux entrepreneurs du Plateau.',2200,50,14,26,300),
  mission('car','Assister à l’atelier mécanique','Prépare un véhicule avec Mamadou.',1200,32,6,20),
  mission('tech-campus','Tester un prototype','Aide les équipes locales à améliorer leur application.',1250,42,8,22),
  mission('design-studio','Livrer une campagne créative','Réalise la commande d’une marque de Dakar.',1750,45,11,24,100),
  mission('business-cafe','Servir les déjeuners','Prépare le service pour les bureaux du Plateau.',950,27,5,18),
  mission('city-hall','Organiser l’entraide','Oriente les habitants et prépare une action de quartier.',500,30,12,18,0,5,12),
  mission('la-pointe','Préparer le service face à l’océan','Aide Khady à accueillir les clients en terrasse.',1100,28,7,20),
  mission('furniture','Réaliser une commande déco','Prépare une sélection de meubles avec Moussa.',1000,28,6,18),
  mission('surf-club','Donner un cours de surf','Accompagne les nouveaux surfeurs du club.',1000,35,8,20,0,18,5),
  mission('beach-club','Animer une soirée mbalax','Fais danser la terrasse de la Corniche.',1800,45,14,24,100,18,12),
  mission('ocean-photo','Photographier la Corniche','Réalise une série de portraits pour le studio.',1050,35,8,20,0,12,5),
  mission('fish-market','Préparer la pêche du jour','Trie les poissons et prépare les paniers de Mbaye.',950,26,6,18),
  mission('arene-yoff','Participer à l’entraînement','Entraîne-toi avec les champions du quartier.',650,40,10,22,0,14,8),
  mission('boat-workshop','Peindre une pirogue','Restaure les motifs colorés d’une embarcation.',1150,34,8,22,0,10),
  mission('coast-fitness','Animer une séance sportive','Guide les voisins pendant une séance sur la promenade.',800,30,7,18,0,15,8),
  mission('fishing-coop','Préparer les paniers solidaires','Organise la distribution avec la coopérative.',600,26,10,16,0,6,12),
  mission('grand-theatre','Monter sur la grande scène','Joue ton spectacle devant le public du théâtre.',2400,55,18,28,300,18,12),
  mission('dibiterie','Préparer le service d’après-spectacle','Aide Tapha à servir les artistes et le public.',850,25,6,18),
  mission('recording-studio','Enregistrer un jingle','Crée une courte piste pour une enseigne locale.',1300,40,9,22,0,14,5),
  mission('dance-school','Animer un cours de sabar','Partage le rythme avec la troupe du quartier.',950,35,9,20,0,18,10),
  mission('cinema','Accueillir une projection','Prépare la salle et accueille les spectateurs.',800,26,6,18),
  mission('art-gallery','Peindre un portrait','Réalise une commande pour l’exposition de Selly.',1250,40,9,22,0,12),
];
export const activitiesAt=(placeId:string)=>CITY_ACTIVITIES.filter(a=>a.placeId===placeId);
export type CityProgress=Needs&{balance:number;xp:number;reputation?:number;cityActivityHistory?:Record<string,number>;luxury?:LuxuryLoadout};
export const STATUS_TIERS=[{at:0,title:'Voisin'},{at:100,title:'Visage connu'},{at:300,title:'Talent de Dakar'},{at:750,title:'Figure du quartier'},{at:1500,title:'Icône de Dakar'}];
export function statusProgress(value=0) {
  const score=Math.max(0,value);
  const tier=[...STATUS_TIERS].reverse().find(t=>score>=t.at)!;
  const next=STATUS_TIERS.find(t=>t.at>score);
  return {score,title:tier.title,next:next?.at??null,progress:next?(score-tier.at)/(next.at-tier.at):1};
}
export function quoteCityActivity(player:CityProgress,activity:CityActivity,now:number) {
  const condition=needsCondition(player),bonus=luxuryBonuses(player.luxury);
  const remaining=Math.max(0,(player.cityActivityHistory?.[activity.id]??0)+activity.cooldown-now);
  const reason=!condition.canWork?condition.reason:(player.reputation??0)<activity.requiredStatus
    ?`Il faut ${activity.requiredStatus} de statut pour cette mission.`:remaining>0?`Reviens dans ${Math.ceil(remaining/1000)} s.`:null;
  return {allowed:!reason,reason,money:Math.round(activity.money*condition.payMultiplier*bonus.pay),xp:Math.round(activity.xp*condition.xpMultiplier*bonus.xp),
    status:Math.round(activity.status*bonus.status),duration:Math.round(activity.seconds*1000*condition.durationMultiplier),activity,startedAt:now};
}
export type CityActivityQuote=ReturnType<typeof quoteCityActivity>;
/** Atomic settlement and receipt make a repeated completion harmless. */
export function finishCityActivity(player:CityProgress,quote:CityActivityQuote,now:number) {
  if(!quote.allowed||now<quote.startedAt+quote.duration) return {};
  const a=quote.activity,last=player.cityActivityHistory?.[a.id]??0;
  if(last>=quote.startedAt || last+a.cooldown>quote.startedAt)return {};
  return {balance:player.balance+quote.money,xp:player.xp+quote.xp,reputation:(player.reputation??0)+quote.status,
    energy:Math.max(0,player.energy-a.energy),hunger:Math.max(0,player.hunger-5),hygiene:Math.max(0,player.hygiene-3),
    fun:Math.min(100,player.fun+a.fun),social:Math.min(100,player.social+a.social),
    cityActivityHistory:{...player.cityActivityHistory,[a.id]:now}};
}
