"use client";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { useGame } from "./game-provider";
import { X } from "./icons";
import { activeEvents, senelecLines, wrestlers } from "@/lib/events";

export function CulturalEventsHud({ onOpenChange }: { onOpenChange?: (open: boolean) => void } = {}) {
  const { player, update, spend, earn, notify } = useGame();
  const [open, setOpen] = useState(false);
  useEffect(() => { onOpenChange?.(open); }, [open, onOpenChange]);
  const [bet, setBet] = useState<{ id: number; amount: number } | null>(null);
  const [resolving, setResolving] = useState(false);
  const events = activeEvents();

  // SENELEC power cuts: a random live interruption while playing, independent
  // of the date-windowed cultural events above. The timer is created once and
  // reads live state through a ref — depending on energy/fun would restart it
  // on every needs-decay tick (60s) so it could never reach 150s.
  const latest = useRef({ player, update, notify });
  latest.current = { player, update, notify };
  useEffect(() => {
    const roll = () => {
      const { player, update, notify } = latest.current;
      if (Math.random() < 0.25 && player.energy > 15) {
        const line = senelecLines[Math.floor(Math.random() * senelecLines.length)];
        update({
          energy: Math.max(5, player.energy - 15),
          fun: Math.max(0, player.fun - 8),
        });
        notify(line);
      }
    };
    const t = setInterval(roll, 150000);
    return () => clearInterval(t);
  }, []);

  const placeBet = (wrestlerId: number, amount: number) => {
    if (!spend(amount)) return;
    setBet({ id: wrestlerId, amount });
    setResolving(true);
    setTimeout(() => {
      const picked = wrestlers[Math.floor(Math.random() * wrestlers.length)];
      const won = picked.id === wrestlerId;
      if (won) {
        const payout = Math.round(amount * picked.odds);
        earn(payout);
        notify(`🏆 ${picked.name} gagne ! Tu remportes ${payout.toLocaleString("fr-FR")} VCFA.`);
      } else {
        notify(`${picked.name} remporte le combat. Pari perdu, waay.`);
      }
      setResolving(false);
      setBet(null);
    }, 4000);
  };

  if (!events.length) return null;

  return (
    <>
      <button
        onClick={() => setOpen(true)}
        className="focus-ring flex items-center gap-1.5 rounded-2xl border border-white/15 bg-[#2a1810]/90 px-3 py-2 text-xs font-bold shadow-xl backdrop-blur-xl"
      >
        {events.map((e) => (
          <span key={e.id}>{e.emoji}</span>
        ))}
        <span className="hidden sm:inline">Événements</span>
      </button>
      <AnimatePresence>
        {open && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="fixed inset-0 z-[70] grid place-items-end bg-black/55 p-4 backdrop-blur-sm sm:place-items-center"
            onClick={() => setOpen(false)}
          >
            <motion.div
              initial={{ y: 40, opacity: 0 }}
              animate={{ y: 0, opacity: 1 }}
              onClick={(e) => e.stopPropagation()}
              className="panel w-full max-w-md max-h-[80dvh] overflow-y-auto p-5"
            >
              <div className="flex items-center justify-between">
                <h2 className="text-xl font-black">Événements à Dakar</h2>
                <button onClick={() => setOpen(false)} className="rounded-xl bg-white/8 p-2">
                  <X />
                </button>
              </div>
              <div className="mt-4 space-y-3">
                {events.map((e) => (
                  <div key={e.id} className="rounded-2xl bg-white/5 p-4">
                    <p className="flex items-center gap-2 font-black">
                      <span className="text-xl">{e.emoji}</span> {e.name}
                    </p>
                    <p className="mt-1 text-sm text-[#c9a882]">{e.description}</p>
                    {e.id === "lutte" && (
                      <div className="mt-4 space-y-2">
                        {wrestlers.map((w) => (
                          <div
                            key={w.id}
                            className="flex items-center justify-between rounded-xl bg-black/20 p-3"
                          >
                            <span className="flex items-center gap-2 text-sm font-bold">
                              <span
                                className="h-3 w-3 rounded-full"
                                style={{ background: w.color }}
                              />
                              {w.name}
                            </span>
                            <span className="text-xs text-[#c9a882]">cote x{w.odds}</span>
                            <button
                              disabled={resolving}
                              onClick={() => placeBet(w.id, 2000)}
                              className="focus-ring rounded-lg bg-[#e8a045] px-3 py-1.5 text-xs font-black text-black disabled:opacity-50"
                            >
                              Parier 2 000
                            </button>
                          </div>
                        ))}
                        {resolving && (
                          <p className="text-center text-xs text-[#e8a045]">
                            Le combat est en cours...
                          </p>
                        )}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </>
  );
}
