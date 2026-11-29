'use client';
import { NeighborhoodJobs } from "../neighborhood-jobs";
import { isCounter } from "@/lib/neighborhood-work";
import { npcBusiness, npcReaction } from '@/lib/npc-business';
import { useProgression } from '../progression-provider';
import { useGame, money } from '../game-provider';
import type { Needs } from '@/lib/needs-decay';
export function NpcBusinessPanel({ placeId, onChallenge, onLuxury }: {
    placeId: string;
    onChallenge: (id: string) => void;
    onLuxury: () => void;
}) {
    const business = npcBusiness(placeId), progression = useProgression(), { player, notify } = useGame();
    if (!business)
        return null;
    const needs = progression.account ? Object.fromEntries(Object.keys(progression.account.needs).map(key => [key, Math.min(progression.account!.needs[key as keyof Needs], player[key as keyof Needs])])) as Needs : player, reaction = npcReaction(needs);
    return <section aria-label={`Parler avec ${business.name}`} className="mt-4 rounded-2xl border border-[#77d7bd]/30 bg-[#153b38] p-4">
    <p className="text-xs uppercase tracking-[.12em] text-[#7edbc4]">{business.name} · propriétaire</p>{isCounter(placeId) ? <NeighborhoodJobs key={placeId} at={placeId} /> : <p className="mt-2 text-sm leading-relaxed">« {business.greeting} »</p>}<p className="mt-3 text-xs leading-relaxed text-[#eacb83]">{reaction.message}</p>
    <button onClick={() => onChallenge(placeId)} disabled={!reaction.allowed || progression.busy} className="mt-3 min-h-12 w-full rounded-xl bg-[#e7c66a] px-3 text-left font-bold text-[#193b35] disabled:opacity-50">Travailler : jouer le défi<span className="block text-xs font-normal">Score, VCFA, XP, statut et éclats</span></button>
    <div className="mt-3 space-y-2">{business.products.map(product => <button key={product.id} disabled={progression.busy || player.balance < product.price} onClick={async () => { if (await progression.act({ action: 'product', placeId, productId: product.id, needs: { hunger: player.hunger, energy: player.energy, hygiene: player.hygiene, fun: player.fun, social: player.social } }))
        notify(`${business.name} : ${product.name}, jërejëf !`); }} className="min-h-11 w-full rounded-xl border border-white/15 px-3 py-2 text-left text-sm disabled:opacity-50">{product.name}<span className="float-right text-[#e7c66a]">{money(product.price)}</span></button>)}</div>
    {['car', 'fashion', 'furniture', 'tech-campus', 'tour-diallo'].includes(placeId) && <button onClick={onLuxury} className="mt-3 min-h-11 w-full rounded-xl border border-[#d3ab5c]/50 text-sm text-[#f0d68a]">Découvrir la collection prestige →</button>}
    {progression.error && <p role="status" className="mt-2 text-xs text-[#f0c59e]">{progression.error}</p>}
  </section>;
}
