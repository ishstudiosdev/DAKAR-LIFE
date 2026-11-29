import { VEHICLES, vehicle } from './garage';
import { BOUBOUS } from './boubou-catalog';
export type LuxuryKind = 'car' | 'boubou' | 'mansion' | 'aura' | 'companion';
export type LuxuryItem = {
    id: string;
    name: string;
    kind: LuxuryKind;
    credits: number;
    mastery: number;
    color: string;
    description: string;
    perks: string;
    model?: string;
    floors?: number;
};
export const LUXURY: LuxuryItem[] = [
    ...VEHICLES.map(v => ({ id: v.id, name: v.name, kind: 'car' as const, credits: Math.ceil(v.price / 1500), mastery: v.topTier ? 100 + 20 * (v.tier ?? 0) : 18 + 3 * (v.tier ?? 0), color: v.color, model: v.model, description: v.subtitle, perks: v.topTier ? `Vitesse ${v.speed * 8} km/h · carburant réduit · +${8 + (v.tier ?? 0) * 3} % revenus` : 'Transport privé · +5 % revenus' })),
    ...BOUBOUS.map(b => ({ id: b.id, name: b.name, kind: 'boubou' as const, credits: Math.ceil(b.price / 1000), mastery: b.id.endsWith('white') ? 25 : b.id.endsWith('jewel') ? 20 : 15, color: b.cloth, description: b.description, perks: b.id.endsWith('white') ? '+25 % statut · +15 % XP' : '+15 % statut · +8 % XP' })),
    { id: 'mansion-corniche', name: 'Villa Corniche', kind: 'mansion', credits: 650, mastery: 120, color: '#45b9ba', floors: 2, description: 'Deux étages, terrasse panoramique, salon privé et suite face à l’océan.', perks: '+20 % récupération · +12 % revenus · visite des deux étages' },
    { id: 'mansion-almadies', name: 'Palais des Almadies', kind: 'mansion', credits: 1600, mastery: 260, color: '#e7b94f', floors: 3, description: 'Trois étages, atelier de création, suite en marbre et rooftop de réception.', perks: '+35 % récupération · +20 % revenus · +15 % statut' },
    { id: 'aura-sabar', name: 'Couronne Sabar', kind: 'aura', credits: 240, mastery: 60, color: '#f4bf4d', description: 'Une couronne dorée et un cercle de rythme suivent tes pas.', perks: '+20 % statut · +10 % XP' },
    { id: 'aura-atlantique', name: 'Halo Atlantique', kind: 'aura', credits: 520, mastery: 100, color: '#64e4ec', description: 'Des éclats turquoise orbitent autour de ton personnage.', perks: '+25 % XP · +15 % statut' },
    { id: 'companion-teranga', name: 'Drone Teranga', kind: 'companion', credits: 350, mastery: 80, color: '#c993ea', description: 'Un petit compagnon volant, fabriqué à Dakar Innovation, t’accompagne en ville.', perks: '+15 % revenus · +10 % XP · −10 % fatigue' },
    { id: 'companion-baobab', name: 'Drone Baobab Royal', kind: 'companion', credits: 850, mastery: 160, color: '#f4d481', description: 'Un drone doré, ses ailes turquoise et une balise lumineuse de collection.', perks: '+25 % revenus · +15 % XP · −20 % fatigue' },
];
export type LuxuryLoadout = {
    car?: string;
    boubou?: string;
    mansion?: string;
    aura?: string;
    companion?: string;
};
export const luxuryItem = (id: string) => LUXURY.find(i => i.id === id);
/** Round the remaining shard price up so splitting a price never makes a fraction free. */
export function prestigePrice(item: LuxuryItem, mastery: number) {
    if (!Number.isSafeInteger(mastery) || mastery < 0 || mastery > item.mastery)
        throw Error('Montant de maîtrise invalide.');
    return { mastery, credits: Math.ceil(item.credits * (item.mastery - mastery) / item.mastery) };
}
export function luxuryBonuses(equipped: LuxuryLoadout = {}) {
    let pay = 1, xp = 1, status = 1, recovery = 1, fatigue = 1;
    if (equipped.car) {
        const c = vehicle(equipped.car);
        pay += c.topTier ? .08 + (c.tier ?? 0) * .03 : .05;
    }
    if (equipped.boubou) {
        status += equipped.boubou.endsWith('white') ? .25 : .15;
        xp += equipped.boubou.endsWith('white') ? .15 : .08;
    }
    if (equipped.mansion) {
        const royal = equipped.mansion === 'mansion-almadies';
        recovery += royal ? .35 : .2;
        pay += royal ? .2 : .12;
        status += royal ? .15 : 0;
    }
    if (equipped.aura) {
        xp += equipped.aura === 'aura-atlantique' ? .25 : .1;
        status += equipped.aura === 'aura-sabar' ? .2 : .15;
    }
    if (equipped.companion) {
        const royal = equipped.companion === 'companion-baobab';
        pay += royal ? .25 : .15;
        xp += royal ? .15 : .1;
        fatigue -= royal ? .2 : .1;
    }
    return { pay: Math.min(1.75, pay), xp: Math.min(1.75, xp), status: Math.min(1.75, status), recovery, fatigue };
}
export const CREDIT_PACKS = [{ id: 'discover', fcfa: 1000, credits: 250, vcfa: 100000 }, { id: 'popular', fcfa: 2000, credits: 600, vcfa: 250000 }, { id: 'royal', fcfa: 5000, credits: 1800, vcfa: 700000 }] as const;
