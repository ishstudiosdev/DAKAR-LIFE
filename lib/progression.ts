import { CHALLENGES, challengeDuration, challengeRewards, scoreChallenge, type Difficulty, type GameInput } from './cultural-challenges';
import { luxuryItem, luxuryBonuses, prestigePrice, type LuxuryLoadout } from './luxury';
import { npcBusiness, npcReaction } from './npc-business';
import type { Needs } from './needs-decay';
export type Run = {
    id: string;
    challengeId: string;
    difficulty: Difficulty;
    seed: number;
    started: number;
    needs: Needs;
    bonuses: ReturnType<typeof luxuryBonuses>;
};
export type Progression = {
    version: number;
    name: string;
    credits: number;
    mastery: number;
    masteryEarned: number;
    cash: number;
    inventory: string[];
    equipped: LuxuryLoadout;
    needs: Needs;
    updated: number;
    careAt: number;
    lastRun: number;
    run: Run | null;
    best: Record<string, number>;
    totals: {
        money: number;
        xp: number;
        status: number;
    };
    awards: string[];
    lastResult?: RunResult;
};
export type RunResult = {
    runId: string;
    challengeId: string;
    difficulty: Difficulty;
    score: number;
    accuracy: number;
    combo: number;
    credits: number;
    mastery: number;
    money: number;
    xp: number;
    status: number;
    at: number;
    award?: string;
};
export type RankedScore = RunResult & {
    owner: string;
    name: string;
};
export function newProgression(now: number): Progression { return { version: 0, name: 'Dakarois', credits: 0, mastery: 0, masteryEarned: 0, cash: 50000, inventory: [], equipped: {}, needs: { hunger: 88, energy: 88, hygiene: 88, fun: 80, social: 80 }, updated: now, careAt: 0, lastRun: 0, run: null, best: {}, totals: { money: 0, xp: 0, status: 0 }, awards: [] }; }
export function refreshedProgression(state: Progression, now: number) {
    const ticks = Math.max(0, Math.min(10, Math.floor((now - state.updated) / 180000)));
    if (ticks) {
        for (const key of Object.keys(state.needs) as (keyof Needs)[])
            state.needs[key] = Math.max(0, state.needs[key] - ticks * 3);
        state.updated = now;
    }
    if (state.run && now - state.run.started > 180000)
        state.run = null;
    return state;
}
export type ProgressionCommand = {
    action: string;
    name?: string;
    challengeId?: string;
    difficulty?: Difficulty;
    inputs?: GameInput[];
    runId?: string;
    itemId?: string;
    method?: 'credits' | 'mastery' | 'mixed';
    masteryToSpend?: number;
    placeId?: string;
    productId?: string;
    care?: keyof Needs;
    needs?: Partial<Needs>;
};
/** Mutates only a transaction-owned state. Prices, scores and rewards come from shared rules. */
export function applyProgression(state: Progression, command: ProgressionCommand, now: number, newId: () => string, seed: () => number): RankedScore | undefined {
    refreshedProgression(state, now);
    state.masteryEarned ??= state.mastery;
    if (command.needs && ['start', 'care', 'product'].includes(command.action))
        for (const key of Object.keys(state.needs) as (keyof Needs)[]) {
            const value = command.needs[key];
            if (typeof value === 'number' && Number.isFinite(value))
                state.needs[key] = Math.max(0, Math.min(state.needs[key], value));
        }
    if (command.name)
        state.name = command.name.replace(/[<>\x00-\x1f]/g, '').trim().slice(0, 28) || 'Dakarois';
    if (command.action === 'profile')
        return;
    if (command.action === 'start') {
        if (state.run)
            throw Error('Termine ou quitte la manche en cours.');
        if (now - state.lastRun < 8000)
            throw Error('Reprends ton souffle quelques secondes.');
        const challenge = CHALLENGES.find(c => c.id === command.challengeId);
        if (!challenge || ![1, 2, 3].includes(command.difficulty ?? 0))
            throw Error('Défi inconnu.');
        // Client needs may worsen the snapshot, never increase authoritative needs.
        if (command.needs)
            for (const key of Object.keys(state.needs) as (keyof Needs)[]) {
                const value = command.needs[key];
                if (typeof value === 'number' && Number.isFinite(value))
                    state.needs[key] = Math.max(0, Math.min(state.needs[key], value));
            }
        const reaction = npcReaction(state.needs);
        if (!reaction.allowed)
            throw Error(reaction.reason!);
        state.run = { id: newId(), challengeId: challenge.id, difficulty: command.difficulty!, seed: seed(), started: now, needs: { ...state.needs }, bonuses: luxuryBonuses(state.equipped) };
        return;
    }
    if (command.action === 'cancel') {
        if (!command.runId || state.run?.id === command.runId)
            state.run = null;
        return;
    }
    if (command.action === 'finish') {
        if (state.lastResult?.runId === command.runId)
            return;
        const run = state.run;
        if (!run || run.id !== command.runId)
            throw Error('Manche expirée ou déjà terminée.');
        if (now - run.started < challengeDuration(run.difficulty) - 200)
            throw Error('La manche n’est pas terminée.');
        if (now - run.started > 180000)
            throw Error('Manche expirée.');
        const game = CHALLENGES.find(c => c.id === run.challengeId)!, score = scoreChallenge(game.kind, run.seed, run.difficulty, command.inputs ?? []);
        const difficulty = run.difficulty, reaction = npcReaction(run.needs), bonus = run.bonuses;
        const base = challengeRewards(game,difficulty,score.score), {credits,mastery}=base;
        const money = Math.round(base.money * reaction.payMultiplier * bonus.pay);
        const xp = Math.round(base.xp * bonus.xp * (Math.min(run.needs.fun, run.needs.social) < 20 ? .7 : 1));
        const status = Math.round(base.status * bonus.status);
        const result: RunResult = { runId: run.id, challengeId: run.challengeId, difficulty, score: score.score, accuracy: score.accuracy, combo: score.bestCombo, credits, mastery, money, xp, status, at: now };
        state.credits += credits;
        state.mastery += mastery;
        state.masteryEarned += mastery;
        state.cash += money;
        state.totals.money += money;
        state.totals.xp += xp;
        state.totals.status += status;
        const key = run.challengeId + ':' + difficulty;
        state.best[key] = Math.max(state.best[key] ?? 0, score.score);
        if (difficulty === 3 && score.score >= 900) {
            const awardKey = 'master:' + run.challengeId;
            if (!state.awards.includes(awardKey)) {
                state.awards.push(awardKey);
                state.credits += 20;
                result.credits += 20;
                result.award = 'Première maîtrise : +20 éclats';
            }
        }
        // Mastery awards give actual luxury items, not merely another grind currency.
        for (const [threshold, id] of [[60, 'aura-sabar'], [120, 'companion-teranga'], [240, 'mansion-corniche']] as const) {
            const award = 'milestone:' + id;
            if (state.masteryEarned >= threshold && !state.awards.includes(award)) {
                state.awards.push(award);
                if (!state.inventory.includes(id)) {
                    state.inventory.push(id);
                    result.award = `Récompense de maîtrise : ${luxuryItem(id)!.name}`;
                }
            }
        }
        state.needs.energy = Math.max(0, state.needs.energy - Math.ceil((5 + difficulty * 2) * bonus.fatigue));
        state.needs.hunger = Math.max(0, state.needs.hunger - 5);
        state.needs.hygiene = Math.max(0, state.needs.hygiene - 3);
        state.needs.fun = Math.min(100, state.needs.fun + 5);
        state.needs.social = Math.min(100, state.needs.social + 3);
        state.run = null;
        state.lastRun = now;
        state.lastResult = result;
        return { ...result, owner: '', name: state.name };
    }
    if (command.action === 'buy' || command.action === 'equip') {
        const item = luxuryItem(command.itemId ?? '');
        if (!item)
            throw Error('Objet inconnu.');
        if (!state.inventory.includes(item.id)) {
            if (command.action === 'equip')
                throw Error('Cet objet ne t’appartient pas.');
            if (item.model && state.inventory.some(id => luxuryItem(id)?.model === item.model))
                throw Error('Tu possèdes déjà ce modèle.');
            if (command.method !== undefined && !['credits', 'mastery', 'mixed'].includes(command.method))
                throw Error('Mode d’acquisition inconnu.');
            const mastery = command.method === 'mixed' ? command.masteryToSpend : command.method === 'mastery' ? item.mastery : 0;
            if (mastery === undefined) throw Error('Choisis le montant de maîtrise.');
            const cost = prestigePrice(item, mastery);
            if (state.mastery < cost.mastery) throw Error('Pas assez de points de maîtrise.');
            if (state.credits < cost.credits) throw Error('Pas assez d’éclats. Joue un défi ou recharge ton solde.');
            state.mastery -= cost.mastery;
            state.credits -= cost.credits;
            state.inventory.push(item.id);
        }
        state.equipped[item.kind] = item.id;
        return;
    }
    if (command.action === 'unequip') {
        const item = luxuryItem(command.itemId ?? '');
        if (item && state.equipped[item.kind] === item.id)
            delete state.equipped[item.kind];
        return;
    }
    if (command.action === 'care') {
        if (now - state.careAt < 8000)
            throw Error('Laisse le temps au soin d’agir.');
        if (!['hunger', 'energy', 'hygiene', 'fun', 'social'].includes(command.care ?? ''))
            throw Error('Soin inconnu.');
        const key = command.care!;
        state.needs[key] = Math.min(100, state.needs[key] + Math.round(35 * luxuryBonuses(state.equipped).recovery));
        state.careAt = now;
        return;
    }
    if (command.action === 'product') {
        const product = npcBusiness(command.placeId ?? '')?.products.find(p => p.id === command.productId);
        if (!product)
            throw Error('Produit indisponible.');
        if (state.cash < product.price)
            throw Error('Pas assez de VCFA pour cette commande.');
        if (now - state.careAt < 3000)
            throw Error('Ta commande est en préparation.');
        state.cash -= product.price;
        state.totals.money -= product.price;
        state.careAt = now;
        for (const [key, gain] of Object.entries(product.gain))
            state.needs[key as keyof Needs] = Math.min(100, state.needs[key as keyof Needs] + gain!);
        return;
    }
    throw Error('Action inconnue.');
}
export function publicProgression(state: Progression) { return state; }
export function purchasePack(state: Progression, credits: number, vcfa: number) { state.credits += credits; state.cash += vcfa; state.totals.money += vcfa; }
export function leaderboardRows(rows: RankedScore[], challengeId?: string, difficulty?: number) {
    const best = new Map<string, RankedScore>();
    for (const row of rows) {
        if (challengeId && row.challengeId !== challengeId || difficulty && row.difficulty !== difficulty)
            continue;
        const previous = best.get(row.owner);
        if (!previous || row.score > previous.score || row.score === previous.score && row.at < previous.at)
            best.set(row.owner, row);
    }
    return [...best.values()].sort((a, b) => b.score - a.score || a.at - b.at).slice(0, 50);
}
