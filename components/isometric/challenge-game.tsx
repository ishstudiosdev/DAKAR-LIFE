'use client';
import { useEffect, useRef, useState } from 'react';
import { CHALLENGES, REWARD_BANDS, challengeRewards, challengeDuration, challengePrompts, type Difficulty, type GameInput } from '@/lib/cultural-challenges';
import { useProgression } from '../progression-provider';
import { useGame, money } from '../game-provider';
import { coin } from '@/lib/sound';
import { useGameDialog } from '../use-game-dialog';
import { recordActivity } from '@/lib/dakar-journey';
const padColors = ['#ed946d', '#72d5c2', '#c9a0e9', '#efcc69'];
export function ChallengeGame({ challengeId, onClose }: {
    challengeId: string;
    onClose: () => void;
}) {
    const progression = useProgression(), { player, update } = useGame(), challenge = CHALLENGES.find(c => c.id === challengeId)!;
    const dialog = useGameDialog(() => { void leave(); });
    const [difficulty, setDifficulty] = useState<Difficulty>(1), [elapsed, setElapsed] = useState(0), [playing, setPlaying] = useState(false), [ended, setEnded] = useState(false), [feedback, setFeedback] = useState(''), [pressed, setPressed] = useState(-1);
    const start = useRef(0), hits = useRef<GameInput[]>([]), finished = useRef(false), runRef = useRef(progression.account?.run);
    const run = playing ? runRef.current : null, prompts = run ? challengePrompts(run.seed, run.difficulty) : [], duration = challengeDuration(run?.difficulty ?? difficulty);
    const active = prompts.find(p => elapsed <= p.at + 650) ?? prompts.at(-1), preview = active && elapsed < active.at - 900;
    const record = (lane: number) => { if (!playing || finished.current)
        return; const at = performance.now() - start.current; if (at > duration)
        return; if (hits.current.length && at - hits.current.at(-1)!.at < 70)
        return; hits.current.push({ at: Math.round(at), lane }); setPressed(lane); setTimeout(() => setPressed(-1), 100); };
    const complete = async () => { if (finished.current || !runRef.current)
        return; finished.current = true; setPlaying(false); setFeedback('Le jury calcule ton résultat…'); const result = await progression.act({ action: 'finish', runId: runRef.current.id, inputs: hits.current }); if (result) {
        setEnded(true);
        if(result.lastResult&&result.lastResult.score>0)update(current=>recordActivity(current,challengeId,`challenge:${result.lastResult!.runId}`,Date.now()));
        setFeedback('');
        coin();
    }
    else
        setFeedback('Résultat en attente. Réessaie la validation.'); };
    useEffect(() => {
        if (!playing)
            return;
        let frame = 0, last = 0;
        const tick = (time: number) => { if (time - last >= 45) {
            last = time;
            const value = time - start.current;
            setElapsed(Math.min(duration, value));
            if (value >= duration) {
                void complete();
                return;
            }
        } frame = requestAnimationFrame(tick); };
        frame = requestAnimationFrame(tick);
        const key = (e: KeyboardEvent) => { if (e.repeat)
            return; const n = Number(e.key) - 1; if (n >= 0 && n < 4) {
            e.preventDefault();
            record(n);
        }
        else if (e.code === 'Space' && challenge.kind === 'timing') {
            e.preventDefault();
            record(0);
        } };
        window.addEventListener('keydown', key);
        return () => { cancelAnimationFrame(frame); window.removeEventListener('keydown', key); };
        // The running challenge owns the loop; mutable input refs avoid stale event handlers.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [playing]);
    const begin = async () => { const needs = { hunger: player.hunger, energy: player.energy, hygiene: player.hygiene, fun: player.fun, social: player.social }; const state = await progression.act({ action: 'start', challengeId, difficulty, name: player.username, needs }); if (!state?.run)
        return; runRef.current = state.run; hits.current = []; finished.current = false; setEnded(false); setFeedback(''); setElapsed(0); start.current = performance.now(); setPlaying(true); };
    const leave = async () => { if (runRef.current && !ended)
        await progression.act({ action: 'cancel', runId: runRef.current.id }); onClose(); };
    const result = progression.account?.lastResult;
    const rewards = challengeRewards(challenge,difficulty,1000);
    return <div ref={dialog} className="absolute inset-0 z-[80] flex items-center justify-center bg-[#122c2b]/95 p-3 sm:p-6" role="dialog" aria-modal="true" aria-label={challenge.title}>
    <section className="relative max-h-full w-full max-w-3xl overflow-y-auto rounded-[28px] border border-[#d8c28c]/30 bg-[#193c3b] p-5 text-[#fff4dc] sm:p-8">
      <button autoFocus aria-label="Quitter le défi" onClick={leave} className="absolute right-4 top-4 grid size-11 place-items-center rounded-full bg-white/10">×</button>
      <p className="pr-12 text-xs font-bold uppercase tracking-[.2em] text-[#7edbc4]">Dakar • {challenge.kind === 'rhythm' ? 'Le rythme du quartier' : challenge.kind === 'timing' ? 'Le geste juste' : challenge.kind === 'sequence' ? 'Mémoire et savoir-faire' : 'Le coup de feu'}</p>
      <h2 className="mt-3 pr-8 text-2xl font-bold sm:text-4xl">{challenge.title}</h2>
      {!playing&&!ended&&<p data-testid="activity-reward-preview" className="mt-3 rounded-xl border border-[#7edbc4]/25 bg-[#102b2b] p-3 text-xs leading-relaxed text-[#a8e9d7]"><b>{REWARD_BANDS[challenge.rewardBand].label}</b><span className="mt-1 block">Score parfait : {money(rewards.money)} · {rewards.xp} XP · {rewards.status} statut · {rewards.credits} éclats · {rewards.mastery} maîtrise</span><span className="mt-1 block text-white/50">Avant les effets de tes besoins et de ton équipement. La difficulté augmente les gains.</span></p>}
      {!playing && !ended && <><p className="mt-4 max-w-xl text-sm leading-relaxed text-white/75">{challenge.brief}</p><p className="mt-2 text-xs text-[#e5c879]">Score sur 1 000 · argent, XP, statut et éclats · les difficultés élevées rapportent davantage.</p><div className="mt-6 grid grid-cols-3 gap-2">{([1, 2, 3] as Difficulty[]).map(d => <button key={d} aria-pressed={difficulty === d} onClick={() => setDifficulty(d)} className={`min-h-16 rounded-2xl border px-2 py-3 text-sm ${difficulty === d ? 'border-[#e7c66a] bg-[#e7c66a] text-[#173632]' : 'border-white/20'}`}><b className="block">{['Découverte', 'Confirmé', 'Expert'][d - 1]}</b><span className="text-xs">{challengeDuration(d) / 1000} s · récompenses ×{d}</span></button>)}</div><button disabled={progression.busy} onClick={begin} className="mt-5 min-h-12 w-full rounded-xl bg-[#7edbc4] px-4 font-bold text-[#153b34] disabled:opacity-50">Jouer le défi</button></>}
      {playing && <><div className="mt-5 flex items-center justify-between text-sm"><span>Manche {difficulty} · {hits.current.length} frappes</span><b className="tabular-nums">{Math.ceil((duration - elapsed) / 1000)} s</b></div><div className="mt-2 h-1 overflow-hidden rounded-full bg-white/10"><div className="h-full bg-[#7edbc4]" style={{ width: `${100 * elapsed / duration}%` }}/></div>
        <div className="relative mt-5 h-48 overflow-hidden rounded-2xl bg-[#102b2b] sm:h-64" aria-label="Aire de jeu">
          {challenge.kind === 'rhythm' ? <><div className="absolute inset-x-0 bottom-8 border-t-2 border-[#fff0c3]/70"/>{prompts.filter(p => p.at - elapsed < 2000 && p.at - elapsed > -300).map((p, i) => <div key={p.at} className="absolute size-8 rounded-full border-4 border-white/50" style={{ background: padColors[p.lane], left: `${12.5 + p.lane * 25}%`, bottom: 32 + (p.at - elapsed) / 12, transform: 'translateX(-50%)' }}/>)}</>
                : challenge.kind === 'timing' ? <><p className="mt-8 text-center text-sm text-white/60">Espace ou touche le bouton au centre de la zone.</p><div className="absolute inset-x-6 top-28 h-10 rounded-full bg-white/10"><div className="absolute inset-y-0 rounded-full bg-[#7edbc4]/35" style={{ left: `${50 - (run!.difficulty === 1 ? 16 : run!.difficulty === 2 ? 11 : 7)}%`, width: `${run!.difficulty === 1 ? 32 : run!.difficulty === 2 ? 22 : 14}%` }}/>{active && <div className="absolute -top-2 h-14 w-1 rounded-full bg-[#fff0c3]" style={{ left: `${50 + Math.sin((elapsed - active.at) / 600) * 45}%` }}/>}</div></>
                    : <div className="flex h-full flex-col items-center justify-center gap-3"><span className="text-sm text-white/60">{challenge.kind === 'sequence' ? (preview ? 'Mémorise ce symbole…' : 'À toi : retrouve son pad !') : 'Dans quelle caisse va cette commande ?'}</span><div className="grid size-24 place-items-center rounded-3xl text-5xl font-bold" style={{ background: active && (challenge.kind !== 'sequence' || preview) ? padColors[active.lane] : '#46645c', color: '#173632' }}>{active && (challenge.kind !== 'sequence' || preview) ? ['●', '▲', '◆', '■'][active.lane] : '?'}</div><span className="text-xs text-white/60">{active ? Math.max(0, Math.ceil((active.at - elapsed) / 1000)) : 0} s avant le geste</span></div>}
        </div><div className={`mt-4 grid gap-2 ${challenge.kind === 'timing' ? 'grid-cols-1' : 'grid-cols-4'}`}>{(challenge.kind === 'timing' ? [0] : [0, 1, 2, 3]).map(lane => <button key={lane} onPointerDown={e => { e.preventDefault(); record(lane); }} className="min-h-16 touch-manipulation select-none rounded-2xl border-2 border-white/20 px-1 py-3 text-sm font-bold text-[#153832] active:scale-95 sm:min-h-20" style={{ background: padColors[lane], transform: pressed === lane ? 'scale(.94)' : undefined }}>{challenge.kind === 'timing' ? 'Maintenant !' : <>{['●', '▲', '◆', '■'][lane]}<span className="mt-1 block text-[10px] sm:text-xs">{lane + 1} · {challenge.lanes[lane]}</span></>}</button>)}</div></>}
      {ended && result && <div className="mt-6"><p className="text-sm text-[#7edbc4]">{result.score >= 900 ? 'Maîtrise du quartier' : result.score >= 600 ? 'Belle performance' : 'Chaque essai fait progresser'}</p><p className="mt-2 text-6xl font-bold tabular-nums">{result.score}<span className="text-xl text-white/50"> / 1 000</span></p><p className="mt-3 text-sm">Précision {result.accuracy} % · meilleure série {result.combo}</p><div className="mt-5 grid grid-cols-2 gap-3 sm:grid-cols-4">{[[money(result.money), 'gagnés'], [`${result.xp} XP`, 'expérience'], [`${result.status}`, 'statut'], [`${result.credits} ✦`, 'éclats']].map(([value, label]) => <div key={label} className="rounded-xl bg-white/5 p-3"><b className="block text-lg text-[#f0d68a]">{value}</b><span className="text-xs text-white/60">{label}</span></div>)}</div><p className="mt-4 text-sm text-[#7edbc4]">+{result.mastery} maîtrise{result.award ? ` · ${result.award}` : ''}</p><button onClick={leave} className="mt-6 min-h-12 w-full rounded-xl bg-[#e7c66a] font-bold text-[#173632]">Retour au quartier</button></div>}
      {!playing && !ended && progression.account?.run && !feedback && <button disabled={progression.busy} onClick={() => progression.act({ action: 'cancel', runId: progression.account!.run!.id })} className="mt-3 min-h-11 underline">Abandonner la manche précédente</button>}
      {(feedback || progression.error) && <p role="status" className="mt-4 rounded-xl bg-white/10 p-3 text-sm text-[#f3d69b]">{feedback || progression.error}</p>}
      {!playing && !ended && feedback && <button onClick={() => { finished.current = false; void complete(); }} className="mt-3 min-h-11 underline">Réessayer la validation</button>}
      <p className="mt-4 text-[11px] text-white/45">Le classement compare les scores bruts par difficulté. Le luxe améliore les gains, pas le score. Quitter une manche ne donne aucune récompense.</p>
    </section>
  </div>;
}
