"use client";

import { useCallback, useEffect, useRef } from "react";
import { useGame, money } from "@/components/game-provider";
import { questActive, questComplete, questProgress, type QuestEvent } from "@/lib/first-day";

/** The 3D renderer reports the same gameplay events as the original world. */
export function useWorld3DQuest() {
  const game = useGame();
  const gameRef = useRef(game); gameRef.current = game;
  const previousBalance = useRef(game.player.balance);

  const emit = useCallback((event: QuestEvent) => {
    const current = gameRef.current;
    const firstDay = current.player.firstDay;
    if (!questActive(firstDay) || !firstDay.introSeen) return;
    const { day, completed } = questProgress(firstDay, event);
    if (day === firstDay) return;
    current.update((player) => {
      if (!player.firstDay) return {};
      return {
        firstDay: { ...day, earned: player.firstDay.earned },
        ...(completed ? {
          xp: player.xp + completed.reward.xp,
          achievements: [...new Set([...player.achievements, ...day.achievements])],
          ...(completed.id === "reveil" ? { hunger: 100 } : {}),
        } : {}),
      };
    });
    if (completed) {
      if (completed.reward.vcfa) current.earn(completed.reward.vcfa);
      current.notify(`✓ ${completed.title}${completed.reward.vcfa ? ` · +${money(completed.reward.vcfa)}` : ""}`);
    }
  }, []);

  useEffect(() => {
    const gained = game.player.balance - previousBalance.current;
    previousBalance.current = game.player.balance;
    const firstDay = game.player.firstDay;
    if (gained > 0 && questActive(firstDay) && firstDay.introSeen && !questComplete(firstDay))
      game.update((player) => player.firstDay ? { firstDay: { ...player.firstDay, earned: player.firstDay.earned + gained } } : {});
    // The balance delta is the event; the latest provider is read on each render.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [game.player.balance]);

  return { emit };
}
