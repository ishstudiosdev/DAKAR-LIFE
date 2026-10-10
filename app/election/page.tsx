"use client";
import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Shell } from "@/components/shell";
import { useGame } from "@/components/game-provider";
import { CheckCircle, Crown, Vote, UsersThree } from "@/components/icons";
import {
  Candidate,
  castVote,
  crownPresident,
  currentElectionMonth,
  ensureElection,
  fetchCandidates,
  fetchVoteCounts,
  hasVoted,
  registerCandidate,
  subscribeToElection,
} from "@/lib/multiplayer";

const CANDIDACY_COST = 50000;
const palette = ["#52b788", "#e8a045", "#e2574c", "#3ba8b8", "#c98761", "#d9a441"];

const demoInitial = [
  { id: 1, name: "Mame Diarra", party: "Dakar pour tous", votes: 1842, color: "#52b788" },
  { id: 2, name: "Ibra Fall", party: "Nouvel élan", votes: 1510, color: "#e8a045" },
  { id: 3, name: "Sokhna Ba", party: "And liggéey", votes: 986, color: "#ed5a4f" },
];

export default function Election() {
  const { player, update, spend, notify, supabaseId, isDemo } = useGame();
  const month = currentElectionMonth();

  const [demoCands, setDemoCands] = useState(demoInitial);
  const [demoVoted, setDemoVoted] = useState(false);

  const [candidates, setCandidates] = useState<Candidate[]>([]);
  const [votes, setVotes] = useState<Record<number, number>>({});
  const [voted, setVoted] = useState(false);
  const [registering, setRegistering] = useState(false);
  const [party, setParty] = useState("");
  const [justCrowned, setJustCrowned] = useState(false);

  const refresh = async () => {
    const [cands, tally, already] = await Promise.all([
      fetchCandidates(month),
      fetchVoteCounts(month),
      supabaseId ? hasVoted(month, supabaseId) : Promise.resolve(false),
    ]);
    setCandidates(cands);
    setVotes(tally);
    setVoted(already);
  };

  useEffect(() => {
    if (isDemo) return;
    let stopped = false;
    (async () => {
      await ensureElection(month);
      await closePreviousElection();
      if (!stopped) refresh();
    })();
    const unsubscribe = subscribeToElection(month, refresh);
    return () => {
      stopped = true;
      unsubscribe();
    };
  }, [isDemo, month, supabaseId]);

  const closePreviousElection = async () => {
    const d = new Date();
    d.setMonth(d.getMonth() - 1);
    const prevMonth = `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
    const [prevCands, prevTally] = await Promise.all([
      fetchCandidates(prevMonth),
      fetchVoteCounts(prevMonth),
    ]);
    if (!prevCands.length) return;
    const winner = [...prevCands].sort(
      (a, b) => (prevTally[b.id] ?? 0) - (prevTally[a.id] ?? 0),
    )[0];
    if (winner.player_id === supabaseId) {
      await crownPresident(prevMonth, winner.player_id);
      update({ isPresident: true, presidentMonth: prevMonth });
      setJustCrowned(true);
      notify(`${winner.name} devient Président de Dakar ! +10% sur tes gains ce mois-ci.`);
    }
  };

  const total = isDemo
    ? demoCands.reduce((a, b) => a + b.votes, 0)
    : Object.values(votes).reduce((a, b) => a + b, 0);

  const demoVote = (i: number) => {
    if (demoVoted) return;
    setDemoCands(demoCands.map((c, n) => (n === i ? { ...c, votes: c.votes + 1 } : c)));
    setDemoVoted(true);
    notify("Sa voix compte. Vote enregistré !");
  };

  const vote = async (candidateId: number) => {
    if (voted || !supabaseId) return;
    const { error } = await castVote(month, supabaseId, candidateId);
    if (error) {
      notify("Impossible d'enregistrer ton vote.");
      return;
    }
    setVoted(true);
    notify("Sa voix compte. Vote enregistré !");
    refresh();
  };

  const runForOffice = async () => {
    if (!party.trim() || !supabaseId) return;
    if (!spend(CANDIDACY_COST)) return;
    const color = palette[candidates.length % palette.length];
    const { error } = await registerCandidate(
      month,
      supabaseId,
      player.username,
      party.trim(),
      color,
    );
    if (error) {
      notify("Tu es déjà candidat ce mois-ci.");
      return;
    }
    notify("Candidature déposée. Bonne chance !");
    setRegistering(false);
    setParty("");
    refresh();
  };

  const alreadyCandidate = candidates.some((c) => c.player_id === supabaseId);

  return (
    <Shell title="Présidentielle de Dakar">
      <AnimatePresence>
        {justCrowned && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            onClick={() => setJustCrowned(false)}
            className="fixed inset-0 z-[95] grid place-items-center bg-black/70 backdrop-blur-sm"
          >
            <motion.div
              initial={{ scale: 0.6, y: 30 }}
              animate={{ scale: 1, y: 0 }}
              className="panel max-w-sm p-8 text-center"
            >
              <Crown size={56} weight="fill" className="mx-auto text-[#e8a045]" />
              <h2 className="mt-4 text-2xl font-black">Félicitations, Président !</h2>
              <p className="mt-2 text-sm text-[#c9a882]">
                +10% sur tous tes gains ce mois-ci. Jërejëf, Dakar compte sur toi.
              </p>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>

      <section className="mb-5 grid gap-3 md:grid-cols-3">
        <div className="panel p-5">
          <p className="text-xs text-[#c9a882]">Phase actuelle</p>
          <p className="mt-2 font-black text-[#e8a045]">VOTE EN DIRECT</p>
        </div>
        <div className="panel p-5">
          <p className="text-xs text-[#c9a882]">Participation</p>
          <p className="mt-2 text-xl font-black">{total.toLocaleString("fr-FR")} voix</p>
        </div>
        <div className="panel p-5">
          <p className="text-xs text-[#c9a882]">Cycle</p>
          <p className="mt-2 text-xl font-black">
            {new Date(`${month}-01`).toLocaleDateString("fr-FR", { month: "long", year: "numeric" })}
          </p>
        </div>
      </section>

      {isDemo ? (
        <div className="grid gap-3">
          {demoCands.map((c, i) => {
            const pct = Math.round((c.votes / total) * 100);
            return (
              <article key={c.name} className="panel p-5">
                <div className="flex items-center gap-4">
                  <div
                    className="flex h-14 w-14 items-center justify-center rounded-full text-xl font-black text-black"
                    style={{ background: c.color }}
                  >
                    {c.name.split(" ").map((x) => x[0]).join("")}
                  </div>
                  <div>
                    <h2 className="text-lg font-black">{c.name}</h2>
                    <p className="text-sm text-[#c9a882]">{c.party}</p>
                  </div>
                  <div className="ml-auto text-right">
                    <p className="text-xl font-black">{pct}%</p>
                    <p className="text-xs text-[#c9a882]">{c.votes.toLocaleString("fr-FR")} voix</p>
                  </div>
                </div>
                <div className="mt-5 h-2 overflow-hidden rounded-full bg-white/5">
                  <div className="h-full rounded-full" style={{ width: `${pct}%`, background: c.color }} />
                </div>
                <button
                  onClick={() => demoVote(i)}
                  disabled={demoVoted}
                  className="focus-ring mt-5 flex w-full items-center justify-center gap-2 rounded-xl border border-white/10 py-3 text-sm font-bold hover:bg-white hover:text-black disabled:opacity-50"
                >
                  {demoVoted ? (
                    <>
                      <CheckCircle size={18} /> Vote enregistré
                    </>
                  ) : (
                    <>
                      <Vote size={18} /> Voter pour {c.name}
                    </>
                  )}
                </button>
              </article>
            );
          })}
        </div>
      ) : (
        <div className="grid gap-3">
          {candidates.length === 0 && (
            <div className="panel p-8 text-center text-sm text-[#c9a882]">
              Aucun candidat ce mois-ci. Sois le premier à te présenter.
            </div>
          )}
          {candidates.map((c) => {
            const v = votes[c.id] ?? 0;
            const pct = total ? Math.round((v / total) * 100) : 0;
            return (
              <article key={c.id} className="panel p-5">
                <div className="flex items-center gap-4">
                  <div
                    className="flex h-14 w-14 items-center justify-center rounded-full text-xl font-black text-black"
                    style={{ background: c.color }}
                  >
                    {c.name.slice(0, 2).toUpperCase()}
                  </div>
                  <div>
                    <h2 className="text-lg font-black">{c.name}</h2>
                    <p className="text-sm text-[#c9a882]">{c.party}</p>
                  </div>
                  <div className="ml-auto text-right">
                    <p className="text-xl font-black">{pct}%</p>
                    <p className="text-xs text-[#c9a882]">{v.toLocaleString("fr-FR")} voix</p>
                  </div>
                </div>
                <div className="mt-5 h-2 overflow-hidden rounded-full bg-white/5">
                  <div className="h-full rounded-full" style={{ width: `${pct}%`, background: c.color }} />
                </div>
                <button
                  onClick={() => vote(c.id)}
                  disabled={voted}
                  className="focus-ring mt-5 flex w-full items-center justify-center gap-2 rounded-xl border border-white/10 py-3 text-sm font-bold hover:bg-white hover:text-black disabled:opacity-50"
                >
                  {voted ? (
                    <>
                      <CheckCircle size={18} /> Vote enregistré
                    </>
                  ) : (
                    <>
                      <Vote size={18} /> Voter pour {c.name}
                    </>
                  )}
                </button>
              </article>
            );
          })}
        </div>
      )}

      {!isDemo && !alreadyCandidate && (
        <>
          {registering ? (
            <div className="panel mt-5 p-5">
              <label className="text-sm font-bold">Nom de ton parti</label>
              <input
                value={party}
                onChange={(e) => setParty(e.target.value)}
                maxLength={32}
                placeholder="Ex. Teranga Dëgg"
                className="focus-ring mt-2 w-full rounded-xl border border-[#4a3020] bg-[#2a1810] px-4 py-3 text-sm"
              />
              <div className="mt-3 flex gap-2">
                <button
                  onClick={() => setRegistering(false)}
                  className="focus-ring flex-1 rounded-xl bg-white/8 py-3 text-sm font-bold"
                >
                  Annuler
                </button>
                <button
                  onClick={runForOffice}
                  disabled={!party.trim()}
                  className="focus-ring flex-1 rounded-xl bg-[#e8a045] py-3 text-sm font-black text-black disabled:opacity-50"
                >
                  Confirmer · {CANDIDACY_COST.toLocaleString("fr-FR")} VCFA
                </button>
              </div>
            </div>
          ) : (
            <button
              onClick={() => setRegistering(true)}
              className="focus-ring mt-5 flex w-full items-center justify-center gap-2 rounded-xl bg-[#e8a045] p-4 font-black text-black"
            >
              <UsersThree size={20} /> Devenir candidat · {CANDIDACY_COST.toLocaleString("fr-FR")} VCFA
            </button>
          )}
        </>
      )}
      {!isDemo && alreadyCandidate && (
        <div className="panel mt-5 p-5 text-center text-sm text-[#52b788]">
          Tu es candidat ce mois-ci. Fais campagne !
        </div>
      )}
    </Shell>
  );
}
