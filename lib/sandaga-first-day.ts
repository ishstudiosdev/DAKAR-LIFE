import type { Player } from "../components/game-provider";
import type { FirstDay } from "./first-day";
import { furnitureQuote } from "./furniture-shop";

export const ORDER_PAY = 4000;
export const PRODUCE = ["rice", "onions", "mangoes"] as const;
type Produce = typeof PRODUCE[number];
export type FirstPurchase = "iso-plant" | "iso-lamp" | "save";
type Phase = "home" | "market" | "order" | "purchase" | "return" | "done";
export type SandagaDay = { phase: Phase; basket: Produce[]; choice?: FirstPurchase };
export type SandagaAction =
  | { type: "leave" | "accept" | "deliver" | "arrive" }
  | { type: "pack"; item: Produce }
  | { type: "choose"; item: FirstPurchase };

export function sandagaPhase(day?: FirstDay): Phase | undefined {
  if (day?.sandaga) return day.sandaga.phase;
  if (day && !day.finished && !day.introSeen && day.step === 0) return "home";
}

export function orderReady(basket: Produce[]) {
  return basket.length === 2 && basket.includes("rice") && basket.includes("onions");
}

export function progressSandaga(player: Player, action: SandagaAction): Partial<Player> {
  const day = player.firstDay;
  const phase = sandagaPhase(day);
  if (!day || !phase) return {};
  const current = day.sandaga ?? { phase, basket: [] };
  const advance = (phase: Phase, changes: Partial<SandagaDay> = {}): FirstDay =>
    ({ ...day, sandaga: { ...current, ...changes, phase } });
  switch (action.type) {
    case "leave":
      return phase === "home" ? { firstDay: advance("market"), homeVisited: true } : {};
    case "accept":
      return phase === "market" ? { firstDay: advance("order") } : {};
    case "pack": {
      if (phase !== "order") return {};
      const basket = current.basket.includes(action.item)
        ? current.basket.filter(item => item !== action.item)
        : [...current.basket, action.item];
      return { firstDay: advance("order", { basket }) };
    }
    case "deliver":
      if (phase !== "order" || !orderReady(current.basket)) return {};
      return { balance: player.balance + ORDER_PAY, firstDay: { ...advance("purchase"), earned: day.earned + ORDER_PAY } };
    case "choose": {
      if (phase !== "purchase") return {};
      const firstDay = advance("return", { choice: action.item });
      if (action.item === "save") return { firstDay };
      const quote = furnitureQuote(action.item, player.inventory, player.balance);
      if (!quote.ok) return {};
      return { firstDay, balance: quote.balanceAfter, inventory: [...player.inventory, action.item] };
    }
    case "arrive":
      return phase === "return" ? { firstDay: { ...advance("done"), finished: true } } : {};
  }
}
