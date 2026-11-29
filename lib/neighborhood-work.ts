import type { Player } from "../components/game-provider";
import { needsCondition } from "./needs-effects";

export type Counter = "sandaga-market" | "cafe";
export const contacts = {
  "sandaga-market": { name: "Fatou", place: "Halles de Sandaga" },
  cafe: { name: "Awa", place: "Café Teranga" },
} as const;
export const isCounter = (id: string): id is Counter => id === "sandaga-market" || id === "cafe";
type Step = { at: Counter; prompt: string; choices: string[]; answer: string };
const market = "sandaga-market", cafe = "cafe";
const step = (at: Counter, prompt: string, answer: string, choices: string[]): Step => ({ at, prompt, choices, answer });
type Job = { host: Counter; title: string; pay: number; xp: number; steps: Step[] };
export const jobs = {
  lunch: { host: market, title: "Pack the lunch basket", pay: 850, xp: 18, steps: [
    step(market, "The cook wants onions for yassa. Which sack goes in her basket?", "Onions", ["Millet", "Onions", "Mangoes"]),
    step(market, "Her receipt says two kilos. Which label goes on the sack?", "2 kg", ["1 kg", "5 kg", "2 kg"]),
  ] },
  drinks: { host: market, title: "Fill a bissap order", pay: 900, xp: 20, steps: [
    step(market, "The juice seller ordered dried hibiscus for red bissap.", "Hibiscus", ["Hibiscus", "Coffee", "Rice"]),
    step(market, "Rain is coming. How will you pack the dried flowers?", "Dry sealed bag", ["Open tray", "Dry sealed bag", "Wet cloth"]),
  ] },
  bulk: { host: market, title: "Check the wholesale delivery", pay: 1550, xp: 30, steps: [
    step(market, "The invoice calls for 6 kg of millet in 2 kg sacks. Set aside the right number.", "Three sacks", ["Two sacks", "Three sacks", "Six sacks"]),
    step(market, "One sack has split. What do you hand the buyer?", "Replace and reweigh", ["Seal without weighing", "Send it as is", "Replace and reweigh"]),
  ] },
  coffee: { host: cafe, title: "Serve the morning terrace", pay: 800, xp: 18, steps: [
    step(cafe, "Table three ordered hot café Touba without sugar.", "Unsweetened coffee", ["Sweet coffee", "Unsweetened coffee", "Iced bissap"]),
    step(cafe, "The guest at table three is waiting. Where does the cup go?", "Table three", ["Takeaway counter", "Table three", "Table two"]),
  ] },
  takeaway: { host: cafe, title: "Prepare a takeaway order", pay: 900, xp: 20, steps: [
    step(cafe, "A regular ordered chilled ginger juice to take away.", "Ginger juice", ["Café Touba", "Bissap", "Ginger juice"]),
    step(cafe, "They are walking back to the office. Choose the container.", "Lidded cup", ["Lidded cup", "Open glass", "Coffee pot"]),
  ] },
  terrace: { host: cafe, title: "Lead the breakfast service", pay: 1500, xp: 30, steps: [
    step(cafe, "Six guests want one fataya each. Plates hold two. Set out enough plates.", "Three plates", ["Two plates", "Six plates", "Three plates"]),
    step(cafe, "One guest ordered coffee without sugar. How do you serve the tray?", "Mark the plain cup", ["Sweeten every cup", "Mark the plain cup", "Mix the cups"]),
  ] },
  catering: { host: cafe, title: "Cater a Plateau office lunch", pay: 3200, xp: 55, steps: [
    step(market, "Awa sent you for the office lunch. Fatou has one crate reserved for her.", "Crate marked Café Teranga", ["Terrace flowers", "Crate marked Café Teranga", "Household groceries"]),
    step(cafe, "Back at the café, Awa needs four lunch trays with three portions each.", "Twelve portions", ["Seven portions", "Four portions", "Twelve portions"]),
  ] },
} satisfies Record<string, Job>;
export type JobId = keyof typeof jobs;
type ContactMemory = { shifts: number; last?: JobId; asked?: boolean; availableAt?: number };
export type NeighborhoodWork = {
  serial: number;
  people: Partial<Record<Counter, ContactMemory>>;
  active?: { job: JobId; step: number };
};
const empty: NeighborhoodWork = { serial: 0, people: {} };
export const SHIFT_BREAK_MS = 120_000;

export function relationship(player: Player, at: Counter) {
  const memory = player.neighborhoodWork?.people[at] ?? { shifts: 0 };
  const phase = player.firstDay?.sandaga?.phase;
  const introduced = at === market ? phase === "purchase" || phase === "return" || phase === "done" : player.starterTrip?.stage === "paid";
  const trust = memory.shifts + Number(introduced);
  return { ...memory, introduced, trust, tier: trust >= 2 ? "Trusted regular" : trust === 1 ? "Familiar face" : "New acquaintance" };
}

export function counterOffers(player: Player, at: Counter): JobId[] {
  const contact = relationship(player, at);
  const basic: JobId[] = at === market ? ["lunch", "drinks"] : ["coffee", "takeaway"];
  const offers = [basic[contact.shifts % basic.length]];
  if (contact.trust >= 2) {
    offers.push(at === market ? "bulk" : "terrace");
    if (at === cafe && relationship(player, market).trust >= 2) offers.push("catering");
  }
  return offers;
}

export function currentStep(player: Player) {
  const active = player.neighborhoodWork?.active;
  return active && jobs[active.job]?.steps[active.step];
}

export type WorkAction =
  | { type: "ask" }
  | { type: "accept"; serial: number; job: JobId }
  | { type: "answer"; serial: number; step: number; choice: string }
  | { type: "cancel"; serial: number };

export function counterAction(player: Player, at: Counter, action: WorkAction, now: number): Partial<Player> {
  const work = player.neighborhoodWork ?? empty;
  const memory = work.people[at] ?? { shifts: 0 };
  if (action.type === "ask") {
    if (memory.asked) return {};
    return { neighborhoodWork: { ...work, people: { ...work.people, [at]: { ...memory, asked: true } } } };
  }
  if (action.serial !== work.serial) return {};
  if (action.type === "accept") {
    if (work.active || (memory.availableAt ?? 0) > now || !needsCondition(player).canWork || !counterOffers(player, at).includes(action.job)) return {};
    return { neighborhoodWork: { ...work, serial: work.serial + 1, active: { job: action.job, step: 0 } } };
  }
  const active = work.active;
  if (!active) return {};
  if (action.type === "cancel") return { neighborhoodWork: { ...work, active: undefined } };
  const job = jobs[active.job], task = job.steps[active.step];
  if (task.at !== at || action.step !== active.step || action.choice !== task.answer) return {};
  if (active.step + 1 < job.steps.length)
    return { neighborhoodWork: { ...work, active: { ...active, step: active.step + 1 } } };

  const people = { ...work.people };
  for (const counter of new Set(job.steps.map(s => s.at))) {
    const prior = people[counter] ?? { shifts: 0 };
    people[counter] = { ...prior, shifts: prior.shifts + 1, last: active.job, availableAt: now + SHIFT_BREAK_MS };
  }
  return { neighborhoodWork: { ...work, people, active: undefined }, balance: player.balance + job.pay, xp: player.xp + job.xp,
    energy: Math.max(0, player.energy - 4), social: Math.min(100, player.social + 3) };
}
