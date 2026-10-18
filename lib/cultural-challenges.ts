import { CITY_ACTIVITIES } from './city-activities';
export type GameKind = 'rhythm' | 'sequence' | 'sort' | 'timing';
export type Difficulty = 1 | 2 | 3;
export type RewardBand = 'everyday' | 'skilled' | 'creative' | 'headline';
export const REWARD_BANDS: Record<RewardBand, {label: string; credits: number; mastery: number}> = {
 everyday: {label: 'Vie de quartier', credits: 3, mastery: 4},
 skilled: {label: 'Savoir-faire', credits: 5, mastery: 5},
 creative: {label: 'Création & événement', credits: 8, mastery: 7},
 headline: {label: 'Grande scène & contrats', credits: 12, mastery: 10},
};
export type Challenge = {
    id: string;
    placeId: string;
    title: string;
    kind: GameKind;
    brief: string;
    lanes: string[];
    accent: string;
    rewardBand: RewardBand;
    rewards: {money: number; xp: number; status: number};
};
const themes: Record<GameKind, {
    brief: string;
    lanes: string[];
}> = {
    rhythm: { brief: 'Reproduis les frappes du sabar avec les touches 1–4 ou les quatre pads. Frappe quand le disque rejoint la ligne.', lanes: ['Sabar', 'Tama', 'Clap', 'Basse'] },
    sequence: { brief: 'Mémorise les couleurs de la commande, puis reproduis-les dans le bon ordre. Touches 1–4 ou pads.', lanes: ['Bissap', 'Mangue', 'Citron', 'Gingembre'] },
    sort: { brief: 'Choisis la bonne caisse pour chaque commande affichée. Observe le symbole, puis touche son pad.', lanes: ['Poisson', 'Tissu', 'Colis', 'Épices'] },
    timing: { brief: 'Arrête le curseur dans la zone colorée avec Espace ou le grand bouton. La zone rétrécit avec la difficulté.', lanes: ['Équilibre', 'Appui', 'Précision', 'Élan'] },
};
const rhythm = ['beach-club', 'record-shop', 'rooftop-radio', 'grand-theatre', 'dance-school', 'recording-studio', 'cinema'];
const timing = ['beach-ngor', 'beach-sport', 'surf-club', 'arene-yoff', 'coast-fitness', 'skate-park', 'arcade', 'ocean-photo'];
const sequence = ['cafe', 'juice-bar', 'street-kitchen', 'dibiterie', 'business-cafe', 'la-pointe', 'fashion', 'craft-house', 'art-gallery', 'design-studio', 'tech-campus', 'book-cafe'];
const names: Record<string, string> = { 'beach-club': 'Battle mbalax de la Corniche', 'record-shop': 'DJ set hip-hop Galsen', 'grand-theatre': 'Scène ouverte : rap de Dakar', 'dance-school': 'Défi sabar', 'recording-studio': 'Studio : un jingle pour Dakar', 'fashion': 'Sagnsé : la commande wax', 'arene-yoff': 'Lamb : le jeu des appuis', 'beach-sport': 'Préparation des champions', 'beach-ngor': 'Ngor : équilibre sur la vague', 'street-kitchen': 'Ceebu jën : le coup de feu', 'juice-bar': 'Bissap express', 'art-gallery': 'Fresque urbaine de Dakar', 'beach-yoff': 'La criée de Yoff' };
const localLanes: Record<string, string[]> = {
 'cafe':['Touba','Attaya','Bissap','Beignets'], 'juice-bar':['Bissap','Bouye','Ditakh','Gingembre'],
 'street-kitchen':['Riz','Poisson','Légumes','Sauce'], 'dibiterie':['Dibi','Oignons','Pain','Épices'],
 'business-cafe':['Entrée','Plat','Dessert','Café'], 'la-pointe':['Poisson','Salade','Jus','Dessert'],
 'fashion':['Couper','Coudre','Broder','Repasser'], 'craft-house':['Bois','Cuir','Perles','Vernis'],
 'art-gallery':['Ocre','Indigo','Turquoise','Corail'], 'design-studio':['Typo','Photo','Couleur','Logo'],
 'tech-campus':['Écran','Code','Test','Livraison'], 'book-cafe':['Titre','Portrait','Quartier','Conclusion'],
 'car':['Pneus','Freins','Moteur','Peinture'], 'salon':['Tresses','Coupe','Soin','Finition'],
 'wave':['Accueil','Dossier','Vérifier','Reçu'], 'garden-club':['Semis','Arrosage','Récolte','Panier'],
 'sandaga-market':['Poivre','Piment','Gingembre','Hibiscus'], 'delivery-hub':['Plateau','Médina','Yoff','Ngor'],
 'tour-diallo':['Budget','Équipe','Planning','Contrat'], 'city-hall':['Accueil','Santé','École','Entraide'],
 'furniture':['Bois','Tissu','Lampe','Montage'], 'fish-market':['Thiof','Sardinelle','Crevettes','Dorade'],
 'beach-yoff':['Thiof','Sardinelle','Crevettes','Dorade'], 'boat-workshop':['Bleu','Jaune','Rouge','Vert'],
 'fishing-coop':['Familles','Écoles','Marché','Réserve'],
};
export const CHALLENGES: Challenge[] = CITY_ACTIVITIES.map(a => {
 const kind: GameKind = rhythm.includes(a.placeId) ? 'rhythm' : timing.includes(a.placeId) ? 'timing' : sequence.includes(a.placeId) ? 'sequence' : 'sort';
 const lanes = localLanes[a.placeId] ?? themes[kind].lanes;
 const instruction = kind === 'sequence' ? 'Mémorise le symbole et son étape, puis retrouve le bon pad lorsque le compte à rebours arrive à zéro.' : kind === 'sort' ? 'Trie chaque commande vers le pad du même symbole au moment où le compte à rebours arrive à zéro.' : themes[kind].brief;
 const rewardBand: RewardBand = a.requiredStatus>=300?'headline':a.requiredStatus>=100||a.money>=1300?'creative':a.money>=1000||a.xp>=32?'skilled':'everyday';
 return { id: a.placeId, placeId: a.placeId, title: names[a.placeId] ?? a.title, kind, brief: `${a.description} ${instruction}`, lanes, rewardBand, rewards: {money:a.money,xp:a.xp,status:a.status}, accent: kind === 'rhythm' ? '#ee9f66' : kind === 'timing' ? '#72d5c2' : kind === 'sequence' ? '#c9a0e9' : '#e7c66a' };
});
/** Base rewards before locked needs/perks; shared by the preview and server settlement. */
export function challengeRewards(challenge: Challenge, difficulty: Difficulty, score: number) {
 const quality=Math.max(0,Math.min(1000,score))/1000,band=REWARD_BANDS[challenge.rewardBand];
 return {
  money:Math.round(challenge.rewards.money*(.25+.75*quality)*difficulty),
  xp:Math.round(challenge.rewards.xp*(.25+.75*quality)*difficulty),
  status:Math.round(challenge.rewards.status*(.25+.75*quality)*difficulty),
  credits:score<200?0:Math.floor(band.credits*(.25+.75*quality)*difficulty),
  mastery:score<500?0:Math.round(band.mastery*quality*difficulty),
 };
}
export type ChallengePrompt = {
    at: number;
    lane: number;
    target: number;
};
export type GameInput = {
    at: number;
    lane: number;
};
export const challengeDuration = (difficulty: Difficulty) => difficulty === 1 ? 18000 : difficulty === 2 ? 22000 : 26000;
export function challengePrompts(seed: number, difficulty: Difficulty): ChallengePrompt[] {
    let value = seed >>> 0;
    const random = () => { value = (Math.imul(value, 1664525) + 1013904223) >>> 0; return value / 4294967296; };
    const count = difficulty === 1 ? 8 : difficulty === 2 ? 12 : 16, duration = challengeDuration(difficulty);
    return Array.from({ length: count }, (_, i) => ({ at: 2600 + i * (duration - 4000) / (count - 1), lane: Math.floor(random() * 4), target: .18 + random() * .64 }));
}
/** The server scores the recorded inputs; a supplied client score is never used. */
export function scoreChallenge(kind: GameKind, seed: number, difficulty: Difficulty, inputs: GameInput[]) {
    const duration = challengeDuration(difficulty), prompts = challengePrompts(seed, difficulty), window = difficulty === 1 ? 420 : difficulty === 2 ? 300 : 210;
    if (!Array.isArray(inputs) || inputs.length > prompts.length * 3)
        throw Error('Trop de frappes.');
    let previous = -1;
    for (const hit of inputs) {
        if (!Number.isFinite(hit.at) || hit.at < previous || hit.at < 0 || hit.at > duration + 300 || !Number.isInteger(hit.lane) || hit.lane < 0 || hit.lane > 3)
            throw Error('Frappes invalides.');
        previous = hit.at;
    }
    const used = new Set<number>();
    let points = 0, hits = 0, combo = 0, bestCombo = 0;
    for (const prompt of prompts) {
        let best = -1, distance = Infinity;
        inputs.forEach((hit, i) => { if (used.has(i))
            return; const difference = Math.abs(hit.at - prompt.at); if (difference < distance && (kind === 'timing' || hit.lane === prompt.lane)) {
            distance = difference;
            best = i;
        } });
        if (best >= 0 && distance <= window) {
            used.add(best);
            const accuracy = Math.max(0, 1 - distance / window);
            points += 60 + 40 * accuracy;
            hits++;
            combo++;
            bestCombo = Math.max(bestCombo, combo);
        }
        else
            combo = 0;
    }
    const extras = inputs.length - used.size;
    return { score: Math.max(0, Math.round((points - extras * 12) / prompts.length * 10)), hits, total: prompts.length, bestCombo, accuracy: Math.round(hits / prompts.length * 100) };
}
