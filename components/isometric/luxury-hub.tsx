'use client';
import { useEffect, useRef, useState } from 'react';
import Link from 'next/link';
import { LUXURY, luxuryItem, luxuryBonuses, prestigePrice, type LuxuryItem, type LuxuryKind } from '@/lib/luxury';
import { CHALLENGES, REWARD_BANDS, challengeRewards, type Difficulty } from '@/lib/cultural-challenges';
import { useProgression } from '../progression-provider';
import { useGame } from '../game-provider';
import { useGameDialog } from '../use-game-dialog';
import { ChallengeGame } from './challenge-game';
const practice = CHALLENGES.find(c => c.id === 'sandaga-market')!;
const practiceReward = challengeRewards(practice, 2, 800).mastery;
const tabs: [
    LuxuryKind,
    string
][] = [['mansion', 'Demeures'], ['aura', 'Auras'], ['companion', 'Compagnons'], ['car', 'Voitures'], ['boubou', 'Boubous']];
export function LuxuryArt({ item }: {
    item: LuxuryItem;
}) {
    return <svg viewBox="0 0 240 150" role="img" aria-label={item.name} className="h-full w-full"><ellipse cx="120" cy="126" rx="80" ry="13" fill="#061f20" opacity=".25"/>
    {item.kind === 'mansion' ? <>{Array.from({ length: item.floors ?? 2 }, (_, i) => <g key={i} transform={`translate(0 ${-i * 31})`}><path d="M45 104 132 72 202 96 116 128Z" fill={item.color}/><path d="M45 77 116 100 116 128 45 104Z" fill="#f5e8c9"/><path d="M116 100 202 69 202 96 116 128Z" fill="#cdbf9e"/><path d="M45 77 132 45 202 69 116 100Z" fill={item.color}/>{[0, 1, 2].map(j => <path key={j} d={`M${124 + j * 23} ${100 - j * 8}v17l15-5v-17Z`} fill="#408d9b"/>)}</g>)}<path d="m36 107 80 26 95-36v7l-94 34-81-26Z" fill="#e9c56b"/></>
            : item.kind === 'aura' ? <><ellipse cx="120" cy="116" rx="61" ry="18" fill="none" stroke={item.color} strokeWidth="5"/><ellipse cx="120" cy="84" rx="68" ry="33" fill="none" stroke={item.color} strokeWidth="2" opacity=".7"/><circle cx="120" cy="46" r="16" fill="#f0dbb5"/><path d="M99 71q21-17 42 0l8 39h-58Z" fill="#d6e9df"/>{[0, 1, 2, 3, 4, 5].map(i => <circle key={i} cx={120 + Math.cos(i) * 65} cy={80 + Math.sin(i) * 34} r="4" fill={item.color}/>)}<path d="m99 27 4-13 10 8 7-15 7 15 10-8 4 13Z" fill={item.color}/></>
                : item.kind === 'companion' ? <><path d="m54 67 40 20 26-12 27 12 39-20-34-15-32 11-31-11Z" fill={item.color}/><ellipse cx="120" cy="79" rx="29" ry="19" fill="#dbece3"/><path d="M99 83q21 18 42 0v13q-21 15-42 0Z" fill={item.color}/><circle cx="120" cy="79" r="10" fill="#214e59"/><circle cx="120" cy="79" r="5" fill="#72e3d4"/>{[62, 178].map(x => <g key={x}><ellipse cx={x} cy="62" rx="28" ry="9" fill="none" stroke="#78d9cc" strokeWidth="4"/><path d={`M${x} 57v10`} stroke="#f1e1b9" strokeWidth="3"/></g>)}</>
                    : item.kind === 'car' ? <><path d="m38 96 18-30 62-22 39 15 45 37-7 23-39 10-111-19Z" fill={item.color}/><path d="m71 70 48-17 32 12 17 22-53 13Z" fill="#315b6a"/><path d="m39 96 76 17 80-25" fill="none" stroke="#f3e4bf" strokeWidth="3"/>{[65, 167].map(x => <g key={x}><circle cx={x} cy="110" r="15" fill="#223938"/><circle cx={x} cy="110" r="8" fill="#d3e1d9"/></g>)}</>
                        : <><circle cx="120" cy="27" r="13" fill="#ac714b"/><path d="m103 43-38 20-13 38 25 9 8-17-7 45h84l-7-45 8 17 25-9-13-38-38-20q-17 15-34 0Z" fill={item.color} stroke="#b59654" strokeWidth="2"/><path d="M112 49v25l8 9 8-9V49m-8 37 11 15-11 15-11-15Z" fill="none" stroke="#e7c777" strokeWidth="3"/></>}
  </svg>;
}
export function LuxuryHub({ onClose, initialView = 'collection', initialItemId = '' }: {
    onClose: () => void;
    initialItemId?: string;
    initialView?: 'collection' | 'challenges' | 'board';
}) {
    const initialItem = luxuryItem(initialItemId) ?? luxuryItem('mansion-corniche')!;
    const progression = useProgression(), { player } = useGame(), [view, setView] = useState<'collection' | 'challenges' | 'board'>(initialView), [kind, setKind] = useState<LuxuryKind>(initialItem.kind), [selected, setSelected] = useState(initialItem.id), [boardChallenge, setBoardChallenge] = useState('dance-school'), [difficulty, setDifficulty] = useState(3), [rows, setRows] = useState<Awaited<ReturnType<typeof progression.board>>>([]), [boardError, setBoardError] = useState('');
    const account = progression.account, item = LUXURY.find(i => i.id === selected)!, bonus = luxuryBonuses(account?.equipped);
    const [challenge, setChallenge] = useState<{id: string; difficulty: Difficulty} | null>(null);
    const detail = useRef<HTMLElement>(null);
    const returnToItem = useRef(Boolean(initialItemId));
    const dialog = useGameDialog(onClose, !challenge);
    useEffect(() => {
        if (challenge || !returnToItem.current || !detail.current) return;
        returnToItem.current = false;
        if (window.matchMedia('(max-width: 1023px)').matches) detail.current.scrollIntoView({block: 'start'});
    }, [challenge]);
    function selectItem(id: string) {
        setSelected(id);
        if (window.matchMedia('(max-width: 1023px)').matches) detail.current?.scrollIntoView({block: 'start'});
    }
    const cost = prestigePrice(item, Math.min(item.mastery, account?.mastery ?? 0));
    const rounds = Math.ceil((item.mastery - cost.mastery) / practiceReward);
    const otherEdition = item.model && account?.inventory.map(luxuryItem).find(other => other && other.model === item.model && other.id !== item.id);
    const missing = Math.max(0, cost.credits - (account?.credits ?? 0));
    useEffect(() => { if (view !== 'board')
        return; let stopped = false; setRows([]); setBoardError(''); progression.board(boardChallenge, difficulty).then(r => { if (!stopped)
        setRows(r); }).catch(e => { if (!stopped)
        setBoardError(e.message); }); return () => { stopped = true; }; }, [view, boardChallenge, difficulty]);
    const owned = account?.inventory.includes(item.id), equipped = account?.equipped[item.kind] === item.id;
    if (challenge) return <ChallengeGame challengeId={challenge.id} initialDifficulty={challenge.difficulty} returnLabel={view === 'collection' ? 'Retour à la collection' : view === 'board' ? 'Retour au classement' : 'Retour aux défis'} onClose={() => setChallenge(null)} />;
    return <div ref={dialog} className="absolute inset-0 z-[70] bg-[#102b2b]/95 p-3 text-[#fff4dc] sm:p-6" role="dialog" aria-modal="true" aria-label="La belle vie à Dakar"><section className="relative mx-auto flex h-full max-w-6xl flex-col overflow-hidden rounded-[28px] border border-[#d5ba72]/30 bg-[#193b38]">
    <header className="shrink-0 border-b border-white/10 px-5 py-4 sm:px-7"><button autoFocus aria-label="Fermer la belle vie" onClick={onClose} className="absolute right-4 top-4 grid size-11 place-items-center rounded-full bg-white/10">×</button><p className="text-xs uppercase tracking-[.2em] text-[#7ddac3]">Ta réputation. Ton style. Ton Dakar.</p><div className="mt-2 flex flex-wrap items-end justify-between gap-3 pr-12"><h2 className="text-2xl font-bold sm:text-4xl">La belle vie</h2><p className="text-sm"><b className="text-[#efd184]">✦ {account?.credits ?? 0} éclats</b><span className="ml-4 text-white/60">{account?.mastery ?? 0} maîtrise</span></p></div><nav className="mt-4 flex gap-2" aria-label="Progression">{[['collection', 'Collection'], ['challenges', 'Défis de Dakar'], ['board', 'Classements']].map(([id, label]) => <button key={id} aria-pressed={view === id} onClick={() => setView(id as typeof view)} className={`min-h-11 rounded-xl px-3 text-sm font-bold ${view === id ? 'bg-[#e7c66a] text-[#173632]' : 'bg-white/5 text-white/70'}`}>{label}</button>)}</nav></header>
    <div className="min-h-0 flex-1 overflow-y-auto p-5 sm:p-7">
      {progression.error && <p role="status" className="mb-4 rounded-xl bg-[#b85e3a]/20 p-3 text-sm text-[#f2cca4]">{progression.error}<button onClick={progression.refresh} className="ml-3 underline">Réessayer</button></p>}
      {view === 'collection' ? <><div className="mb-5 flex flex-wrap gap-2">{tabs.map(([id, label]) => <button key={id} onClick={() => { setKind(id); setSelected(LUXURY.find(i => i.kind === id)!.id); }} aria-pressed={kind === id} className={`min-h-11 rounded-full border px-4 text-sm ${kind === id ? 'border-[#7ddac3] text-[#7ddac3]' : 'border-white/15 text-white/65'}`}>{label}</button>)}</div><div className="grid gap-5 lg:grid-cols-[1fr_340px]"><div className="grid content-start grid-cols-2 gap-3 md:grid-cols-3">{LUXURY.filter(i => i.kind === kind).map(i => <button key={i.id} onClick={() => selectItem(i.id)} aria-pressed={selected === i.id} className={`overflow-hidden rounded-2xl border p-3 text-left ${selected === i.id ? 'border-[#edce7c] bg-[#edce7c]/10' : 'border-white/10 bg-white/[.03]'}`}><div className="h-24 sm:h-32"><LuxuryArt item={i}/></div><p className="text-[10px] uppercase tracking-wider text-[#eed28c]">{account?.inventory.includes(i.id) ? 'Dans ta collection' : 'Prestige'}</p><b className="mt-1 block text-sm">{i.name}</b><p className="mt-2 text-xs text-white/60">✦ {i.credits} · ou {i.mastery} maîtrise</p></button>)}</div><aside ref={detail} className="self-start rounded-2xl bg-[#102c2b] p-5 lg:sticky lg:top-0"><div className="h-40"><LuxuryArt item={item}/></div><h3 className="text-xl font-bold">{item.name}</h3><p className="mt-3 text-sm leading-relaxed text-white/65">{item.description}</p><p className="mt-4 rounded-xl border border-[#7ddac3]/20 bg-[#7ddac3]/5 p-3 text-sm leading-relaxed text-[#91e7d0]">{item.perks}</p>
      {owned ? <>
        <button disabled={progression.busy || equipped} onClick={() => progression.act({action: 'equip', itemId: item.id})} className="mt-5 min-h-12 w-full rounded-xl bg-[#edce7c] font-bold text-[#193b35] disabled:opacity-45">{equipped ? 'Équipé' : 'Équiper'}</button>
        {equipped && <button disabled={progression.busy} onClick={() => progression.act({action: 'unequip', itemId: item.id})} className="min-h-11 w-full underline">Ranger cet objet</button>}
      </> : otherEdition ? <p className="mt-4 text-sm text-[#edce7c]">Tu possèdes déjà {otherEdition.name}. La collection accepte une seule édition de ce modèle.</p> : <>
        <div className="mt-5 flex items-baseline justify-between gap-2"><b>Gagner en jouant</b><span className="text-sm tabular-nums">{cost.mastery} / {item.mastery}</span></div>
        <progress aria-label="Maîtrise disponible pour cet objet" value={cost.mastery} max={item.mastery} className="mt-2 h-2 w-full accent-[#7ddac3]" />
        {rounds > 0 && <>
          <p className="mt-2 text-sm text-white/75">À Sandaga, un score de 800/1 000 en difficulté Confirmé rapporte {practiceReward} maîtrise. Encore {rounds} {rounds === 1 ? 'manche' : 'manches'} à ce score pour obtenir cet objet avec la maîtrise seule.</p>
          <button onClick={() => { returnToItem.current = true; setChallenge({id: practice.id, difficulty: 2}); }} className="mt-3 min-h-11 w-full rounded-xl border border-[#7ddac3]/60 font-semibold text-[#a8e9d7]">Jouer à Sandaga</button>
        </>}
        {rounds === 0 && <button disabled={progression.busy || !account} onClick={() => progression.act({action: 'buy', itemId: item.id, method: 'mastery'})} className="mt-3 min-h-11 w-full rounded-xl bg-[#7ddac3] font-bold text-[#193b35]">Obtenir avec {item.mastery} maîtrise</button>}
        {cost.mastery > 0 && cost.credits > 0 && <>
          <button disabled={progression.busy || missing > 0} onClick={() => progression.act({action: 'buy', itemId: item.id, method: 'mixed', masteryToSpend: cost.mastery})} className="mt-3 min-h-11 w-full rounded-xl border border-[#edce7c]/60 px-2 text-sm text-[#edce7c] disabled:opacity-55">Utiliser {cost.mastery} maîtrise + {cost.credits} éclats</button>
          {missing > 0 && <p className="mt-1 text-xs text-white/65">Il manque {missing} éclats pour combiner tes soldes.</p>}
        </>}
        <button disabled={progression.busy || !account || account.credits < item.credits} onClick={() => progression.act({action: 'buy', itemId: item.id, method: 'credits'})} className="mt-3 min-h-11 w-full rounded-xl border border-[#edce7c]/50 text-sm text-[#edce7c] disabled:opacity-55">Utiliser {item.credits} éclats seuls</button>
        <p className="mt-3 text-xs text-white/65">Les défis rapportent aussi des éclats. Tu peux compléter ton solde avec une recharge.</p>
        <Link href={`/topup?item=${encodeURIComponent(item.id)}`} className="mt-1 inline-flex min-h-11 items-center text-sm text-[#edce7c] underline">Voir les tarifs en FCFA</Link>
      </>}</aside></div></>
            : view === 'challenges' ? <><p className="mb-4 text-sm leading-relaxed text-white/65">Mbalax, hip-hop Galsen, sabar, ceebu jën, sagnsé, lamb et créateurs du quartier. Chaque défi rapporte selon ton score et sa difficulté.</p><div className="mb-5 grid gap-2 sm:grid-cols-3">{[[60, 'Couronne Sabar'], [120, 'Drone Teranga'], [240, 'Villa Corniche']].map(([points, name]) => <div key={name} className="rounded-xl border border-[#d7b76a]/30 p-3"><b className="text-sm text-[#e9ce83]">{name}</b><p className="mt-1 text-xs text-white/65">Offert à {points} maîtrise cumulée</p></div>)}</div><div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">{CHALLENGES.map(c => <button key={c.id} onClick={() => setChallenge({id: c.id, difficulty: 1})} className="rounded-2xl border border-white/10 bg-white/[.03] p-4 text-left"><p className="text-[10px] uppercase tracking-wider" style={{ color: c.accent }}>{c.kind === 'rhythm' ? 'Rythme' : c.kind === 'sequence' ? 'Mémoire' : c.kind === 'sort' ? 'Réflexes' : 'Précision'}</p><b className="mt-2 block text-base">{c.title}</b><p className="mt-2 text-xs text-[#a8e9d7]">{REWARD_BANDS[c.rewardBand].label} · {c.rewards.money.toLocaleString('fr-FR')} VCFA · {c.rewards.xp} XP · {c.rewards.status} statut</p><p className="mt-2 text-xs text-white/50">18–26 s · 3 difficultés · meilleur score {Math.max(...[1, 2, 3].map(d => account?.best[c.id + ':' + d] ?? 0))}/1 000</p></button>)}</div></>
                : <><div className="mb-5 flex flex-wrap gap-3"><label className="flex-1 text-xs text-white/60">Défi<select value={boardChallenge} onChange={e => setBoardChallenge(e.target.value)} className="mt-2 block min-h-11 w-full rounded-xl bg-[#102c2b] px-3 text-sm text-white">{CHALLENGES.map(c => <option key={c.id} value={c.id}>{c.title}</option>)}</select></label><label className="text-xs text-white/60">Difficulté<select value={difficulty} onChange={e => setDifficulty(Number(e.target.value))} className="mt-2 block min-h-11 rounded-xl bg-[#102c2b] px-3 text-sm text-white">{[1, 2, 3].map(d => <option key={d} value={d}>{['Découverte', 'Confirmé', 'Expert'][d - 1]}</option>)}</select></label></div><p className="mb-4 text-xs text-white/50">{progression.scope === 'local' ? 'Classement de ce serveur local' : 'Classement en ligne'} · un meilleur score par joueur · les achats ne modifient pas les points.</p>{boardError ? <p role="status">{boardError}</p> : rows.length ? <ol className="divide-y divide-white/10 rounded-2xl border border-white/10">{rows.map((r, i) => <li key={r.runId} className={`flex items-center gap-4 p-4 ${r.mine ? 'bg-[#e7c66a]/10' : ''}`}><b className="w-7 text-[#e7c66a]">{i + 1}</b><div className="flex-1"><b>{r.name}{r.mine ? ' · toi' : ''}</b><p className="mt-1 text-xs text-white/50">Précision {r.accuracy} % · série {r.combo}</p></div><b className="text-xl tabular-nums">{r.score}</b></li>)}</ol> : <div className="rounded-2xl border border-dashed border-white/20 p-8 text-center"><p>La scène est à toi.</p><p className="mt-2 text-sm text-white/60">Joue ce défi pour inscrire ton premier score.</p><button onClick={() => setChallenge({id: boardChallenge, difficulty: 1})} className="mt-5 min-h-11 rounded-xl bg-[#7ddac3] px-5 font-bold text-[#173632]">Jouer ce défi</button></div>}</>}
    </div><footer className="shrink-0 border-t border-white/10 p-4 text-xs text-white/65"><div className="flex flex-wrap justify-between gap-2"><span>{player.username} · revenus ×{bonus.pay.toFixed(2)} · XP ×{bonus.xp.toFixed(2)} · statut ×{bonus.status.toFixed(2)}</span><span>Récupération ×{bonus.recovery.toFixed(2)}</span></div><div className="mt-3 flex flex-wrap gap-2" aria-label="Récupération gratuite">{(['hunger', 'energy', 'hygiene', 'fun', 'social'] as const).map((key, i) => <button key={key} disabled={progression.busy} onClick={() => progression.act({ action: 'care', care: key, needs: { hunger: player.hunger, energy: player.energy, hygiene: player.hygiene, fun: player.fun, social: player.social } })} className="min-h-10 rounded-lg bg-white/5 px-3 text-xs disabled:opacity-40">{['Repas solidaire', 'Repos', 'Douche', 'Pause', 'Appeler un proche'][i]} · gratuit · {Math.round(account?.needs[key] ?? 0)}/100</button>)}</div></footer>
  </section></div>;
}
