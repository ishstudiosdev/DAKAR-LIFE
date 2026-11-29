"use client";
import { useEffect, useState } from "react";
import { useGame, money } from "./game-provider";
import { contacts, counterAction, counterOffers, currentStep, jobs, relationship, type Counter, type WorkAction } from "@/lib/neighborhood-work";
import { needsCondition } from "@/lib/needs-effects";

const button = "min-h-11 rounded-lg border border-white/20 px-3 py-2 text-left text-sm disabled:opacity-50";
const memories = {
  lunch: "That cook was back this morning. She wants another basket of onions just like yours.",
  drinks: "The rain came down hard after you left. Those hibiscus flowers stayed dry.",
  bulk: "The wholesaler counted every sack. He was glad you caught the split one.",
  coffee: "My regular at table three asked if you were here. You remembered how he takes his coffee.",
  takeaway: "That office regular came back for another ginger juice. She said the first one made it to her desk without a spill.",
  terrace: "Six guests at breakfast and every plate went out together. Come give me a hand again.",
};

export function NeighborhoodJobs({ at }: { at: Counter }) {
  const { player, update } = useGame();
  const [now, setNow] = useState(Date.now);
  const [miss, setMiss] = useState("");
  const work = player.neighborhoodWork, active = work?.active, serial = work?.serial ?? 0;
  const me = relationship(player, at), other = relationship(player, at === "cafe" ? "sandaga-market" : "cafe");
  const next = currentStep(player), condition = needsCondition(player);
  const availableAt = me.availableAt ?? 0;
  useEffect(() => {
    const time = Date.now();
    setNow(time);
    if (availableAt <= time) return;
    const timer = setTimeout(() => setNow(Date.now()), availableAt - time + 50);
    return () => clearTimeout(timer);
  }, [availableAt]);
  const act = (action: WorkAction) => {
    const time = Date.now();
    setMiss(""); update(p => counterAction(p, at, action, time));
  };
  let greeting = at === "cafe" ? "Pull up a chair. The terrace fills up quickly in the morning." : "Come around this side of the stall. I could use another pair of hands.";
  if (me.last === "catering") greeting = at === "cafe" ? "Those office trays went out together. Fatou says the crate made it here in good hands." : "Awa told me every lunch tray was ready on time. I’ll put her next crate aside for you.";
  else if (me.last) greeting = memories[me.last];
  else if (me.introduced) greeting = at === "cafe" ? "You brought Fatou’s lunch in the Sunu. Come in, I saved you a spot at the counter." : "I remember the rice and onions you packed for me. There’s more work at this stall.";
  else if (other.asked) greeting = at === "cafe" ? "Fatou said you might stop by. Come over, I’ll show you the terrace." : "Awa sent you? Come around here. You can help pack the next order.";
  const note = at === "cafe" ? "Fatou keeps my supplies at Sandaga. Once we both know your work, ask me for an office lunch order." : "Look for Awa at Café Teranga. Tell her you worked my stall. Her morning customers need a steady hand.";
  const answer = (choice: string) => {
    if (!active || !next) return;
    if (choice !== next.answer) { setMiss("Check the ticket and try again."); return; }
    act({ type: "answer", serial, step: active.step, choice });
  };

  return <section aria-label={contacts[at].name + "’s work counter"} className="mt-3 space-y-3 rounded-xl bg-black/20 p-3 text-sm">
    <p className="text-xs text-[#ead19e]">{me.tier} · {me.trust} trust</p>
    <p>“{greeting}”</p>
    {active && next ? <>
      <p className="font-semibold">{jobs[active.job].title} · {active.step + 1}/{jobs[active.job].steps.length}</p>
      {next.at === at ? <><p>{next.prompt}</p>
        <div className="flex flex-wrap gap-2">{next.choices.map(choice => <button className={button} key={choice} onClick={() => answer(choice)}>{choice}</button>)}</div>
        {miss && <p role="status" className="text-[#eacb83]">{miss}</p>}
      </> : <p>Speak to {contacts[next.at].name} at {contacts[next.at].place} for the next handoff.</p>}
      <button className="min-h-10 text-xs underline" onClick={() => act({ type: "cancel", serial })}>Give up this job</button>
    </> : <>
      {me.last && <p className="text-xs text-[#eacb83]">Last job paid {money(jobs[me.last].pay)} and {jobs[me.last].xp} XP.</p>}
      {me.trust < 2 ? <p className="text-xs">Earn {2-me.trust} more trust here for {at === "cafe" ? "breakfast service" : "wholesale orders"}.</p>
        : other.trust < 2 ? <p className="text-xs">Earn {2-other.trust} more trust with {at === "cafe" ? "Fatou" : "Awa"} to unlock office catering.</p>
        : at === "sandaga-market" && <p className="text-xs">Awa has a joint catering order for you at Café Teranga.</p>}
      <div className="grid gap-2">{counterOffers(player, at).map(id => <button key={id} className={button} disabled={availableAt > now || !condition.canWork}
        onClick={() => act({ type: "accept", serial, job: id })}>{jobs[id].title} · {money(jobs[id].pay)} · {jobs[id].xp} XP</button>)}</div>
      {availableAt > now && <p className="text-xs">Next shift at {new Date(availableAt).toLocaleTimeString([], {hour:"2-digit", minute:"2-digit", second:"2-digit"})}.</p>}
      {!condition.canWork && <p className="text-xs">{condition.reason}</p>}
    </>}
    {me.asked ? <p className="text-xs text-white/75">“{note}”</p> :
      <button className="min-h-10 text-xs underline" onClick={() => act({ type: "ask" })}>Ask about {at === "cafe" ? "Fatou’s market stall" : "Awa’s café"}</button>}
  </section>;
}
