import { CITY_ACTIVITIES } from './city-activities';
import { findPlace } from './isometric-world';
import { needsCondition } from './needs-effects';
import type { Needs } from './needs-decay';
export type NpcProduct = {
    id: string;
    name: string;
    price: number;
    gain: Partial<Needs>;
};
export function npcBusiness(placeId: string) {
    const place = findPlace(placeId)?.place;
    if (!place)
        return null;
    const food = place.kind === 'food';
    const products: NpcProduct[] = food ? [{ id: 'special', name: placeId === 'juice-bar' ? 'Bissap frais' : placeId === 'dibiterie' ? 'Assiette de dibi' : 'Plat de la maison', price: 750, gain: { hunger: 32, fun: 8 } }, { id: 'touba', name: 'Café Touba', price: 250, gain: { energy: 16, social: 5 } }]
        : placeId === 'salon' ? [{ id: 'care', name: 'Soin et mise en beauté', price: 600, gain: { hygiene: 35, fun: 10 } }]
            : [{ id: 'local', name: placeId === 'fashion' ? 'Petit accessoire wax' : placeId === 'car' ? 'Diagnostic express' : placeId === 'art-gallery' ? 'Carte illustrée de Dakar' : placeId === 'record-shop' ? 'Sélection musicale locale' : 'Création du quartier', price: 500, gain: { fun: 16, social: 9 } }];
    return { id: placeId, name: place.seller, place: place.name, greeting: `Nanga def ! Moi, c’est ${place.seller}. Ici, on prend soin du travail bien fait.`, mission: CITY_ACTIVITIES.find(a => a.placeId === placeId)!, products };
}
export function npcReaction(needs: Needs) {
    const condition = needsCondition(needs);
    const reason = needs.hygiene < 20 ? 'Reviens après une douche : avec une hygiène sous 20, je ne peux pas te confier un service.' : condition.reason;
    return { allowed: !reason, reason, message: reason ?? (needs.hunger < 40 ? 'Tu as besoin de manger. Je peux proposer une courte mission, mais le rendement et la paie seront réduits.' : needs.energy < 40 ? 'Tu sembles fatigué : ce sera une courte mission, à ton rythme.' : 'Jàmm rekk ! On peut travailler ensemble.'), payMultiplier: condition.payMultiplier, durationMultiplier: condition.durationMultiplier };
}
