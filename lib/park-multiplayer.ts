import { getSupabase, isDemo } from "./supabase";
import { newDama, newLudo, type DamaState, type LudoState } from "./park-games";

export type ParkGameKind = "dama" | "ludo";
export type ParkGameState = DamaState | LudoState;
export type ParkSession = {
  id: string;
  table_id: string;
  game_type: ParkGameKind;
  max_players: 2 | 4;
  status: "waiting" | "playing" | "finished";
  game_state: ParkGameState;
  version: number;
  host_id: string;
  created_at: string;
  updated_at: string;
};
export type ParkSeat = {
  session_id: string;
  player_id: string;
  player_name: string;
  seat: number | null;
  role: "player" | "spectator";
  last_seen: string;
};
export type ParkInvitation = {
  id: string;
  session_id: string;
  sender_id: string;
  recipient_id: string;
  sender_name: string;
  game_type: ParkGameKind;
  status: "pending" | "accepted" | "declined";
  created_at: string;
};
export type ParkRoom = { session: ParkSession; seats: ParkSeat[] };

const initialState = (game: ParkGameKind, players: 2 | 4): ParkGameState =>
  game === "dama" ? newDama() : newLudo(players);

export async function createParkSession(
  game: ParkGameKind,
  players: 2 | 4,
  playerId: string,
  playerName: string,
) {
  const supabase = await getSupabase();
  if (!supabase) return null;
  const { data, error } = await supabase
    .from("park_game_sessions")
    .insert({
      table_id: `renaissance-${game}`,
      game_type: game,
      max_players: game === "dama" ? 2 : players,
      status: "waiting",
      game_state: initialState(game, game === "dama" ? 2 : players),
      host_id: playerId,
    })
    .select("*")
    .single();
  if (error || !data) return null;
  const { error: seatError } = await supabase.from("park_game_participants").insert({
    session_id: data.id,
    player_id: playerId,
    player_name: playerName,
    seat: 0,
    role: "player",
  });
  if (seatError) return null;
  return data as ParkSession;
}

export async function listParkSessions(game: ParkGameKind): Promise<ParkRoom[]> {
  const supabase = await getSupabase();
  if (!supabase) return [];
  const { data: sessions } = await supabase
    .from("park_game_sessions")
    .select("*")
    .eq("game_type", game)
    .in("status", ["waiting", "playing"])
    .order("updated_at", { ascending: false })
    .limit(12);
  if (!sessions?.length) return [];
  const ids = sessions.map((session) => session.id);
  const { data: seats } = await supabase
    .from("park_game_participants")
    .select("session_id,player_id,player_name,seat,role,last_seen")
    .in("session_id", ids);
  return sessions.map((session) => ({
    session: session as ParkSession,
    seats: ((seats ?? []) as ParkSeat[]).filter((seat) => seat.session_id === session.id),
  }));
}

export async function fetchParkRoom(sessionId: string): Promise<ParkRoom | null> {
  const supabase = await getSupabase();
  if (!supabase) return null;
  const [{ data: session }, { data: seats }] = await Promise.all([
    supabase.from("park_game_sessions").select("*").eq("id", sessionId).maybeSingle(),
    supabase.from("park_game_participants").select("session_id,player_id,player_name,seat,role,last_seen").eq("session_id", sessionId).order("seat"),
  ]);
  return session ? { session: session as ParkSession, seats: (seats ?? []) as ParkSeat[] } : null;
}

export async function joinParkSession(
  sessionId: string,
  playerId: string,
  playerName: string,
  spectate = false,
): Promise<ParkRoom | null> {
  const supabase = await getSupabase();
  if (!supabase) return null;
  const room = await fetchParkRoom(sessionId);
  if (!room) return null;
  const existing = room.seats.find((seat) => seat.player_id === playerId);
  if (!existing) {
    const occupied = new Set(room.seats.filter((seat) => seat.role === "player").map((seat) => seat.seat));
    let seat: number | null = null;
    if (!spectate)
      for (let i = 0; i < room.session.max_players; i++)
        if (!occupied.has(i)) { seat = i; break; }
    const role = seat === null ? "spectator" : "player";
    const { error } = await supabase.from("park_game_participants").insert({
      session_id: sessionId, player_id: playerId, player_name: playerName, seat, role,
    });
    if (error) return null;
  }
  const updated = await fetchParkRoom(sessionId);
  if (!updated) return null;
  const playerCount = updated.seats.filter((seat) => seat.role === "player").length;
  if (updated.session.status === "waiting" && playerCount >= updated.session.max_players)
    await supabase.from("park_game_sessions").update({ status: "playing" }).eq("id", sessionId).eq("status", "waiting");
  return fetchParkRoom(sessionId);
}

export async function publishParkState(session: ParkSession, gameState: ParkGameState) {
  const supabase = await getSupabase();
  if (!supabase) return false;
  const finished = "winner" in gameState && gameState.winner !== null;
  const { data, error } = await supabase
    .from("park_game_sessions")
    .update({ game_state: gameState, version: session.version + 1, status: finished ? "finished" : "playing", updated_at: new Date().toISOString() })
    .eq("id", session.id)
    .eq("version", session.version)
    .select("id")
    .maybeSingle();
  return !error && !!data;
}

export async function rematchParkSession(session: ParkSession) {
  const supabase = await getSupabase();
  if (!supabase) return false;
  const state = initialState(session.game_type, session.max_players);
  const { data } = await supabase.from("park_game_sessions")
    .update({ game_state: state, version: session.version + 1, status: "playing", updated_at: new Date().toISOString() })
    .eq("id", session.id).eq("version", session.version).select("id").maybeSingle();
  return !!data;
}

export async function leaveParkSession(sessionId: string, playerId: string) {
  const supabase = await getSupabase();
  if (!supabase) return;
  await supabase.from("park_game_participants").delete().eq("session_id", sessionId).eq("player_id", playerId);
}

export async function inviteToParkSession(
  session: ParkSession,
  senderId: string,
  senderName: string,
  recipientId: string,
) {
  const supabase = await getSupabase();
  if (!supabase) return false;
  const { error } = await supabase.from("park_game_invitations").insert({
    session_id: session.id, sender_id: senderId, recipient_id: recipientId,
    sender_name: senderName, game_type: session.game_type,
  });
  return !error;
}

export async function pendingParkInvitations(playerId: string): Promise<ParkInvitation[]> {
  const supabase = await getSupabase();
  if (!supabase) return [];
  const { data } = await supabase.from("park_game_invitations").select("*")
    .eq("recipient_id", playerId).eq("status", "pending").order("created_at", { ascending: false });
  return (data ?? []) as ParkInvitation[];
}

export async function answerParkInvitation(invitationId: string, accept: boolean) {
  const supabase = await getSupabase();
  if (!supabase) return false;
  const { error } = await supabase.from("park_game_invitations")
    .update({ status: accept ? "accepted" : "declined" }).eq("id", invitationId);
  return !error;
}

export function subscribeParkRoom(sessionId: string, onChange: (room: ParkRoom | null) => void) {
  if (isDemo) return () => {};
  let stopped = false, timer: ReturnType<typeof setInterval> | null = null;
  let cleanup = () => {};
  (async () => {
    const supabase = await getSupabase();
    if (!supabase || stopped) return;
    const refresh = async () => { if (!stopped) onChange(await fetchParkRoom(sessionId)); };
    await refresh();
    const channel = supabase.channel(`park-room-${sessionId}`)
      .on("postgres_changes", { event: "*", schema: "public", table: "park_game_sessions", filter: `id=eq.${sessionId}` }, refresh)
      .on("postgres_changes", { event: "*", schema: "public", table: "park_game_participants", filter: `session_id=eq.${sessionId}` }, refresh)
      .subscribe();
    timer = setInterval(refresh, 12000);
    cleanup = () => { if (timer) clearInterval(timer); supabase.removeChannel(channel); };
  })();
  return () => { stopped = true; cleanup(); };
}
