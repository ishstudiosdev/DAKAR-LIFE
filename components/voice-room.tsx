"use client";
import { useState } from "react";
import {
  LiveKitRoom,
  RoomAudioRenderer,
  useLocalParticipant,
  useRemoteParticipants,
  useConnectionState,
} from "@livekit/components-react";
import { ConnectionState } from "livekit-client";
import { motion } from "motion/react";
import { useGame } from "./game-provider";
import { Microphone, MicrophoneSlash, PhoneDisconnect } from "./icons";

export function VoiceRoom({
  location,
  peopleHere = 0,
}: {
  location: string;
  peopleHere?: number;
}) {
  const { player, notify } = useGame();
  const [joined, setJoined] = useState(false);
  const [token, setToken] = useState<string | null>(null);
  const [serverUrl, setServerUrl] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  const slug = location.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z0-9]+/g, "-");

  const join = async () => {
    setLoading(true);
    try {
      const res = await fetch(
        `/api/livekit-token?room=${encodeURIComponent(slug)}&identity=${encodeURIComponent(player.username || "joueur")}`,
      );
      const data = await res.json();
      if (!res.ok) {
        notify(data.error || "Le chat vocal est indisponible.");
        return;
      }
      setToken(data.token);
      setServerUrl(data.url);
      setJoined(true);
    } catch {
      notify("Impossible de rejoindre le salon vocal.");
    } finally {
      setLoading(false);
    }
  };

  if (!joined || !token || !serverUrl)
    return (
      <button
        onClick={join}
        disabled={loading}
        className="focus-ring flex items-center gap-2 rounded-2xl bg-[#2d6a4f] px-4 py-3 text-sm font-bold text-[#f5e6d3] transition hover:-translate-y-0.5 disabled:opacity-50"
      >
        <Microphone size={18} weight="fill" />
        {loading
          ? "Connexion..."
          : peopleHere > 0
            ? `${peopleHere} joueur${peopleHere > 1 ? "s" : ""} ici — Parler`
            : `Rejoindre le vocal · ${location}`}
      </button>
    );

  return (
    <LiveKitRoom
      serverUrl={serverUrl}
      token={token}
      connect
      audio
      video={false}
      onDisconnected={() => {
        setJoined(false);
        setToken(null);
      }}
      className="contents"
    >
      <RoomAudioRenderer />
      <VoiceRoomPanel location={location} onLeave={() => setJoined(false)} />
    </LiveKitRoom>
  );
}

function VoiceRoomPanel({
  location,
  onLeave,
}: {
  location: string;
  onLeave: () => void;
}) {
  const { player } = useGame();
  const { localParticipant, isMicrophoneEnabled } = useLocalParticipant();
  const remotes = useRemoteParticipants();
  const state = useConnectionState();
  const connecting = state === ConnectionState.Connecting;

  return (
    <motion.div
      initial={{ opacity: 0, y: 10 }}
      animate={{ opacity: 1, y: 0 }}
      className="rounded-2xl border border-[#2d6a4f]/50 bg-[#1f3c2e]/60 p-4"
    >
      <div className="flex items-center justify-between">
        <span className="flex items-center gap-2 text-sm font-bold text-[#52b788]">
          <span className="live h-2 w-2 rounded-full bg-[#52b788]" />
          {connecting ? "Connexion..." : `Vocal · ${location}`}
        </span>
        <span className="text-xs text-[#c9a882]">
          {remotes.length + 1} participant{remotes.length ? "s" : ""}
        </span>
      </div>
      <div className="mt-3 flex flex-wrap gap-2">
        <Bubble label={player.username || "Toi"} color={player.skinTone} me />
        {remotes.map((p) => (
          <Bubble key={p.identity} label={p.identity} color="#2d6a4f" />
        ))}
      </div>
      <div className="mt-4 flex gap-2">
        <button
          onClick={() => localParticipant.setMicrophoneEnabled(!isMicrophoneEnabled)}
          className="focus-ring flex flex-1 items-center justify-center gap-2 rounded-xl bg-white/8 py-2.5 text-sm font-bold transition hover:bg-white/14"
        >
          {isMicrophoneEnabled ? (
            <Microphone size={18} weight="fill" />
          ) : (
            <MicrophoneSlash size={18} weight="fill" />
          )}
          {isMicrophoneEnabled ? "Muet" : "Activer micro"}
        </button>
        <button
          onClick={onLeave}
          className="focus-ring flex items-center justify-center gap-2 rounded-xl bg-[#e2574c] px-4 py-2.5 text-sm font-bold text-white transition hover:-translate-y-0.5"
        >
          <PhoneDisconnect size={18} weight="fill" />
          Quitter
        </button>
      </div>
    </motion.div>
  );
}

function Bubble({
  label,
  color,
  me = false,
}: {
  label: string;
  color: string;
  me?: boolean;
}) {
  return (
    <span
      className="flex items-center gap-1.5 rounded-full border border-white/10 py-1 pl-1 pr-3 text-xs font-bold"
      style={{ background: "rgba(0,0,0,.25)" }}
    >
      <span
        className="grid h-6 w-6 place-items-center rounded-full text-[10px] text-[#1a0f0a]"
        style={{ background: color }}
      >
        {label.slice(0, 2).toUpperCase()}
      </span>
      {me ? "Toi" : label}
    </span>
  );
}
