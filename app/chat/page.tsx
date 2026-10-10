"use client";
import { useEffect, useRef, useState } from "react";
import { Shell } from "@/components/shell";
import { useGame } from "@/components/game-provider";
import { PaperPlaneTilt, UsersThree } from "@/components/icons";
import {
  fetchRecentMessages,
  sendMessage,
  subscribeToMessages,
  type ChatMessage,
} from "@/lib/multiplayer";

const seed: ChatMessage[] = [
  {
    id: -1,
    player_id: "seed",
    author_name: "Ndeye_Fall",
    author_skin_tone: "#9b5e3c",
    content: "Qui est chaud pour un défi de foot ?",
    created_at: new Date(Date.now() - 1000 * 60 * 6).toISOString(),
  },
  {
    id: -2,
    player_id: "seed",
    author_name: "Papisto",
    author_skin_tone: "#c98761",
    content: "Le concert commence dans 20 minutes 🔥",
    created_at: new Date(Date.now() - 1000 * 60 * 4).toISOString(),
  },
  {
    id: -3,
    player_id: "seed",
    author_name: "Coumba221",
    author_skin_tone: "#e7ae84",
    content: "On se retrouve devant le marché, waa Médina !",
    created_at: new Date(Date.now() - 1000 * 60 * 2).toISOString(),
  },
];

export default function Chat() {
  const { player, supabaseId, isDemo, onlinePlayers } = useGame();
  const [msgs, setMsgs] = useState<ChatMessage[]>(isDemo ? seed : []);
  const [text, setText] = useState("");
  const nextLocalId = useRef(-100);

  useEffect(() => {
    if (isDemo) return;
    let active = true;
    fetchRecentMessages(player.location).then((history) => {
      if (active) setMsgs(history);
    });
    const unsubscribe = subscribeToMessages(player.location, (m) =>
      setMsgs((x) => (x.some((y) => y.id === m.id) ? x : [...x, m])),
    );
    return () => {
      active = false;
      unsubscribe();
    };
  }, [isDemo, player.location]);

  const send = () => {
    if (!text.trim()) return;
    if (!isDemo && supabaseId) {
      sendMessage(supabaseId, player.location, player.username, player.skinTone, text.trim());
    } else {
      setMsgs((x) => [
        ...x,
        {
          id: nextLocalId.current--,
          player_id: "me",
          author_name: player.username,
          author_skin_tone: player.skinTone,
          content: text.trim(),
          created_at: new Date().toISOString(),
        },
      ]);
    }
    setText("");
  };

  const hereCount = isDemo
    ? 128
    : onlinePlayers.filter((p) => p.location_name === player.location).length;

  return (
    <Shell
      title={`Chat · ${player.location}`}
      action={
        <span className="flex items-center gap-2 text-xs text-[#52b788]">
          <UsersThree size={16} /> {hereCount} en ligne
        </span>
      }
    >
      <div className="mx-auto max-w-3xl">
        <div className="panel min-h-[55dvh] p-4 md:p-6">
          {msgs.length === 0 && (
            <p className="py-10 text-center text-sm text-[#a8835f]">
              Aucun message ici pour l'instant. Sois le premier à dire bonjour
              à {player.location}.
            </p>
          )}
          <div className="space-y-5">
            {msgs.map((m) => {
              const mine = m.author_name === player.username;
              return (
                <div
                  key={m.id}
                  className={`flex gap-3 ${mine ? "flex-row-reverse" : ""}`}
                >
                  <div
                    className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full border-2 border-white/15 text-xs font-black text-[#1a0f0a]"
                    style={{ background: m.author_skin_tone }}
                  >
                    {m.author_name.slice(0, 2).toUpperCase()}
                  </div>
                  <div className={`max-w-[78%] ${mine ? "text-right" : ""}`}>
                    <div className="mb-1 flex items-center gap-2 text-xs">
                      <b>{m.author_name}</b>
                      <span className="text-[#a8835f]">
                        {new Date(m.created_at).toLocaleTimeString("fr-FR", {
                          hour: "2-digit",
                          minute: "2-digit",
                        })}
                      </span>
                    </div>
                    <p
                      className={`rounded-2xl p-3 text-sm leading-relaxed ${mine ? "bg-[#52b788] text-black" : "bg-white/6"}`}
                    >
                      {m.content}
                    </p>
                  </div>
                </div>
              );
            })}
          </div>
        </div>
        <div className="mt-3 flex gap-2">
          <input
            value={text}
            onChange={(e) => setText(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && send()}
            maxLength={500}
            aria-label="Message"
            placeholder="Écris ton message..."
            className="focus-ring min-w-0 flex-1 rounded-xl border border-[#4a3020] bg-[#2a1810] px-4 text-sm placeholder:text-[#a8835f]"
          />
          <button
            onClick={send}
            aria-label="Envoyer"
            className="focus-ring rounded-xl bg-[#e8a045] p-4 text-black"
          >
            <PaperPlaneTilt size={20} weight="fill" />
          </button>
        </div>
      </div>
    </Shell>
  );
}
