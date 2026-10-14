"use client";

import { ChatCircleDots, Check, Microphone, PaperPlaneTilt, UserPlus, Waveform } from "@phosphor-icons/react";
import { useEffect, useRef, useState } from "react";
import { Avatar, type AvatarAppearance } from "../avatar/avatar";
import { VoiceRoom } from "../voice-room";
import {
  acceptFriend,
  fetchRecentMessages,
  friendshipStatus,
  requestFriend,
  sendMessage,
  subscribeToMessages,
  type ChatMessage,
  type FriendshipStatus,
  type OnlinePlayer,
} from "@/lib/multiplayer";
import { declineOrRemoveFriend, requestRelationship } from "@/lib/social-network";

export function PlayerSocialPanel({ peer, me, myId, location, isDemo, onGreet }: {
  peer: OnlinePlayer;
  me: { username: string; skinTone: string };
  myId: string | null;
  location: string;
  isDemo: boolean;
  onGreet: () => void;
}) {
  const [relationship, setRelationship] = useState<FriendshipStatus>("none");
  const [loadingRelationship, setLoadingRelationship] = useState(!isDemo);
  const [messages, setMessages] = useState<ChatMessage[]>([]);
  const [text, setText] = useState("");
  const [error, setError] = useState("");
  const localId = useRef(-500);

  useEffect(() => {
    let active = true;
    if (!isDemo && myId)
      friendshipStatus(myId, peer.id).then((status) => {
        if (active) { setRelationship(status); setLoadingRelationship(false); }
      });
    else setLoadingRelationship(false);
    fetchRecentMessages(location).then((history) => {
      if (active) setMessages(history.slice(-4));
    });
    const unsubscribe = subscribeToMessages(location, (message) =>
      setMessages((current) => current.some((item) => item.id === message.id) ? current : [...current.slice(-3), message]),
    );
    return () => { active = false; unsubscribe(); };
  }, [isDemo, location, myId, peer.id]);

  const changeRelationship = async () => {
    if (isDemo || !myId) {
      setRelationship("friends");
      return;
    }
    setLoadingRelationship(true);
    setError("");
    const accepting = relationship === "incoming";
    const ok = accepting ? await acceptFriend(myId, peer.id) : await requestFriend(myId, peer.id);
    setLoadingRelationship(false);
    if (!ok) setError("La demande n’a pas pu être envoyée. Réessaie dans un instant.");
    else setRelationship(accepting ? "friends" : "outgoing");
  };
  const removeRelationship = async () => {
    if (isDemo || !myId) { setRelationship("none"); return; }
    setLoadingRelationship(true); setError("");
    const ok = await declineOrRemoveFriend(myId, peer.id);
    setLoadingRelationship(false);
    if (ok) setRelationship("none"); else setError("La relation n’a pas pu être modifiée.");
  };

  const send = () => {
    const content = text.trim();
    if (!content) return;
    if (!isDemo && myId) sendMessage(myId, location, me.username, me.skinTone, content);
    else setMessages((current) => [...current.slice(-3), {
      id: localId.current--,
      player_id: myId ?? "me",
      author_name: me.username,
      author_skin_tone: me.skinTone,
      content,
      created_at: new Date().toISOString(),
    }]);
    setText("");
  };

  const appearance: AvatarAppearance = {
    skinTone: peer.skin_tone,
    hairStyle: peer.hair_style as AvatarAppearance["hairStyle"],
    hairColor: peer.hair_color,
    eyeShape: peer.eye_shape as AvatarAppearance["eyeShape"],
    outfit: peer.outfit as AvatarAppearance["outfit"],
    outfitColor: peer.outfit_color,
  };
  const relationLabel = relationship === "friends" ? "Vous êtes amis" : relationship === "outgoing" ? "Demande envoyée" : relationship === "incoming" ? "Accepter sa demande" : "Ajouter comme ami";
  const button = "min-h-11 rounded-xl border border-white/12 px-3 py-3 text-sm font-semibold transition active:scale-[.98] disabled:opacity-45";

  return <div className="max-h-[56dvh] overflow-y-auto overscroll-contain pr-1">
    <p className="pr-10 text-xs font-semibold tracking-[.18em] text-[#d7bd78]">RENCONTRE DANS LE QUARTIER</p>
    <div className="mt-3 grid grid-cols-[88px_1fr] items-center gap-4">
      <div className="flex h-28 items-end justify-center overflow-hidden rounded-2xl border border-white/12 bg-[#d7c4a2]"><Avatar appearance={appearance} size={60} animation="talk" /></div>
      <div><h2 className="text-2xl font-bold tracking-tight">{peer.username}</h2><p className="mt-1 text-sm text-white/60">{peer.job_name || "Dakarois"}</p><span className="mt-3 inline-flex items-center gap-2 text-xs text-[#79bc91]"><span className="h-2 w-2 animate-pulse rounded-full bg-[#79bc91]" />À quelques pas</span></div>
    </div>

    <div className="mt-4 grid grid-cols-2 gap-2">
      <button className={`${button} bg-[#d7bd78] text-[#29251c]`} onClick={onGreet}><Waveform className="mr-2 inline" size={18} weight="bold" />Saluer</button>
      <button className={`${button} bg-white/7`} disabled={loadingRelationship} onClick={relationship === "friends" || relationship === "outgoing" ? removeRelationship : changeRelationship}>
        {relationship === "friends" ? <Check className="mr-2 inline" size={18} weight="bold" /> : <UserPlus className="mr-2 inline" size={18} weight="bold" />}{loadingRelationship ? "Vérification…" : relationship === "friends" ? "Retirer de mes amis" : relationship === "outgoing" ? "Annuler la demande" : relationLabel}
      </button>
    </div>
    {error && <p role="alert" className="mt-2 text-sm text-[#ffc5ae]">{error}</p>}
    {relationship === "friends" && <button onClick={async()=>{if(isDemo||myId){const ok=isDemo||await requestRelationship(myId!,peer.id,me.username,"dating");setError(ok?"Proposition envoyée. La réponse de l’autre joueur est obligatoire.":"La proposition n’a pas pu être envoyée.")}}} className={`${button} mt-2 w-full bg-[#8c5a51]`}>Proposer de sortir ensemble</button>}

    <div className="mt-5 border-t border-white/12 pt-4">
      <p className="flex items-center gap-2 text-xs font-semibold tracking-[.14em] text-white/55"><ChatCircleDots size={17} />AUTOUR DE VOUS</p>
      <div className="mt-3 space-y-2">
        {messages.length === 0 ? <p className="rounded-xl bg-white/5 px-3 py-4 text-sm text-white/50">Personne n’a encore parlé ici. Dis bonjour.</p> : messages.map((message) => <div key={message.id} className={`rounded-xl px-3 py-2 text-sm ${message.author_name === me.username ? "ml-7 bg-[#567866]" : "mr-7 bg-white/7"}`}><b className="mr-2 text-xs text-[#ead296]">{message.author_name}</b>{message.content}</div>)}
      </div>
      <div className="mt-3 grid grid-cols-[1fr_48px] gap-2">
        <label className="sr-only" htmlFor="nearby-message">Message de proximité</label>
        <input id="nearby-message" value={text} onChange={(event) => setText(event.target.value)} onKeyDown={(event) => event.key === "Enter" && send()} maxLength={500} placeholder={`Parler à ${peer.username}…`} className="min-w-0 rounded-xl border border-white/12 bg-white/7 px-3 text-sm outline-none focus:border-[#d7bd78]" />
        <button aria-label="Envoyer le message" disabled={!text.trim()} onClick={send} className="grid min-h-11 place-items-center rounded-xl bg-[#d7bd78] text-[#29251c] transition active:scale-[.96] disabled:opacity-40"><PaperPlaneTilt size={20} weight="fill" /></button>
      </div>
    </div>

    <div className="mt-4 border-t border-white/12 pt-4"><p className="mb-3 flex items-center gap-2 text-xs font-semibold tracking-[.14em] text-white/55"><Microphone size={17} />VOCAL DE PROXIMITÉ</p><VoiceRoom location={location} peopleHere={2} /></div>
  </div>;
}
