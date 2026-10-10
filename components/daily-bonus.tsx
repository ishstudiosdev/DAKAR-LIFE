"use client";
import { useEffect, useRef, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { useGame } from "./game-provider";
import { Coins, Flame } from "./icons";

function todayStr() {
  return new Date().toISOString().slice(0, 10);
}
function daysBetween(a: string, b: string) {
  const d1 = new Date(`${a}T00:00:00`);
  const d2 = new Date(`${b}T00:00:00`);
  return Math.round((d2.getTime() - d1.getTime()) / 86400000);
}
function bonusForStreak(streak: number) {
  if (streak === 30) return 100000;
  if (streak === 7) return 25000;
  return 5000;
}

export function DailyBonus() {
  const { player, update, earn, hydrated } = useGame();
  const [reward, setReward] = useState<{ streak: number; amount: number } | null>(null);
  const checked = useRef(false);

  useEffect(() => {
    if (!hydrated || !player.joined || checked.current) return;
    checked.current = true;
    const today = todayStr();
    if (player.lastLoginDate === today) return;
    const isFirstEver = !player.lastLoginDate;
    const gap = isFirstEver ? null : daysBetween(player.lastLoginDate!, today);
    const nextStreak = isFirstEver ? 1 : gap === 1 ? player.loginStreak + 1 : 1;
    if (isFirstEver) {
      update({ lastLoginDate: today, loginStreak: 1 });
      return;
    }
    const amount = bonusForStreak(nextStreak);
    update({ lastLoginDate: today, loginStreak: nextStreak });
    earn(amount);
    setReward({ streak: nextStreak, amount });
  }, [hydrated, player.joined]);

  return (
    <AnimatePresence>
      {reward && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          onClick={() => setReward(null)}
          className="absolute inset-0 z-[90] grid place-items-center bg-black/70 p-4 backdrop-blur-sm"
        >
          <motion.div
            initial={{ scale: 0.7, y: 30 }}
            animate={{ scale: 1, y: 0 }}
            transition={{ type: "spring", damping: 18 }}
            onClick={(e) => e.stopPropagation()}
            className="panel relative max-w-sm overflow-hidden p-8 text-center"
          >
            <motion.div
              animate={{
                boxShadow: [
                  "0 0 0 #e8a04500",
                  "0 0 60px #e8a04577",
                  "0 0 0 #e8a04500",
                ],
              }}
              transition={{ repeat: Infinity, duration: 2 }}
              className="mx-auto grid h-20 w-20 place-items-center rounded-full bg-[#e8a045] text-black"
            >
              <Coins size={36} weight="fill" />
            </motion.div>
            <h2 className="mt-5 text-2xl font-black">
              Bienvenue de retour, {player.username} !
            </h2>
            <p className="mt-2 flex items-center justify-center gap-2 text-sm font-bold text-[#e8a045]">
              <Flame size={18} weight="fill" /> Jour {reward.streak} de suite
            </p>
            <p className="mt-4 text-3xl font-black text-[#52b788]">
              +{reward.amount.toLocaleString("fr-FR")} VCFA
            </p>
            <p className="mt-2 text-xs text-[#c9a882]">
              {reward.streak === 7
                ? "Bonus de la semaine ! Reviens chaque jour pour encore plus."
                : reward.streak === 30
                  ? "Un mois complet, waaw ! Grand bonus de fidélité."
                  : "Reviens demain pour continuer ta série."}
            </p>
            <button
              onClick={() => setReward(null)}
              className="focus-ring mt-6 w-full rounded-2xl bg-[#e8a045] p-3.5 font-black text-black"
            >
              Jërejëf !
            </button>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
