import { money, useGame } from "./game-provider";
import { DECOR } from "@/lib/home-layout";
import { furnitureQuote } from "@/lib/furniture-shop";
import { ORDER_PAY, PRODUCE, orderReady, progressSandaga, sandagaPhase, type SandagaAction } from "@/lib/sandaga-first-day";

const button = "min-h-11 rounded-lg bg-white/15 px-3 font-semibold disabled:opacity-45";

export function SandagaOrder({ near, approach, goHome }: { near: boolean; approach: () => void; goHome: () => void }) {
  const game = useGame();
  const day = game.player.firstDay;
  const phase = sandagaPhase(day);
  const act = (action: SandagaAction) => game.update(p => progressSandaga(p, action));
  const basket = day?.sandaga?.basket ?? [];

  if (phase === "return") {
    const bought = DECOR.find(item => item.id === day?.sandaga?.choice);
    return <><p>{bought ? bought.name + " is in your home inventory." : "You kept the pay."} Head home to finish your first day.</p>
      <button className={button} onClick={goHome}>Walk home</button></>;
  }
  if (!near) return <><p>Fatou is waiting at the produce counter.</p><button className={button} onClick={approach}>Walk to Fatou</button></>;
  if (phase === "market") return <><p>Fatou needs rice and onions for a lunch order. She’ll pay {money(ORDER_PAY)} for the basket.</p>
    <button className={button} onClick={() => act({ type: "accept" })}>Take Fatou’s order</button></>;
  if (phase === "order") return <>
    <p className="w-full text-center">Pack one bag of rice and one bunch of onions. Tap an item again to take it out.</p>
    {PRODUCE.map(item => <button key={item} className={button} aria-pressed={basket.includes(item)} onClick={() => act({ type: "pack", item })}>
      {basket.includes(item) ? "✓ " : "+ "}{item}</button>)}
    <button className={button} disabled={!orderReady(basket)} onClick={() => act({ type: "deliver" })}>Hand basket to Fatou</button>
  </>;
  if (phase === "purchase") return <>
    <p className="w-full text-center">Fatou paid you {money(ORDER_PAY)}. Pick something for your home or keep the money.</p>
    {(["iso-plant", "iso-lamp"] as const).map(id => {
      const product = DECOR.find(item => item.id === id)!;
      return <button key={id} className={button} disabled={!furnitureQuote(id, game.player.inventory, game.player.balance).ok}
        onClick={() => act({ type: "choose", item: id })}>{product.name} · {game.player.inventory.includes(id) ? "Owned" : money(product.price)}</button>;
    })}
    <button className={button} onClick={() => act({ type: "choose", item: "save" })}>Keep my pay</button>
  </>;
  return null;
}
