// Recurring cultural events. Date-windowed events use a day-of-year
// deterministic rotation (rather than real calendar dates) so they're
// actually visible and testable without waiting months for a real holiday.
export type CulturalEvent = {
  id: string;
  name: string;
  emoji: string;
  description: string;
};

function dayOfYear(d: Date) {
  const start = new Date(d.getFullYear(), 0, 0);
  return Math.floor((d.getTime() - start.getTime()) / 86400000);
}

export const EVENTS: Record<string, CulturalEvent> = {
  tabaski: {
    id: "tabaski",
    name: "Tabaski",
    emoji: "🐏",
    description: "Semaine de fête — moutons et tenues en édition limitée au marché.",
  },
  magal: {
    id: "magal",
    name: "Magal de Touba",
    emoji: "🕌",
    description: "Grand pèlerinage. Voyage à Touba pour recevoir une bénédiction.",
  },
  sandaga_sale: {
    id: "sandaga_sale",
    name: "Braderie de Sandaga",
    emoji: "🏷️",
    description: "Le marché casse les prix pendant quelques jours.",
  },
  lutte: {
    id: "lutte",
    name: "Championnat de lutte sénégalaise",
    emoji: "🤼",
    description: "Le grand combat du mois. Parie tes VCFA sur le vainqueur.",
  },
};

export function isTabaskiActive(date = new Date()) {
  return dayOfYear(date) % 45 < 5;
}
export function isMagalActive(date = new Date()) {
  return dayOfYear(date) % 60 < 3;
}
export function isSandagaSaleActive(date = new Date()) {
  return dayOfYear(date) % 10 < 2;
}
export function isLutteActive(date = new Date()) {
  return date.getDate() <= 3;
}

export function activeEvents(date = new Date()): CulturalEvent[] {
  const out: CulturalEvent[] = [];
  if (isTabaskiActive(date)) out.push(EVENTS.tabaski);
  if (isMagalActive(date)) out.push(EVENTS.magal);
  if (isSandagaSaleActive(date)) out.push(EVENTS.sandaga_sale);
  if (isLutteActive(date)) out.push(EVENTS.lutte);
  return out;
}

export const tabaskiItems = [
  { id: 901, name: "Mouton de Tabaski", category: "Tabaski", price: 65000, boost: 0 },
  { id: 902, name: "Boubou édition Tabaski", category: "Tabaski", price: 28000, boost: 0 },
  { id: 903, name: "Babouches brodées", category: "Tabaski", price: 9000, boost: 0 },
];

export const senelecLines = [
  "⚡ Coupure SENELEC ! Tout le quartier est dans le noir. -energy",
  "⚡ Délestage surprise. Même le ventilateur a lâché. -energy",
  "⚡ SENELEC a encore coupé le courant. Waay, pas de chance.",
  "⚡ Coupure générale. Bougie allumée, moral au top quand même.",
];

export const wrestlers = [
  { id: 1, name: "Balla Gaye Jr.", odds: 1.8, color: "#e8a045" },
  { id: 2, name: "Eumeu Sène Fils", odds: 2.1, color: "#52b788" },
  { id: 3, name: "Modou Lô Junior", odds: 2.6, color: "#e2574c" },
];

export type ExploreOutcome = {
  message: string;
  funDelta: number;
  energyDelta: number;
  xpDelta: number;
};

export const exploreOutcomes: ExploreOutcome[] = [
  {
    message: "Tu croises un griot qui raconte une histoire de Dakar. Waaw !",
    funDelta: 12,
    energyDelta: -2,
    xpDelta: 10,
  },
  {
    message: "Petite marche tranquille dans le quartier. Ca fait du bien.",
    funDelta: 6,
    energyDelta: -1,
    xpDelta: 5,
  },
  {
    message: "Tu trouves un coin calme avec vue sur l'ocean.",
    funDelta: 15,
    energyDelta: -3,
    xpDelta: 10,
  },
  {
    message: senelecLines[0],
    funDelta: 0,
    energyDelta: -10,
    xpDelta: 0,
  },
  {
    message: "Un vendeur te propose un cafe Touba offert. Jerejeff !",
    funDelta: 8,
    energyDelta: 4,
    xpDelta: 5,
  },
];

export function randomExploreOutcome(): ExploreOutcome {
  return exploreOutcomes[Math.floor(Math.random() * exploreOutcomes.length)];
}
