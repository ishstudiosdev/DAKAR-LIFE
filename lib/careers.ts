export type CareerId = "commerce" | "peche" | "administration" | "culture";
export type CareerSkill = "commerce" | "peche" | "organisation" | "performance";

export type WorkTask = {
  prompt: string;
  choices: string[];
  answer: number;
  note: string;
};

export type Career = {
  id: CareerId;
  name: string;
  entryRole: string;
  workplaceId: string;
  workplace: string;
  manager: string;
  managerTitle: string;
  skill: CareerSkill;
  baseSalary: number;
  shiftHour: number;
  shiftLabel: string;
  requirement: { playerLevel?: number; skill?: CareerSkill; skillLevel?: number };
  uniform: { outfit: string; outfitColor: string; label: string };
  roles: string[];
  tasks: WorkTask[];
};

export const CAREERS: Career[] = [
  {
    id: "commerce", name: "Commerce", entryRole: "Vendeur ambulant",
    workplaceId: "sandaga-market", workplace: "Marché Sandaga", manager: "Fatou",
    managerTitle: "Cheffe des étals", skill: "commerce", baseSalary: 4500,
    shiftHour: 9, shiftLabel: "09:00 – 13:00", requirement: {},
    uniform: { outfit: "tee", outfitColor: "#d58a32", label: "Tablier Sandaga" },
    roles: ["Vendeur ambulant", "Responsable d’étal", "Grossiste", "Gérant du marché"],
    tasks: [
      { prompt: "Une cliente hésite sur deux paniers. Que fais-tu ?", choices: ["Presser la vente", "Expliquer la qualité", "Ignorer"], answer: 1, note: "À Sandaga, la confiance fait revenir les clients." },
      { prompt: "Le prix affiché est 3 500 VCFA et elle paie 5 000.", choices: ["Rendre 1 500", "Rendre 2 500", "Garder tout"], answer: 0, note: "Un compte juste protège ta réputation." },
      { prompt: "L’étal se remplit avant midi.", choices: ["Ranger par produit", "Tout empiler", "Fermer tôt"], answer: 0, note: "Un étal lisible vend mieux." },
    ],
  },
  {
    id: "peche", name: "Pêche & criée", entryRole: "Pêcheur",
    workplaceId: "fish-market", workplace: "Marché aux poissons de Yoff", manager: "Mbaye",
    managerTitle: "Patron de pirogue", skill: "peche", baseSalary: 7200,
    shiftHour: 6, shiftLabel: "06:00 – 11:00", requirement: { playerLevel: 1 },
    uniform: { outfit: "workwear", outfitColor: "#287b83", label: "Tenue de criée" },
    roles: ["Pêcheur", "Pêcheur confirmé", "Chef de pirogue", "Armateur"],
    tasks: [
      { prompt: "La mer se lève avant le départ.", choices: ["Vérifier la météo", "Partir plus vite", "Charger davantage"], answer: 0, note: "La sécurité passe avant la prise." },
      { prompt: "Un filet est abîmé.", choices: ["Le réparer", "Le cacher", "Le jeter en mer"], answer: 0, note: "Prendre soin du matériel protège le prochain départ." },
      { prompt: "La prise arrive à la criée.", choices: ["La laisser au soleil", "Trier et glacer", "Tout mélanger"], answer: 1, note: "La fraîcheur fixe le bon prix." },
    ],
  },
  {
    id: "administration", name: "Administration", entryRole: "Assistant administratif",
    workplaceId: "tour-diallo", workplace: "Tour Diallo", manager: "M. Diallo",
    managerTitle: "Directeur des opérations", skill: "organisation", baseSalary: 12500,
    shiftHour: 8, shiftLabel: "08:00 – 16:00", requirement: { playerLevel: 2, skill: "commerce", skillLevel: 2 },
    uniform: { outfit: "smart", outfitColor: "#315b72", label: "Tenue de bureau" },
    roles: ["Assistant administratif", "Chargé de dossier", "Chef de service", "Directeur"],
    tasks: [
      { prompt: "Deux dossiers portent la même urgence.", choices: ["Vérifier les échéances", "Choisir au hasard", "Les reporter"], answer: 0, note: "Une priorité se justifie par une échéance." },
      { prompt: "Une information manque au formulaire.", choices: ["Inventer", "Demander la pièce", "Classer quand même"], answer: 1, note: "Un dossier complet évite les retours." },
      { prompt: "La réunion commence dans dix minutes.", choices: ["Préparer l’ordre du jour", "Attendre", "Quitter le bureau"], answer: 0, note: "L’anticipation améliore la performance." },
      { prompt: "Le dossier validé doit partir aujourd’hui.", choices: ["Le remettre au service concerné", "Le laisser sur le bureau", "Le jeter"], answer: 0, note: "Une remise tracée termine proprement le traitement." },
    ],
  },
  {
    id: "culture", name: "Culture & scène", entryRole: "Assistant de scène",
    workplaceId: "grand-theatre", workplace: "Grand Théâtre", manager: "Coumba",
    managerTitle: "Régisseur général", skill: "performance", baseSalary: 9000,
    shiftHour: 17, shiftLabel: "17:00 – 22:00", requirement: { playerLevel: 2, skill: "commerce", skillLevel: 1 },
    uniform: { outfit: "streetwear", outfitColor: "#7e3d32", label: "Équipe technique" },
    roles: ["Assistant de scène", "Technicien", "Régisseur", "Producteur"],
    tasks: [
      { prompt: "L’artiste arrive pour la balance.", choices: ["Tester le micro", "Ouvrir les portes", "Couper le son"], answer: 0, note: "La balance sécurise le spectacle." },
      { prompt: "Le public attend devant la salle.", choices: ["Vérifier les accès", "Éteindre les lumières", "Déplacer la scène"], answer: 0, note: "Une entrée fluide donne le ton de la soirée." },
      { prompt: "Un câble traverse le passage.", choices: ["Le fixer au sol", "Le laisser", "Le cacher sous un tapis"], answer: 0, note: "Une scène propre est une scène sûre." },
      { prompt: "Les portes ouvrent et la file avance lentement.", choices: ["Répartir les accès", "Fermer une entrée", "Faire attendre sans expliquer"], answer: 0, note: "Un accueil bien réparti protège le public et l’horaire." },
    ],
  },
];

export const career = (id?: string | null) => CAREERS.find((item) => item.id === id) ?? null;
export const careerAt = (placeId: string) => CAREERS.find((item) => item.workplaceId === placeId) ?? null;
export const careerForJob = (job: string) => CAREERS.find((item) => item.roles.includes(job) || item.entryRole === job) ?? null;

export function careerLevel(xp = 0) {
  return Math.min(4, Math.floor(Math.max(0, xp) / 120) + 1);
}

export function roleFor(c: Career, xp = 0) {
  return c.roles[careerLevel(xp) - 1];
}

export function salaryFor(c: Career, xp = 0, performance = 50) {
  const levelBonus = 1 + (careerLevel(xp) - 1) * 0.2;
  const performanceBonus = 0.9 + Math.max(0, Math.min(100, performance)) / 500;
  return Math.round((c.baseSalary * levelBonus * performanceBonus) / 50) * 50;
}

export function requirementFor(c: Career, playerLevel: number, skills: Record<string, number> = {}) {
  const requiredLevel = c.requirement.playerLevel ?? 1;
  if (playerLevel < requiredLevel) return { ok: false, reason: `Niveau joueur ${requiredLevel} requis` };
  if (c.requirement.skill) {
    const needed = c.requirement.skillLevel ?? 1;
    if ((skills[c.requirement.skill] ?? 0) < needed)
      return { ok: false, reason: `${skillLabel(c.requirement.skill)} niveau ${needed} requis` };
  }
  return { ok: true, reason: "Profil compatible" };
}

export function skillLabel(skill: CareerSkill) {
  return ({ commerce: "Commerce", peche: "Pêche", organisation: "Organisation", performance: "Performance" })[skill];
}

export function nextShiftDate(c: Career, from = new Date(), afterCurrent = false) {
  const date = new Date(from);
  date.setHours(c.shiftHour, 0, 0, 0);
  if (afterCurrent || date.getTime() < from.getTime()) date.setDate(date.getDate() + 1);
  return date;
}

export function shiftReady(nextShiftAt?: string | null, now = new Date()) {
  return !nextShiftAt || now.getTime() >= new Date(nextShiftAt).getTime();
}

export function shiftResult(c: Career, careerXp: number, performance: number, correct: number) {
  const score = Math.round((correct / c.tasks.length) * 100);
  const nextPerformance = Math.max(0, Math.min(100, Math.round(performance * 0.7 + score * 0.3)));
  const xpEarned = 25 + correct * 10;
  return {
    score,
    xpEarned,
    careerXp: careerXp + xpEarned,
    performance: nextPerformance,
    salary: salaryFor(c, careerXp, nextPerformance),
  };
}
