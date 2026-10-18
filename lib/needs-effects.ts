import type { Needs } from './needs-decay';

export const NEEDS_STRAIN = 40;
export const NEEDS_LOW = 20;
export const NEEDS_CRITICAL = 10;
export const SHIFT_COST = { hunger: 8, energy: 12, hygiene: 3, fun: 4, social: 2 } as const;
export const NEED_LABELS: Record<keyof Needs, string> = {
  hunger: 'Faim', energy: 'Énergie', hygiene: 'Hygiène', fun: 'Humeur', social: 'Social',
};
const severity = (value: number) => value < NEEDS_CRITICAL ? .4 : value < NEEDS_LOW ? .25 : value < NEEDS_STRAIN ? .1 : 0;
export function needsWalkMultiplier(needs:Needs):number {
  const fragile=needs.hygiene<NEEDS_CRITICAL&&(needs.hunger<NEEDS_LOW||needs.energy<NEEDS_LOW);
  return Math.max(.55,1-severity(needs.energy)*.5-severity(needs.hunger)*.2-(fragile?.1:0));
}
export type NeedsCondition = {
  title: string; summary: string; canWork: boolean; reason: string | null;
  payMultiplier: number; xpMultiplier: number; durationMultiplier: number; walkMultiplier: number;
  fragile: boolean; thriving: boolean;
};

/** Derived from existing saved needs: recovery removes each penalty immediately. */
export function needsCondition(needs: Needs): NeedsCondition {
  const hunger = severity(needs.hunger), energy = severity(needs.energy), hygiene = severity(needs.hygiene);
  const morale = Math.max(severity(needs.fun), severity(needs.social));
  const fragile = needs.hygiene < NEEDS_CRITICAL && (needs.hunger < NEEDS_LOW || needs.energy < NEEDS_LOW);
  const thriving = [needs.hunger,needs.energy,needs.hygiene,needs.fun,needs.social].every(value => value >= 70);
  const reason = needs.hunger < NEEDS_CRITICAL ? 'Mange pour remonter la faim à 10 avant de travailler.'
    : needs.energy < NEEDS_CRITICAL ? 'Repose-toi pour remonter l’énergie à 10 avant de travailler.'
    : needs.hygiene < NEEDS_LOW ? 'Prends une douche pour remonter l’hygiène à 20 avant de travailler.'
    : fragile ? 'Tu es mal en point. Lave-toi ou remonte faim et énergie à 20 pour reprendre le travail.' : null;
  const payMultiplier = thriving ? 1.1 : Math.max(.5, (1-hunger)*(1-hygiene*.5));
  const xpMultiplier = thriving ? 1.1 : 1-morale;
  const durationMultiplier = 1+energy+morale*.5+hygiene*.5+(fragile?.25:0);
  const walkMultiplier = needsWalkMultiplier(needs);
  const strained = hunger+energy+hygiene+morale > 0;
  return {
    title: reason ? fragile ? 'Mal en point' : 'Repos nécessaire' : thriving ? 'En pleine forme' : strained ? 'Rythme réduit' : 'En forme',
    summary: reason ?? (thriving ? '+10 % de salaire et d’XP : tes besoins sont bien entretenus.' : strained ? 'Tes besoins réduisent ton rendement. Prends soin de toi pour retrouver ton rythme.' : 'Ton salaire, ton XP et ton rythme sont normaux.'),
    canWork: !reason, reason, payMultiplier, xpMultiplier, durationMultiplier, walkMultiplier, fragile, thriving,
  };
}

export function needConsequence(key: keyof Needs, value: number): string {
  if(value >= NEEDS_STRAIN) return 'Aucune pénalité. Garde tous les besoins à 70 pour le bonus de forme.';
  if(key==='hunger') return value < NEEDS_CRITICAL ? 'Travail bloqué : mange pour atteindre 10.' : 'Salaire réduit et marche ralentie. Un repas restaure la faim.';
  if(key==='energy') return value < NEEDS_CRITICAL ? 'Travail bloqué : repose-toi pour atteindre 10.' : 'Travail et marche ralentis. Le lit restaure l’énergie gratuitement.';
  if(key==='hygiene') return value<NEEDS_LOW?'Travail refusé : prends une douche pour atteindre 20. La douche est gratuite.':'Salaire réduit et travail ralenti. La douche est gratuite.';
  return key==='fun' ? 'Moins d’XP et travail ralenti. Prends une pause pour retrouver le moral.' : 'Moins d’XP et travail ralenti. Appelle un proche ou salue un voisin.';
}

export type ShiftQuote = { allowed: boolean; reason: string | null; salary: number; xp: number; duration: number };
/** Terms are locked when a shift starts, including if a decay tick occurs during it. */
export function quoteShift(needs: Needs, baseSalary: number,bonus={pay:1,xp:1}): ShiftQuote {
  const condition=needsCondition(needs);
  return { allowed:condition.canWork,reason:condition.reason,salary:Math.round(baseSalary*condition.payMultiplier*bonus.pay),xp:Math.round(25*condition.xpMultiplier*bonus.xp),duration:Math.round(8000*condition.durationMultiplier) };
}
export function finishShift(current: Needs & {balance:number;xp:number}, quote: ShiftQuote) {
  if(!quote.allowed) throw Error('Un shift bloqué ne peut pas être payé.');
  return { balance:current.balance+quote.salary,xp:current.xp+quote.xp,
    hunger:Math.max(0,current.hunger-SHIFT_COST.hunger),energy:Math.max(0,current.energy-SHIFT_COST.energy),
    hygiene:Math.max(0,current.hygiene-SHIFT_COST.hygiene),fun:Math.max(0,current.fun-SHIFT_COST.fun),social:Math.max(0,current.social-SHIFT_COST.social) };
}
export const eligibleForMealAid = (needs: Pick<Needs,'hunger'>, balance:number) => needs.hunger < NEEDS_LOW && balance < 500;
