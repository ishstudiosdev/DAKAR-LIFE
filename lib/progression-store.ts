// Server-only. The local adapter is explicitly isolated from authenticated live accounts.
import { mkdir, readFile, writeFile, rename, rmdir } from 'node:fs/promises';
import { join } from 'node:path';
import { randomUUID, randomInt } from 'node:crypto';
import { applyProgression, newProgression, purchasePack, leaderboardRows, type Progression, type ProgressionCommand, type RankedScore } from './progression';
import { getSupabaseAdmin } from './supabase-admin';
import { CREDIT_PACKS } from './luxury';
type Ledger = {
    version: 1;
    accounts: Record<string, Progression>;
    scores: RankedScore[];
    payments: Record<string, {
        owner: string;
        packId: string;
    }>;
};
export function localProgressionStore(directory: string) {
    const file = join(directory, 'progression-v1.json'), lock = join(directory, 'progression.lock');
    const read = async (): Promise<Ledger> => { try {
        const data = JSON.parse(await readFile(file, 'utf8'));
        if (data.version !== 1 || !data.accounts || !Array.isArray(data.scores) || !data.payments)
            throw Error('Registre invalide.');
        return data;
    }
    catch (e) {
        if ((e as NodeJS.ErrnoException).code === 'ENOENT')
            return { version: 1, accounts: {}, scores: [], payments: {} };
        throw e;
    } };
    async function transaction<T>(work: (ledger: Ledger) => T): Promise<T> {
        await mkdir(directory, { recursive: true });
        let acquired = false;
        for (let i = 0; i < 120; i++) {
            try {
                await mkdir(lock);
                acquired = true;
                break;
            }
            catch (e) {
                if (!['EEXIST', 'EPERM'].includes((e as NodeJS.ErrnoException).code ?? ''))
                    throw e;
                await new Promise(r => setTimeout(r, 20));
            }
        }
        if (!acquired)
            throw Error('Le serveur est occupé. Réessaie.');
        try {
            const ledger = await read(), result = work(ledger), temp = join(directory, `progression-${randomUUID()}.tmp`);
            await writeFile(temp, JSON.stringify(ledger), { flag: 'wx' });
            await rename(temp, file);
            return result;
        }
        finally {
            await rmdir(lock);
        }
    }
    return {
        async execute(owner: string, command: ProgressionCommand, now = Date.now()) {
            return transaction(ledger => { const state = ledger.accounts[owner] ?? newProgression(now), score = applyProgression(state, command, now, randomUUID, () => randomInt(0, 2147483647)); state.version++; ledger.accounts[owner] = state; if (score) {
                score.owner = owner;
                ledger.scores.push(score);
                ledger.scores = ledger.scores.slice(-10000);
            } return state; });
        },
        async board(challengeId?: string, difficulty?: number) { return leaderboardRows((await read()).scores, challengeId, difficulty); },
        async credit(owner: string, packId: string, receipt: string) { return transaction(ledger => { const pack = CREDIT_PACKS.find(p => p.id === packId); if (!pack)
            throw Error('Recharge inconnue.'); const prior = ledger.payments[receipt]; if (prior) {
            if (prior.owner !== owner || prior.packId !== packId)
                throw Error('Référence de paiement déjà utilisée.');
            return ledger.accounts[owner];
        } const state = ledger.accounts[owner] ?? newProgression(Date.now()); purchasePack(state, pack.credits, pack.vcfa); state.version++; ledger.accounts[owner] = state; ledger.payments[receipt] = { owner, packId }; return state; }); },
    };
}
const local = () => localProgressionStore(process.env.DAKARLIFE_DATA_DIR || join(process.cwd(), '.local-data'));
export async function executeProgression(owner: string, live: boolean, command: ProgressionCommand) {
    if (!live)
        return local().execute(owner, command);
    const admin = getSupabaseAdmin();
    if (!admin)
        throw Error('La progression en ligne n’est pas configurée.');
    for (let attempt = 0; attempt < 4; attempt++) {
        const { data, error } = await admin.from('progression_accounts').select('state,version').eq('player_id', owner).maybeSingle();
        if (error)
            throw Error('La base de progression doit être installée.');
        const state: Progression = data?.state ?? newProgression(Date.now()), version = data?.version ?? -1;
        const score = applyProgression(state, command, Date.now(), randomUUID, () => randomInt(0, 2147483647));
        state.version = version + 1;
        const result = await admin.rpc('commit_progression', { p_owner: owner, p_version: version, p_state: state, p_score: score ? { ...score, owner } : null });
        if (result.error)
            throw Error('Impossible d’enregistrer la progression.');
        if (result.data)
            return state;
    }
    throw Error('Une autre action est en cours. Réessaie.');
}
export async function progressionBoard(live: boolean, challengeId?: string, difficulty?: number) {
    if (!live)
        return local().board(challengeId, difficulty);
    const admin = getSupabaseAdmin();
    if (!admin)
        throw Error('Classement indisponible.');
    const { data, error } = await admin.rpc('progression_leaderboard', { p_challenge: challengeId ?? null, p_difficulty: difficulty ?? null });
    if (error)
        throw Error('Classement indisponible.');
    return leaderboardRows((data ?? []).map((r: {result: RankedScore; player_id: string}) => ({ ...r.result, owner: r.player_id })), challengeId, difficulty);
}
export async function creditProgression(owner: string, packId: string, receipt: string) {
    const admin = getSupabaseAdmin(), pack = CREDIT_PACKS.find(p => p.id === packId);
    if (!admin || !pack)
        throw Error('Recharge non configurée.');
    const { error } = await admin.rpc('credit_progression', { p_owner: owner, p_receipt: receipt, p_pack: pack.id, p_credits: pack.credits, p_vcfa: pack.vcfa, p_initial: newProgression(Date.now()) });
    if (error)
        throw Error('Crédit en attente.');
}
