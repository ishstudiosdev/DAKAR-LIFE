"use client";

import { useEffect, useMemo, useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { DiceFive, Eye, Flag, GameController, SignOut, SpinnerGap, UserPlus, UsersThree, WifiHigh } from "@phosphor-icons/react";
import {
  LUDO_COLORS,
  damaMoves,
  ludoLegalTokens,
  newDama,
  newLudo,
  playDama,
  playLudo,
  rollLudo,
  type DamaState,
  type LudoState,
} from "@/lib/park-games";
import {
  answerParkInvitation,
  createParkSession,
  fetchParkRoom,
  inviteToParkSession,
  joinParkSession,
  leaveParkSession,
  listParkSessions,
  pendingParkInvitations,
  publishParkState,
  subscribeParkRoom,
  type ParkInvitation,
  type ParkRoom,
} from "@/lib/park-multiplayer";

type Game = "dama" | "ludo";
const STORAGE = "dakarlife-park-games-v1";
const names = ["Toi", "Partenaire", "Joueur 3", "Joueur 4"];

function loadSaved(): { dama: DamaState; ludo: LudoState } {
  if (typeof window === "undefined") return { dama: newDama(), ludo: newLudo(2) };
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE) ?? "null");
    if (saved?.dama?.board?.length === 64 && saved?.ludo?.tokens)
      return saved;
  } catch {}
  return { dama: newDama(), ludo: newLudo(2) };
}

function DamaBoard({ state, setState, celebrate, canAct = true, playerNames = names }: { state: DamaState; setState: (s: DamaState) => void; celebrate: () => void; canAct?: boolean; playerNames?: string[] }) {
  const [selected, setSelected] = useState<number | null>(null);
  const legal = useMemo(() => damaMoves(state), [state]);
  const destinations = legal.filter((move) => move.from === selected);
  useEffect(() => setSelected(state.chainFrom), [state.chainFrom]);
  const tap = (cell: number) => {
    if (!canAct) return;
    const move = destinations.find((candidate) => candidate.to === cell);
    if (move) {
      const next = playDama(state, move);
      setState(next);
      setSelected(next.chainFrom);
      if (next.winner !== null) celebrate();
      return;
    }
    if (state.board[cell]?.side === state.turn && legal.some((candidate) => candidate.from === cell))
      setSelected(cell);
    else setSelected(null);
  };
  return (
    <div>
      <div className="mb-3 flex items-center justify-between text-xs">
        <span className="rounded-lg bg-white/10 px-3 py-2 font-bold">Tour · {state.turn === 0 ? "pièces sable" : "pièces indigo"}</span>
        <button disabled={!canAct} onClick={() => { setState(newDama()); setSelected(null); }} className="text-[#f2cd78] disabled:opacity-30">Recommencer</button>
      </div>
      <div className="mx-auto grid aspect-square w-full max-w-[360px] grid-cols-8 overflow-hidden rounded-xl border-4 border-[#a66c3d] bg-[#e8c98e] shadow-[0_18px_45px_rgba(20,12,6,.35)]">
        {state.board.map((piece, cell) => {
          const r = Math.floor(cell / 8), c = cell % 8;
          const target = destinations.some((move) => move.to === cell);
          return (
            <button key={cell} aria-label={`Case ${cell + 1}`} onClick={() => tap(cell)} className={`relative grid place-items-center ${(r + c) % 2 ? "bg-[#6f4533]" : "bg-[#efd9ad]"} ${selected === cell ? "ring-4 ring-inset ring-[#ffd45c]" : ""}`}>
              {target && <span className="absolute h-3 w-3 rounded-full bg-[#ffd45c] shadow-[0_0_14px_#ffd45c]" />}
              {piece && (
                <motion.span layoutId={`dama-${cell}-${piece.side}`} className={`grid h-[72%] w-[72%] place-items-center rounded-full border-[3px] shadow-lg ${piece.side === 0 ? "border-[#fff0c8] bg-[#d9a857]" : "border-[#c1b7e8] bg-[#443a6a]"}`}>
                  {piece.king && <span className="text-sm">♛</span>}
                </motion.span>
              )}
            </button>
          );
        })}
      </div>
      <p className="mt-3 text-xs leading-relaxed text-white/60">Les prises sont obligatoires. Atteins l’autre côté pour couronner ta pièce.</p>
      {state.winner !== null && <Winner name={playerNames[state.winner] ?? names[state.winner]} onAgain={() => setState(newDama())} />}
    </div>
  );
}

type BoardCell = { r: number; c: number };
// Standard 15×15 Ludo circuit. Starts are exactly 13 spaces apart, matching
// the movement engine's red, green, yellow and blue offsets.
const LUDO_PATH: BoardCell[] = [
  {r:6,c:1},{r:6,c:2},{r:6,c:3},{r:6,c:4},{r:6,c:5},
  {r:5,c:6},{r:4,c:6},{r:3,c:6},{r:2,c:6},{r:1,c:6},{r:0,c:6},{r:0,c:7},{r:0,c:8},
  {r:1,c:8},{r:2,c:8},{r:3,c:8},{r:4,c:8},{r:5,c:8},
  {r:6,c:9},{r:6,c:10},{r:6,c:11},{r:6,c:12},{r:6,c:13},{r:6,c:14},{r:7,c:14},
  {r:8,c:14},{r:8,c:13},{r:8,c:12},{r:8,c:11},{r:8,c:10},{r:8,c:9},
  {r:9,c:8},{r:10,c:8},{r:11,c:8},{r:12,c:8},{r:13,c:8},{r:14,c:8},{r:14,c:7},{r:14,c:6},
  {r:13,c:6},{r:12,c:6},{r:11,c:6},{r:10,c:6},{r:9,c:6},
  {r:8,c:5},{r:8,c:4},{r:8,c:3},{r:8,c:2},{r:8,c:1},{r:8,c:0},{r:7,c:0},{r:6,c:0},
];
const pathIndex = new Map(LUDO_PATH.map((cell, index) => [`${cell.r}:${cell.c}`, index]));
const safeSpaces = new Set([0, 8, 13, 21, 26, 34, 39, 47]);
const yard: BoardCell[][] = [
  [{r:2,c:2},{r:2,c:4},{r:4,c:2},{r:4,c:4}],
  [{r:2,c:10},{r:2,c:12},{r:4,c:10},{r:4,c:12}],
  [{r:10,c:10},{r:10,c:12},{r:12,c:10},{r:12,c:12}],
  [{r:10,c:2},{r:10,c:4},{r:12,c:2},{r:12,c:4}],
];
const homeCell = (player: number, progress: number): BoardCell => {
  const i = Math.max(0, Math.min(4, progress - 52));
  if (player === 0) return { r: 7, c: 1 + i };
  if (player === 1) return { r: 1 + i, c: 7 };
  if (player === 2) return { r: 7, c: 13 - i };
  return { r: 13 - i, c: 7 };
};
const tokenCell = (player: number, token: number, progress: number): BoardCell => {
  if (progress < 0) return yard[player][token];
  if (progress < 52) return LUDO_PATH[(player * 13 + progress) % 52];
  if (progress < 57) return homeCell(player, progress);
  return { r: 7, c: 7 };
};

function LudoBoard({ state, setState, celebrate, canAct = true, playerNames = names }: { state: LudoState; setState: (s: LudoState) => void; celebrate: () => void; canAct?: boolean; playerNames?: string[] }) {
  const legal = ludoLegalTokens(state);
  const roll = () => { if (canAct) setState(rollLudo(state)); };
  const move = (token: number) => {
    if (!canAct) return;
    const next = playLudo(state, token);
    setState(next);
    if (next.winner !== null) celebrate();
  };
  return (
    <div>
      <div className="mb-3 flex items-center justify-between gap-3">
        <span className="rounded-lg px-3 py-2 text-xs font-black text-white" style={{ backgroundColor: LUDO_COLORS[state.turn] }}>Tour · {playerNames[state.turn] ?? names[state.turn]}</span>
        <button disabled={!canAct} onClick={() => setState(newLudo(state.players))} className="text-xs text-[#f2cd78] disabled:opacity-30">Recommencer</button>
      </div>
      <div className="relative mx-auto grid aspect-square w-full max-w-[390px] grid-cols-[repeat(15,minmax(0,1fr))] grid-rows-[repeat(15,minmax(0,1fr))] overflow-hidden rounded-2xl border-[5px] border-[#e8d3a7] bg-[#fffaf0] shadow-[0_18px_45px_rgba(20,12,6,.38)]">
        {Array.from({ length: 225 }, (_, i) => {
          const r = Math.floor(i / 15), c = i % 15, key = `${r}:${c}`;
          const path = pathIndex.get(key), start = path === undefined ? -1 : [0, 13, 26, 39].indexOf(path);
          const lane = r === 7 && c > 0 && c < 7 ? 0 : c === 7 && r > 0 && r < 7 ? 1 : r === 7 && c > 7 && c < 14 ? 2 : c === 7 && r > 7 && r < 14 ? 3 : -1;
          const corner = r < 6 && c < 6 ? 0 : r < 6 && c > 8 ? 1 : r > 8 && c > 8 ? 2 : r > 8 && c < 6 ? 3 : -1;
          const center = r >= 6 && r <= 8 && c >= 6 && c <= 8;
          if (center) return null;
          const color = start >= 0 ? LUDO_COLORS[start as 0|1|2|3] : lane >= 0 ? LUDO_COLORS[lane as 0|1|2|3] : undefined;
          return <span key={key} className={`relative grid place-items-center border-[.5px] border-[#907a58]/40 ${path !== undefined || lane >= 0 ? "bg-[#fffdf7]" : corner >= 0 ? "" : "bg-[#e8d7af]"}`} style={{ gridRowStart: r + 1, gridColumnStart: c + 1, backgroundColor: color ?? (corner >= 0 ? `${LUDO_COLORS[corner as 0|1|2|3]}26` : undefined) }}>
            {path !== undefined && safeSpaces.has(path) && <span className="text-[8px] font-black text-[#8b7451]">★</span>}
          </span>;
        })}
        <div className="relative z-[1] border border-[#806b4d]/40" style={{ gridRow: "7 / span 3", gridColumn: "7 / span 3", background: `conic-gradient(from 45deg, ${LUDO_COLORS[1]} 0 25%, ${LUDO_COLORS[2]} 0 50%, ${LUDO_COLORS[3]} 0 75%, ${LUDO_COLORS[0]} 0)` }}>
          <span className="absolute inset-[28%] rotate-45 rounded-sm bg-[#fff4d6] shadow-inner" />
        </div>
        {[0,1,2,3].map(player => <div key={`yard-${player}`} className="pointer-events-none z-[1] m-[14%] grid grid-cols-2 grid-rows-2 gap-[14%] rounded-xl border-[3px] border-white/80 bg-white/70 p-[15%] shadow-inner" style={{ gridRow: `${player > 1 ? 10 : 1} / span 6`, gridColumn: `${player % 2 ? 10 : 1} / span 6` }}>
          {[0,1,2,3].map(i => <span key={i} className="rounded-full border-2 border-white shadow-inner" style={{ backgroundColor: `${LUDO_COLORS[player]}42` }} />)}
        </div>)}
        {state.tokens.flatMap((group, player) => group.map((progress, token) => {
          const cell = tokenCell(player, token, progress), finished = progress === 57;
          const offset = finished ? [{x:-28,y:-28},{x:28,y:-28},{x:28,y:28},{x:-28,y:28}][player] : {x:0,y:0};
          return (
            <motion.button layout key={`${player}-${token}`} onClick={() => player === state.turn && legal.includes(token) && move(token)} aria-label={`${names[player]}, pion ${token + 1}`} className={`z-20 m-auto grid h-[78%] w-[78%] place-items-center rounded-full border-2 border-white text-[8px] font-black text-white shadow-[0_2px_5px_rgba(52,36,22,.45)] transition ${player === state.turn && legal.includes(token) ? "animate-pulse ring-2 ring-[#ffe58b]" : ""}`} style={{ gridRowStart: cell.r + 1, gridColumnStart: cell.c + 1, backgroundColor: LUDO_COLORS[player], transform: `translate(${offset.x}%,${offset.y}%)` }}>
              <span className="h-[42%] w-[42%] rounded-full bg-white/40" />
            </motion.button>
          );
        }))}
      </div>
      <button disabled={!canAct || state.die !== null || state.winner !== null} onClick={roll} className="mx-auto mt-4 flex min-w-40 items-center justify-center gap-3 rounded-2xl border border-white/20 bg-[#f2cd78] px-5 py-3 font-black text-[#342719] shadow-lg transition hover:-translate-y-0.5 active:scale-[.98] disabled:opacity-50">
        <DiceFive size={25} weight="fill" /><span>{state.die ? `Dé · ${state.die}` : "Lancer le dé"}</span>
      </button>
      <p className="mt-3 text-xs leading-relaxed text-white/60">Fais un 6 pour sortir un pion. Touche un pion lumineux pour avancer. Le premier à rentrer ses quatre pions gagne.</p>
      {state.winner !== null && <Winner name={playerNames[state.winner] ?? names[state.winner]} onAgain={() => setState(newLudo(state.players))} />}
    </div>
  );
}

function Winner({ name, onAgain }: { name: string; onAgain: () => void }) {
  return <motion.div initial={{ scale: .86, opacity: 0 }} animate={{ scale: 1, opacity: 1 }} className="mt-4 rounded-2xl border border-[#f2cd78]/50 bg-[#f2cd78]/15 p-4 text-center"><Flag size={28} weight="fill" className="mx-auto text-[#f2cd78]" /><b className="mt-2 block">{name} remporte la partie</b><button onClick={onAgain} className="mt-3 rounded-xl bg-[#f2cd78] px-4 py-2 text-xs font-black text-[#342719]">Revanche</button></motion.div>;
}

export function ParkGamesPanel(props: ParkPanelProps) {
  return <ParkGamesMultiplayer {...props} />;
}

type NearbyPlayer = { id: string; username: string };
type ParkPanelProps = {
  initialGame: Game;
  peopleHere: number;
  onCelebrate: () => void;
  playerId?: string | null;
  playerName?: string;
  nearbyPlayers?: NearbyPlayer[];
  demo?: boolean;
};

export function ParkGamesMultiplayer({
  initialGame, peopleHere, onCelebrate, playerId = null, playerName = "Dakarois",
  nearbyPlayers = [], demo = true,
}: ParkPanelProps) {
  const [game, setGame] = useState<Game>(initialGame);
  const [saved] = useState(loadSaved);
  const [dama, setDama] = useState(saved.dama);
  const [ludo, setLudo] = useState(saved.ludo);
  const onlineAvailable = !demo && !!playerId;
  const [mode, setMode] = useState<"local" | "online">(onlineAvailable ? "online" : "local");
  const [room, setRoom] = useState<ParkRoom | null>(null);
  const [rooms, setRooms] = useState<ParkRoom[]>([]);
  const [invites, setInvites] = useState<ParkInvitation[]>([]);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState(onlineAvailable ? "Choisis une table publique ou crée la tienne." : "Mode local · Supabase sera utilisé dès que les identifiants seront configurés.");
  useEffect(() => { if (!room) setGame(initialGame); }, [initialGame, room]);
  useEffect(() => { localStorage.setItem(STORAGE, JSON.stringify({ dama, ludo })); }, [dama, ludo]);
  useEffect(() => {
    if (!onlineAvailable || mode !== "online" || room) return;
    let active = true;
    const refresh = async () => {
      const [open, pending] = await Promise.all([listParkSessions(game), pendingParkInvitations(playerId!)]);
      if (active) { setRooms(open); setInvites(pending); }
    };
    refresh();
    const timer = setInterval(refresh, 8000);
    return () => { active = false; clearInterval(timer); };
  }, [game, mode, onlineAvailable, playerId, room]);
  useEffect(() => {
    if (!onlineAvailable || !playerId || room) return;
    const remembered = localStorage.getItem("dakarlife-park-room");
    if (!remembered) return;
    fetchParkRoom(remembered).then((found) => {
      if (found?.seats.some((seat) => seat.player_id === playerId)) {
        setRoom(found); setGame(found.session.game_type);
      } else localStorage.removeItem("dakarlife-park-room");
    });
  }, [onlineAvailable, playerId, room]);
  useEffect(() => {
    if (!room) return;
    localStorage.setItem("dakarlife-park-room", room.session.id);
    return subscribeParkRoom(room.session.id, (next) => {
      if (!next) { setRoom(null); localStorage.removeItem("dakarlife-park-room"); }
      else { setRoom(next); setGame(next.session.game_type); }
    });
  }, [room?.session.id]);
  const mySeat = room?.seats.find((seat) => seat.player_id === playerId);
  const activeState = room?.session.game_state;
  const onlineTurn = activeState && "turn" in activeState ? activeState.turn : -1;
  const canAct = !room || (room.session.status === "playing" && mySeat?.role === "player" && mySeat.seat === onlineTurn);
  const commit = (next: DamaState | LudoState) => {
    if (!room) {
      if (game === "dama") setDama(next as DamaState); else setLudo(next as LudoState);
      return;
    }
    if (!canAct && !(room.session.status === "finished" && mySeat?.role === "player")) return;
    const snapshot = room;
    setRoom({ ...room, session: { ...room.session, game_state: next, version: room.session.version + 1 } });
    publishParkState(snapshot.session, next).then(async (ok) => {
      if (!ok) {
        setMessage("Le tour a changé. Synchronisation de la table…");
        setRoom(await fetchParkRoom(snapshot.session.id));
      }
    });
  };
  const enterRoom = async (id: string, spectate = false) => {
    if (!playerId) return;
    setBusy(true);
    const joined = await joinParkSession(id, playerId, playerName, spectate);
    setBusy(false);
    if (joined) { setRoom(joined); setGame(joined.session.game_type); setMessage(spectate ? "Tu regardes la partie." : "Tu as pris place à la table."); }
    else setMessage("Cette place vient d’être prise. Essaie une autre table.");
  };
  const createRoom = async () => {
    if (!playerId) return;
    setBusy(true);
    const created = await createParkSession(game, game === "ludo" ? ludo.players : 2, playerId, playerName);
    setBusy(false);
    if (created) enterRoom(created.id);
    else setMessage("Impossible de créer la table pour le moment.");
  };
  const leaveRoom = async () => {
    if (room && playerId) await leaveParkSession(room.session.id, playerId);
    setRoom(null); localStorage.removeItem("dakarlife-park-room"); setMessage("Tu as quitté la table.");
  };
  const playerCount = room?.seats.filter((seat) => seat.role === "player").length ?? 0;
  const currentDama = room?.session.game_type === "dama" ? room.session.game_state as DamaState : dama;
  const currentLudo = room?.session.game_type === "ludo" ? room.session.game_state as LudoState : ludo;
  const seatNames = room
    ? Array.from({ length: room.session.max_players }, (_, seat) => room.seats.find((person) => person.seat === seat)?.player_name ?? `Place ${seat + 1}`)
    : names;
  return (
    <section>
      <div className="pr-10">
        <p className="text-[10px] font-bold tracking-[.22em] text-[#f2cd78]">PLACE DE LA RENAISSANCE</p>
        <h2 className="mt-2 text-2xl font-black tracking-tight">Le coin des joueurs</h2>
        <p className="mt-2 text-sm leading-relaxed text-white/65">Assieds-toi, invite quelqu’un près de toi et lance une partie. Ici, on joue pour le plaisir et la réputation.</p>
      </div>
      <div className="mt-4 flex items-center gap-2 rounded-xl bg-black/15 p-2 text-xs text-white/70"><UsersThree size={18} className="text-[#84c28e]" /><b className="text-white">{peopleHere}</b> au parc · {room ? `${playerCount}/${room.session.max_players} places occupées` : mode === "online" ? "tables en direct" : "partie locale"}</div>
      {onlineAvailable && <div className="mt-3 grid grid-cols-2 gap-1 rounded-xl bg-black/15 p-1">
        <button onClick={() => { setMode("online"); setRoom(null); }} className={`flex items-center justify-center gap-2 rounded-lg py-2 text-xs font-bold ${mode === "online" ? "bg-[#84c28e] text-[#1d3223]" : "text-white/60"}`}><WifiHigh size={16}/> En ligne</button>
        <button onClick={() => { setMode("local"); setRoom(null); }} className={`flex items-center justify-center gap-2 rounded-lg py-2 text-xs font-bold ${mode === "local" ? "bg-white text-[#333]" : "text-white/60"}`}><GameController size={16}/> Sur cet appareil</button>
      </div>}
      {mode === "online" && !room && <div className="mt-3 rounded-2xl border border-white/10 bg-[#25342b]/75 p-3">
        {invites.map(invite => <div key={invite.id} className="mb-2 rounded-xl bg-[#f2cd78]/15 p-3 text-xs"><b>{invite.sender_name}</b> t’invite au {invite.game_type === "dama" ? "Dama" : "Ludo"}.<div className="mt-2 flex gap-2"><button className="rounded-lg bg-[#f2cd78] px-3 py-2 font-black text-[#342719]" onClick={async()=>{ await answerParkInvitation(invite.id,true); enterRoom(invite.session_id); }}>Accepter</button><button className="rounded-lg bg-white/10 px-3 py-2" onClick={async()=>{ await answerParkInvitation(invite.id,false); setInvites(x=>x.filter(i=>i.id!==invite.id)); }}>Décliner</button></div></div>)}
        <button disabled={busy} onClick={createRoom} className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#f2cd78] px-4 py-3 text-sm font-black text-[#342719] disabled:opacity-50">{busy ? <SpinnerGap className="animate-spin"/> : <UserPlus/>} Créer une table publique</button>
        <p className="my-3 text-[10px] font-bold tracking-widest text-white/45">TABLES OUVERTES</p>
        <div className="space-y-2">{rooms.length ? rooms.map(({session,seats}) => { const count=seats.filter(s=>s.role==='player').length; return <div key={session.id} className="flex items-center gap-3 rounded-xl bg-white/7 p-3"><div className="grid h-9 w-9 place-items-center rounded-lg bg-white/10">{session.game_type==='dama'?'◼':'🎲'}</div><div className="min-w-0 flex-1"><b className="block text-xs">{session.game_type==='dama'?'Dama':'Ludo'} · {count}/{session.max_players}</b><span className="block truncate text-[10px] text-white/50">{seats.filter(s=>s.role==='player').map(s=>s.player_name).join(', ') || 'Table libre'}</span></div>{count < session.max_players && <button onClick={()=>enterRoom(session.id)} className="rounded-lg bg-[#84c28e] px-3 py-2 text-[10px] font-black text-[#1d3223]">Jouer</button>}<button title="Regarder" onClick={()=>enterRoom(session.id,true)} className="rounded-lg bg-white/10 p-2"><Eye size={16}/></button></div> }) : <p className="py-4 text-center text-xs text-white/45">Aucune table ouverte. Sois la première personne à t’asseoir.</p>}</div>
        <p className="mt-3 text-[11px] text-white/50">{message}</p>
      </div>}
      {room && <div className="mt-3 rounded-2xl border border-[#84c28e]/25 bg-[#203128]/85 p-3">
        <div className="flex items-center gap-2"><WifiHigh className="text-[#84c28e]"/><b className="text-xs">{room.session.status === 'waiting' ? 'En attente de joueurs' : room.session.status === 'finished' ? 'Partie terminée' : 'Partie en direct'}</b><button onClick={leaveRoom} className="ml-auto flex items-center gap-1 text-[10px] text-white/55"><SignOut/> Quitter</button></div>
        <div className="mt-3 grid grid-cols-4 gap-1">{Array.from({length:room.session.max_players},(_,seat)=>{const person=room.seats.find(s=>s.seat===seat);return <div key={seat} className={`rounded-lg p-2 text-center text-[9px] ${person?'bg-white/12':'border border-dashed border-white/15 text-white/35'}`}><span className="block truncate">{person?.player_name ?? 'Libre'}</span>{person?.player_id===playerId&&<b className="text-[#f2cd78]">TOI</b>}</div>})}</div>
        {room.session.status === 'waiting' && nearbyPlayers.filter(p=>!room.seats.some(s=>s.player_id===p.id)).length > 0 && <div className="mt-3 flex gap-2 overflow-x-auto">{nearbyPlayers.filter(p=>!room.seats.some(s=>s.player_id===p.id)).map(peer=><button key={peer.id} onClick={async()=>{const ok=await inviteToParkSession(room.session,playerId!,playerName,peer.id);setMessage(ok?`Invitation envoyée à ${peer.username}.`:'Invitation non envoyée.');}} className="shrink-0 rounded-lg bg-white/10 px-3 py-2 text-[10px]">Inviter {peer.username}</button>)}</div>}
        <p className="mt-2 text-[10px] text-white/45">{mySeat?.role==='spectator'?'Mode spectateur':room.session.status==='waiting'?`Encore ${room.session.max_players-playerCount} place(s) à remplir.`:canAct?'À toi de jouer.':'Tour d’un autre joueur.'}</p>
      </div>}
      <div className="my-4 grid grid-cols-2 gap-2 rounded-2xl bg-black/15 p-1.5">
        {([['dama', 'Dama · 2 joueurs'], ['ludo', 'Ludo · 2–4 joueurs']] as const).map(([id, label]) => <button disabled={!!room} key={id} onClick={() => setGame(id)} className={`rounded-xl px-3 py-3 text-xs font-black transition disabled:cursor-default ${game === id ? "bg-[#f2cd78] text-[#332619] shadow-md" : "text-white/65 hover:bg-white/10"}`}>{label}</button>)}
      </div>
      {game === "ludo" && !room && <div className="mb-3 flex gap-2"><span className="mr-auto flex items-center gap-2 text-xs text-white/60"><GameController size={17} /> taille de la table</span>{([2, 4] as const).map(count => <button key={count} onClick={() => setLudo(newLudo(count))} className={`rounded-lg px-3 py-1.5 text-xs font-bold ${ludo.players === count ? "bg-white text-[#333]" : "bg-white/10"}`}>{count} joueurs</button>)}</div>}
      <AnimatePresence mode="wait">
        <motion.div key={game} initial={{ opacity: 0, x: 16 }} animate={{ opacity: 1, x: 0 }} exit={{ opacity: 0, x: -16 }} transition={{ duration: .2 }}>
          {game === "dama" ? <DamaBoard state={currentDama} setState={commit} celebrate={onCelebrate} canAct={canAct} playerNames={seatNames} /> : <LudoBoard state={currentLudo} setState={commit} celebrate={onCelebrate} canAct={canAct} playerNames={seatNames} />}
        </motion.div>
      </AnimatePresence>
    </section>
  );
}
