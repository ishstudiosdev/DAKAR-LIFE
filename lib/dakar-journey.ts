/** Local, versioned life progression. Pure transitions make rewards atomic and replay-safe. */
export const CAREERS = [
  { id:'commerce', name:'Commerce de Sandaga', mentor:'Fatou', place:'sandaga-market', district:'Sandaga', business:'Comptoir de Sandaga', specialty:'Épices et produits du marché', places:['sandaga-market','wave','delivery-hub','tour-diallo'], ranks:['Aide au marché','Commerçant de confiance','Responsable de comptoir','Maison de commerce'], story:['Les épices de Fatou','Une commande pour les voisins','Le premier comptoir'], lines:['Commence par préparer trois commandes. Ici, les clients reviennent quand la parole donnée est tenue.','Une association prépare un repas de quartier. Aide-moi à réunir les commandes et je te présenterai mon fournisseur.','Tu connais les clients et les livraisons. Il est temps de mettre ton nom sur un comptoir.'] },
  { id:'cuisine', name:'Cuisine sénégalaise', mentor:'Tapha', place:'dibiterie', district:'Grand Théâtre', business:'Table du quartier', specialty:'Ceebu jën, dibi et bissap', places:['street-kitchen','dibiterie','cafe','juice-bar','la-pointe','business-cafe'], ranks:['Commis','Cuisinier de quartier','Chef de table','Table reconnue'], story:['Le coup de feu','La grande tablée','Ta propre cuisine'], lines:['Observe le service et prépare trois commandes. Un bon plat commence aussi par un accueil attentionné.','Les artistes mangent après la répétition. Organisons une table où chacun trouve sa place.','Tu as fait tes preuves au service. Je peux te présenter les fournisseurs pour ouvrir ta table.'] },
  { id:'couture', name:'Couture et sagnsé', mentor:'Ndeye', place:'fashion', district:'Sandaga', business:'Atelier de sagnsé', specialty:'Boubous, wax et retouches', places:['fashion','craft-house','design-studio','art-gallery'], ranks:['Apprenti couturier','Artisan','Créateur d’atelier','Signature de Dakar'], story:['La première coupe','Une tenue qui raconte','L’enseigne de l’atelier'], lines:['Prépare trois commandes avec soin. On apprend autant en écoutant le client qu’en tenant les ciseaux.','Une cliente veut une tenue qui lui ressemble. Prenons le temps de choisir les détails avec elle.','Tes finitions parlent pour toi. Tu peux maintenant ouvrir un atelier à ton nom.'] },
  { id:'musique', name:'Musique et scène', mentor:'Wally', place:'recording-studio', district:'Grand Théâtre', business:'Studio du quartier', specialty:'Sabar, mbalax et hip-hop Galsen', places:['recording-studio','record-shop','dance-school','rooftop-radio','beach-club','grand-theatre','cinema'], ranks:['Apprenti de studio','Artiste du quartier','Producteur','Tête d’affiche'], story:['La première prise','Les voix du quartier','Un studio ouvert'], lines:['Viens travailler trois sessions. Trouver sa voix demande de l’écoute autant que du rythme.','La radio veut entendre les artistes du quartier. Aidons chacun à préparer son passage.','Ton collectif a un son. Ouvrir un studio vous donnera un lieu pour le faire grandir.'] },
  { id:'peche', name:'Métiers de la mer', mentor:'Mbaye', place:'fish-market', district:'Yoff', business:'Comptoir des pirogues', specialty:'Paniers de poisson et commandes locales', places:['fish-market','beach-yoff','boat-workshop','fishing-coop'], ranks:['Aide au débarquement','Préparateur de paniers','Responsable de comptoir','Partenaire de la coopérative'], story:['Le retour des pirogues','Les paniers solidaires','Du quai au quartier'], lines:['Aide-nous sur trois commandes. Trier et conserver la pêche demande du soin.','La coopérative prépare des paniers pour les familles. Nous comptons sur des livraisons régulières.','Tu connais maintenant le quai et ses clients. Ton comptoir peut relier les deux.'] },
  { id:'transport', name:'Transport et mécanique', mentor:'Mamadou', place:'car', district:'Plateau', business:'Garage et livraisons', specialty:'Entretien et tournées de proximité', places:['car','delivery-hub','tech-campus','boat-workshop'], ranks:['Aide mécanicien','Technicien','Responsable de garage','Réseau de proximité'], story:['Les bons gestes','La tournée du quartier','Les clés du garage'], lines:['Prépare trois interventions. Un véhicule fiable, c’est une journée qui se passe mieux pour tout le monde.','Les commerçants ont besoin de livraisons régulières. Aidons-les à organiser une tournée.','Ton travail inspire confiance. À toi de choisir le service que proposera ton garage.'] },
] as const;
export type CareerId = typeof CAREERS[number]['id'];
export const RANK_AT = [0,3,9,18] as const;
export const STORY_AT = [3,7,12] as const;
export type Strategy = 'quartier'|'equilibre'|'signature';
export const STRATEGIES = {
  quartier:{name:'Prix de quartier',description:'Commande courte, marge modeste, davantage de confiance.', units:2, cost:650, revenue:1800, trust:4},
  equilibre:{name:'Service régulier',description:'Trois prestations pour équilibrer marge et volume.', units:3, cost:1100, revenue:3200, trust:2},
  signature:{name:'Commande signature',description:'Quatre prestations soignées, marge supérieure, exige le rang Artisan.', units:4, cost:2000, revenue:5200, trust:1},
} as const;
export const PROJECTS = [
  {id:'cour',name:'La cour des voisins',district:'Centre Ville Park',place:'garden-club',description:'Des plantes, une table commune et un lieu pour se retrouver.',goal:12,places:['garden-club','furniture','city-hall'],reward:'iso-plant',scene:'Une cour végétalisée'},
  {id:'quai',name:'Les paniers de Yoff',district:'Yoff',place:'fishing-coop',description:'Aménager un point de préparation pour les paniers solidaires.',goal:16,places:['fishing-coop','fish-market','beach-yoff','boat-workshop'],reward:'iso-table',scene:'Le comptoir solidaire'},
  {id:'scene',name:'La scène du quartier',district:'Grand Théâtre',place:'dance-school',description:'Réunir artistes et artisans autour d’une petite scène ouverte.',goal:20,places:['dance-school','recording-studio','craft-house','grand-theatre'],reward:'iso-lamp',scene:'Une scène ouverte'},
] as const;
export const EVENTS = [
  {id:'saveurs',name:'Les saveurs du quartier',district:'Sandaga',description:'Une rencontre de cuisines : prépare les services et les jus pour la grande tablée.',places:['street-kitchen','juice-bar','dibiterie','cafe'],reward:'Souvenir · Table de Dakar'},
  {id:'sagnse',name:'Rendez-vous sagnsé',district:'Sandaga',description:'Couturiers et artisans préparent une présentation de leurs créations.',places:['fashion','craft-house','design-studio','art-gallery'],reward:'Souvenir · Fil de Ndeye'},
  {id:'pirogues',name:'Les couleurs de Yoff',district:'Yoff',description:'Peinture des pirogues, préparation des paniers et entraide sur le quai.',places:['boat-workshop','fish-market','beach-yoff','fishing-coop'],reward:'Souvenir · Couleurs de Yoff'},
  {id:'scenes',name:'Les voix de Dakar',district:'Grand Théâtre',description:'Studios, danse et scène ouverte se répondent pendant trois jours.',places:['recording-studio','dance-school','record-shop','grand-theatre'],reward:'Souvenir · Voix de Dakar'},
] as const;
export const DAY = 86400000;
export function cityEvent(now:number) {
  const cycle=Math.floor(now/(3*DAY));
  return { ...EVENTS[((cycle%EVENTS.length)+EVENTS.length)%EVENTS.length], key:String(cycle), ends:(cycle+1)*3*DAY, next:EVENTS[((cycle+1)%EVENTS.length+EVENTS.length)%EVENTS.length] };
}
export type HomeCard = {version:1; id:string; name:string; neighborhood:string; home:string; outfit:string; outfitColor:string; skinTone:string; layout:{id:string;x:number;y:number;rotation:number}[]; project:string; contribution:number; note:string};
export type Journey = {
  version:1; started:number; selected:CareerId; work:Record<string,number>; trust:Record<string,number>; chapters:Record<string,number>; choices:Record<string,string>; milestones:string[];
  businesses:Record<string,{level:number;strategy:Strategy;orders:number;earned:number;order?:{id:string;units:number;done:number;cost:number;revenue:number;trust:number}}>;
  event:{key:string;done:number;claimed:boolean}; projects:Record<string,number>; completed:string[]; support:string; personal:string[];
  receipts:string[]; greetings:Record<string,string>; friends:HomeCard[]; helped:string[]; gatherings:number; hostedDay:string; journal:{at:number;text:string}[];
};
export type Citizen = {username:string;balance:number;xp:number;reputation?:number;inventory:string[];social:number;fun:number;energy:number;hunger:number;hygiene:number;journey?:Journey;home:string;neighborhood:string;outfit:string;outfitColor:string;skinTone:string;homeLayout?:HomeCard['layout']; achievements:string[]};
export function newJourney(now:number):Journey {
  return {version:1,started:now,selected:'commerce',work:{},trust:{},chapters:{},choices:{},milestones:[],businesses:{},event:{key:cityEvent(now).key,done:0,claimed:false},projects:{},completed:[],support:'cour',personal:[],receipts:[],greetings:{},friends:[],helped:[],gatherings:0,hostedDay:'',journal:[{at:now,text:'Ton histoire commence. Choisis un métier et rencontre ton mentor.'}]};
}
export function journeyOf(p:Pick<Citizen,'journey'>,now:number):Journey {return p.journey?.version===1?p.journey:newJourney(now);}
export function rank(work=0):number {return RANK_AT.reduce<number>((r,n,i)=>work>=n?i:r,0);}
const copy=(j:Journey):Journey=>JSON.parse(JSON.stringify(j));
function note(j:Journey,now:number,text:string){j.journal=[{at:now,text},...j.journal].slice(0,24);}
function reward(p:Citizen,j:Journey,cash:number,xp:number,status:number){p.balance+=cash;p.xp+=xp;p.reputation=(p.reputation??0)+status;p.journey=j;}
function finishProjects(p:Citizen,j:Journey,now:number){for(const project of PROJECTS){if((j.projects[project.id]??0)>=project.goal&&!j.completed.includes(project.id)){j.projects[project.id]=project.goal;j.completed.push(project.id);p.inventory=[...new Set([...p.inventory,project.reward])];reward(p,j,0,80,25);note(j,now,`${project.name} est terminé. ${project.scene} fait désormais partie du quartier.`);}}}
/** A completed existing activity advances careers, relationships, orders and current events together. */
export function recordActivity<T extends Citizen>(player:T,place:string,receipt:string,now:number):T {
  const current=journeyOf(player,now);
  if(current.receipts.includes(receipt))return player;
  const j=copy(current),p={...player,journey:j};
  j.receipts=[...j.receipts,receipt].slice(-256);
  for(const career of CAREERS){if(!(career.places as readonly string[]).includes(place))continue;
    const previous=j.work[career.id]??0;j.work[career.id]=previous+1;j.trust[career.id]=Math.min(100,(j.trust[career.id]??0)+2);
    if(rank(previous+1)>rank(previous))note(j,now,`${career.name} : ${career.ranks[rank(previous+1)]}. Un nouveau palier t’attend.`);
    const business=j.businesses[career.id];if(business?.order)business.order.done=Math.min(business.order.units,business.order.done+1);
  }
  const event=cityEvent(now);if(j.event.key!==event.key)j.event={key:event.key,done:0,claimed:false};
  if((event.places as readonly string[]).includes(place))j.event.done=Math.min(5,j.event.done+1);
  const project=PROJECTS.find(x=>x.id===j.support);
  if(project&&(project.places as readonly string[]).includes(place)&&!j.completed.includes(project.id))j.projects[project.id]=Math.min(project.goal,(j.projects[project.id]??0)+1);
  finishProjects(p,j,now);return p;
}
export type JourneyCommand =
 | {type:'choose';id:string}|{type:'milestone';id:string}|{type:'story';id:string;choice:'entraide'|'savoir-faire'}
 | {type:'greet';id:string}|{type:'open';id:string}|{type:'strategy';id:string;strategy:Strategy}|{type:'order';id:string}|{type:'deliver';id:string}|{type:'upgrade';id:string}
 | {type:'event'}|{type:'support';id:string}|{type:'contribute';id:string}|{type:'personal';id:string}|{type:'host'}|{type:'import';card:HomeCard};
export function actJourney<T extends Citizen>(player:T,command:JourneyCommand,now:number):{player:T;message:string} {
  const j=copy(journeyOf(player,now)),p={...player,journey:j,inventory:[...player.inventory],achievements:[...player.achievements]};
  const id='id'in command?command.id:'';const career=CAREERS.find(c=>c.id===id);
  const fail=(message:string):never=>{throw new Error(message);};
  if(['choose','milestone','story','greet','open','strategy','order','deliver','upgrade'].includes(command.type)&&!career)fail('Métier inconnu.');
  const pay=(amount:number)=>{if(!Number.isFinite(p.balance)||p.balance<amount)fail(`Il te faut ${amount.toLocaleString('fr-FR')} VCFA.`);p.balance-=amount;};
  let message='';
  switch(command.type){
    case 'choose':if(!career)fail('Métier inconnu.');j.selected=career!.id;message=`Ton cap : ${career!.name}. Tes autres métiers restent acquis.`;break;
    case 'greet':{
      if(!career)fail('Contact inconnu.');const today=new Date(now).toISOString().slice(0,10);if(j.greetings[id]===today)fail('Vous avez déjà pris des nouvelles aujourd’hui. Les missions renforcent aussi votre lien.');
      j.greetings[id]=today;j.trust[id]=Math.min(100,(j.trust[id]??0)+3);p.social=Math.min(100,p.social+8);message=`${career!.mentor} : « Nanga def ? Repasse quand tu veux. »`;break;
    }
    case 'milestone':{
      if(!career)fail('Métier inconnu.');const level=[1,2,3].find(n=>n<=rank(j.work[id])&&!j.milestones.includes(`${id}:${n}`));if(!level)fail('Ce palier n’est pas disponible.');const n=level!;j.milestones.push(`${id}:${n}`);reward(p,j,n*1200,n*40,n*10);message=`${career!.ranks[n]} : +${n*1200} VCFA. Prochain cap dans ton carnet.`;break;
    }
    case 'story':{
      if(!career)fail('Contact inconnu.');const chapter=j.chapters[id]??0;if(chapter>=3)fail('Cette histoire est terminée.');if((j.work[id]??0)<STORY_AT[chapter])fail(`Termine ${STORY_AT[chapter]} missions de ce métier pour poursuivre.`);
      j.chapters[id]=chapter+1;j.choices[`${id}:${chapter}`]=command.choice;j.trust[id]=Math.min(100,(j.trust[id]??0)+(command.choice==='entraide'?12:6));reward(p,j,command.choice==='savoir-faire'?1000:500,50,command.choice==='entraide'?15:8);message=`${career!.mentor} : ${chapter===2?'« Je suis fier de ton chemin. Ton affaire peut maintenant grandir. »':command.choice==='entraide'?'« On avance ensemble. Les voisins se souviendront de ton aide. »':'« Le soin que tu apportes au travail ouvre des portes. »'}`;break;
    }
    case 'open':{
      if(!career)fail('Métier inconnu.');if(j.businesses[id])fail('Cette affaire est déjà ouverte.');if((j.chapters[id]??0)<1)fail('Termine le premier chapitre avec ton mentor.');pay(6000);j.businesses[id]={level:1,strategy:'quartier',orders:0,earned:0};message=`${career!.business} ouvre ses portes. Choisis une commande pour commencer.`;break;
    }
    case 'strategy':{
      const b=j.businesses[id];if(!b)fail('Ouvre d’abord ton affaire.');if(b.order)fail('Livre la commande en cours avant de changer de formule.');if(!Object.hasOwn(STRATEGIES,command.strategy))fail('Formule inconnue.');if(command.strategy==='signature'&&rank(j.work[id])<2)fail('La formule signature demande le troisième rang du métier.');b.strategy=command.strategy;message=`Nouvelle formule : ${STRATEGIES[b.strategy].name}.`;break;
    }
    case 'order':{
      const b=j.businesses[id];if(!b||!career)fail('Affaire inconnue.');if(b.order)fail('Une commande est déjà en cours.');const s=STRATEGIES[b.strategy];pay(s.cost);const loyal=(j.trust[id]??0)>=30?200:0;const event=cityEvent(now);const demand=career!.places.some(v=>(event.places as readonly string[]).includes(v))?300:0;
      b.order={id:`${id}:${b.orders}`,units:s.units,done:0,cost:s.cost,revenue:s.revenue+(b.level-1)*450+loyal+demand,trust:s.trust};message='Fournitures achetées. Termine les prestations de ton métier, puis livre la commande.';break;
    }
    case 'deliver':{
      const b=j.businesses[id];if(!b?.order||b.order.done<b.order.units)fail('Termine les prestations de la commande.');const order=b.order!;b.orders++;b.earned+=order.revenue-order.cost;j.trust[id]=Math.min(100,(j.trust[id]??0)+order.trust);reward(p,j,order.revenue,35,8);delete b.order;message=`Commande livrée : +${order.revenue} VCFA, dont ${order.revenue-order.cost} de marge.`;break;
    }
    case 'upgrade':{
      const b=j.businesses[id];if(!b)fail('Ouvre d’abord ton affaire.');if(b.level>=3)fail('Ton affaire a atteint sa taille maximale.');if(b.orders<b.level*3||(j.chapters[id]??0)<b.level+1)fail(`Il faut ${b.level*3} commandes livrées et le chapitre ${b.level+1} de ton mentor.`);pay(b.level*8000);b.level++;message=`Affaire agrandie au niveau ${b.level}. Chaque commande rapporte 450 VCFA supplémentaires.`;break;
    }
    case 'event':{
      const e=cityEvent(now);if(j.event.key!==e.key||j.event.done<5||j.event.claimed)fail('Termine cinq activités de ce rendez-vous pour recevoir le souvenir.');j.event.claimed=true;reward(p,j,2500,100,25);p.achievements=[...new Set([...p.achievements,e.reward])];message=`${e.reward} rejoint ta collection. +2 500 VCFA.`;break;
    }
    case 'support':if(!PROJECTS.some(x=>x.id===id))fail('Projet inconnu.');j.support=id;message='Tes prochaines activités associées feront avancer ce projet.';break;
    case 'contribute':{
      const project=PROJECTS.find(x=>x.id===id);if(!project||j.completed.includes(id))fail('Ce projet est déjà terminé ou inconnu.');pay(750);j.projects[id]=Math.min(project!.goal,(j.projects[id]??0)+1);finishProjects(p,j,now);message='Matériaux livrés au projet : +1 contribution.';break;
    }
    case 'personal':{
      if(j.personal.includes(id))fail('Souvenir déjà reçu.');const goal=PERSONAL_GOALS.find(x=>x.id===id);if(!goal||!goal.ready(p))fail('Cet objectif n’est pas encore rempli.');j.personal.push(id);reward(p,j,goal!.cash,60,10);p.achievements.push(goal!.name);message=`${goal!.name} : ton carnet garde ce souvenir.`;break;
    }
    case 'host':{
      const today=new Date(now).toISOString().slice(0,10);if(j.hostedDay===today)fail('Tu as déjà organisé une rencontre aujourd’hui.');if(!p.inventory.includes('iso-table'))fail('Une table permettra de recevoir tes invités.');if(!CAREERS.some(c=>(j.trust[c.id]??0)>=10))fail('Lie-toi d’abord avec un voisin : 10 points de confiance.');pay(400);j.hostedDay=today;j.gatherings++;p.social=Math.min(100,p.social+25);p.fun=Math.min(100,p.fun+15);const c=CAREERS.find(c=>(j.trust[c.id]??0)>=10)!;j.trust[c.id]=Math.min(100,j.trust[c.id]+5);message=`Attaya chez toi : ${c.mentor} et les voisins prennent le temps d’échanger. +25 social, +15 humeur.`;break;
    }
    case 'import':{
      const card=validateHomeCard(command.card);if(card.name===p.username&&card.neighborhood===p.neighborhood)fail('C’est ta propre invitation.');
      const known=j.friends.find(f=>f.id===card.id);j.friends=[card,...j.friends.filter(f=>f.id!==card.id)].slice(0,12);
      const helpKey=`${card.id}:${card.project}`;const project=PROJECTS.find(x=>x.id===card.project);if(project&&!j.helped.includes(helpKey)&&card.contribution>0){j.helped.push(helpKey);j.helped=j.helped.slice(-100);j.projects[project.id]=Math.min(project.goal,(j.projects[project.id]??0)+Math.min(2,card.contribution));finishProjects(p,j,now);}
      message=known?`La visite de ${card.name} a été mise à jour.`:`${card.name} rejoint ton carnet de visites. Son coup de main a été reçu.`;break;
    }
  }
  note(j,now,message);return {player:p,message};
}
export const PERSONAL_GOALS = [
  {id:'chez-moi',name:'Un chez-moi accueillant',description:'Posséder une table et une plante pour recevoir.',cash:1000,ready:(p:Citizen)=>p.inventory.includes('iso-table')&&p.inventory.includes('iso-plant')},
  {id:'metier',name:'Un métier à moi',description:'Livrer trois commandes dans une affaire.',cash:1800,ready:(p:Citizen)=>Object.values(p.journey?.businesses??{}).some(b=>b.orders>=3)},
  {id:'teranga',name:'La porte ouverte',description:'Organiser trois rencontres autour de l’attaya.',cash:1200,ready:(p:Citizen)=>(p.journey?.gatherings??0)>=3},
  {id:'quartier',name:'Notre quartier avance',description:'Terminer un projet de quartier.',cash:1500,ready:(p:Citizen)=>(p.journey?.completed.length??0)>0},
];
const validDecor=['iso-sofa','iso-table','iso-plant','iso-lamp'];
export function validateHomeCard(value:unknown):HomeCard {
  if(!value||typeof value!=='object')throw Error('Invitation illisible.');const v=value as Record<string,unknown>;
  const string=(key:string,max:number)=>{const s=v[key];if(typeof s!=='string'||s.length>max)throw Error('Invitation invalide.');return s;};
  if(v.version!==1||!Array.isArray(v.layout)||v.layout.length>12)throw Error('Format d’invitation non reconnu.');
  const layout=v.layout.map((item:unknown)=>{if(!item||typeof item!=='object')throw Error('Mobilier invalide.');const f=item as Record<string,unknown>;if(!validDecor.includes(String(f.id))||![f.x,f.y,f.rotation].every(n=>typeof n==='number'&&Number.isFinite(n))||Number(f.x)<0||Number(f.x)>12||Number(f.y)<0||Number(f.y)>12)throw Error('Mobilier invalide.');return{id:String(f.id),x:Number(f.x),y:Number(f.y),rotation:Math.abs(Math.round(Number(f.rotation)))%4};});
  const color=(key:string)=>{const s=string(key,7);if(!/^#[a-f0-9]{6}$/i.test(s))throw Error('Couleur invalide.');return s;};
  return{version:1,id:string('id',100),name:string('name',40),neighborhood:string('neighborhood',40),home:string('home',80),outfit:string('outfit',80),outfitColor:color('outfitColor'),skinTone:color('skinTone'),layout,project:string('project',30),contribution:Math.max(0,Math.min(2,Number(v.contribution)||0)),note:string('note',180)};
}
export function makeHomeCard(p:Citizen,now:number):HomeCard {const j=journeyOf(p,now);return validateHomeCard({version:1,id:`${p.username}:${j.started}`,name:p.username,neighborhood:p.neighborhood,home:p.home,outfit:p.outfit,outfitColor:p.outfitColor,skinTone:p.skinTone,layout:p.homeLayout??[],project:j.support,contribution:Math.min(2,j.projects[j.support]??0),note:'Bienvenue chez moi. Un attaya et des nouvelles du quartier !'});}
export function parseHomeCard(text:string):HomeCard {if(text.length>12000)throw Error('Cette invitation est trop longue.');try{return validateHomeCard(JSON.parse(text));}catch{throw Error('Invitation invalide. Colle le texte complet partagé par ton ami.');}}
