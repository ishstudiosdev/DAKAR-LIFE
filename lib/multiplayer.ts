import { getSupabase, isDemo } from "./supabase";
import {encodeFace,type FacialFeatures} from './facial-features';

type PlayerAppearance = {
  facialFeatures?: Partial<FacialFeatures>;
  username: string;
  location: string;
  skinTone: string;
  hairStyle: string;
  hairColor: string;
  eyeShape: string;
  height: string;
  outfit: string;
  outfitColor: string;
  balance: number;
  energy: number;
  hunger: number;
  fun: number;
  social: number;
  hygiene: number;
  job: string;
  background: string;
  isPresident: boolean;
};

export type OnlinePlayer = {
  luxury_equipped?: import('./luxury').LuxuryLoadout;
  id: string;
  username: string;
  location_name: string;
  skin_tone: string;
  is_president: boolean;
  last_seen: string;
  cfa_balance: number;
  job_name: string | null;
  hair_style: string;
  hair_color: string;
  eye_shape: string;
  height: string;
  outfit: string;
  outfit_color: string;
  position_x: number;
  position_z: number;
  space_name: string;
};

let authUid: string | null = null;
let authPending: Promise<string | null> | null = null;

export function ensureAuth(): Promise<string | null> {
  if (!authPending) authPending = establishAuth().finally(() => { authPending = null; });
  return authPending;
}

async function establishAuth(): Promise<string | null> {
  if (isDemo) return null;
  if (authUid) return authUid;
  const supabase = await getSupabase();
  if (!supabase) return null;
  const { data } = await supabase.auth.getSession();
  if (data.session?.user?.id) {
    authUid = data.session.user.id;
    return authUid;
  }
  const { data: signed, error } = await supabase.auth.signInAnonymously();
  if (error || !signed.user) return null;
  authUid = signed.user.id;
  return authUid;
}

export function playerAppearancePatch(p:Pick<PlayerAppearance,'skinTone'|'hairStyle'|'hairColor'|'eyeShape'|'outfit'|'outfitColor'|'facialFeatures'>) {
  return {skin_tone:p.skinTone,hair_style:p.hairStyle,hair_color:p.hairColor,eye_shape:p.facialFeatures ? encodeFace(p.facialFeatures) : p.eyeShape,outfit:p.outfit,outfit_color:p.outfitColor};
}

/** Update only appearance, never overwrite live balances/needs from a preview. */
export async function updatePlayerAppearance(id:string,p:PlayerAppearance) {
  if(isDemo)return;
  const supabase=await getSupabase();if(!supabase)return;
  const {error}=await supabase.from('players').update(playerAppearancePatch(p)).eq('id',id);
  if(error)throw error;
}

export function playerToRow(id: string, p: PlayerAppearance) {
  return {
    id,
    username: p.username || "Dakarois",
    location_name: p.location,
    ...playerAppearancePatch(p),
    height: p.height,
    cfa_balance: p.balance,
    energy: p.energy,
    hunger: p.hunger,
    fun: p.fun,
    social: p.social,
    hygiene: p.hygiene,
    job_name: p.job,
    background: p.background,
    is_president: p.isPresident ?? false,
    last_seen: new Date().toISOString(),
  };
}

export async function upsertPlayer(id: string, p: PlayerAppearance) {
  const supabase = await getSupabase();
  if (!supabase) return;
  await supabase.from("players").upsert(playerToRow(id, p), { onConflict: "id" });
}

export async function heartbeat(id: string, location: string, position?: [number, number], space?: string) {
  const supabase = await getSupabase();
  if (!supabase) return;
  const patch: Record<string, string | number> = { location_name: location, last_seen: new Date().toISOString() };
  if (space) patch.space_name = space;
  if (position) {
    patch.position_x = Number(position[0].toFixed(2));
    patch.position_z = Number(position[1].toFixed(2));
  }
  await supabase
    .from("players")
    .update(patch)
    .eq("id", id);
}

export function subscribeToOnlinePlayers(
  onChange: (players: OnlinePlayer[]) => void,
) {
  if (isDemo) return () => {};
  let stopped = false;
  let unsub = () => {};
  (async () => {
    const supabase = await getSupabase();
    if (!supabase || stopped) return;
    const refresh = async () => {
      const cutoff = new Date(Date.now() - 2 * 60 * 1000).toISOString();
      const { data } = await supabase
        .from("players")
        .select(
          "id,username,location_name,skin_tone,is_president,last_seen,cfa_balance,job_name,hair_style,hair_color,eye_shape,height,outfit,outfit_color,position_x,position_z,space_name,luxury_equipped",
        )
        .gte("last_seen", cutoff);
      onChange((data as OnlinePlayer[]) ?? []);
    };
    refresh();
    const channel = supabase
      .channel("players-presence")
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "players" },
        refresh,
      )
      .subscribe();
    const poll = setInterval(refresh, 30000);
    unsub = () => {
      clearInterval(poll);
      supabase.removeChannel(channel);
    };
  })();
  return () => {
    stopped = true;
    unsub();
  };
}

export type ChatMessage = {
  id: number;
  player_id: string;
  author_name: string;
  author_skin_tone: string;
  content: string;
  created_at: string;
};

export type FriendshipStatus = "none" | "outgoing" | "incoming" | "friends";

export async function friendshipStatus(me: string, peer: string): Promise<FriendshipStatus> {
  const supabase = await getSupabase();
  if (!supabase) return "none";
  const { data } = await supabase
    .from("friendships")
    .select("requester,addressee,status")
    .or(`and(requester.eq.${me},addressee.eq.${peer}),and(requester.eq.${peer},addressee.eq.${me})`)
    .maybeSingle();
  if (!data) return "none";
  if (data.status === "accepted") return "friends";
  return data.requester === me ? "outgoing" : "incoming";
}

export async function requestFriend(me: string, peer: string) {
  const supabase = await getSupabase();
  if (!supabase || me === peer) return false;
  const { error } = await supabase.from("friendships").insert({ requester: me, addressee: peer });
  return !error;
}

export async function acceptFriend(me: string, peer: string) {
  const supabase = await getSupabase();
  if (!supabase) return false;
  const { error } = await supabase
    .from("friendships")
    .update({ status: "accepted", accepted_at: new Date().toISOString() })
    .eq("requester", peer)
    .eq("addressee", me)
    .eq("status", "pending");
  return !error;
}

export async function fetchRecentMessages(location: string) {
  const supabase = await getSupabase();
  if (!supabase) return [] as ChatMessage[];
  const { data } = await supabase
    .from("messages")
    .select("id,player_id,author_name,author_skin_tone,content,created_at")
    .eq("location_name", location)
    .order("created_at", { ascending: true })
    .limit(80);
  return (data as ChatMessage[]) ?? [];
}

export async function sendMessage(
  playerId: string,
  location: string,
  author: string,
  skinTone: string,
  content: string,
) {
  const supabase = await getSupabase();
  if (!supabase) return;
  await supabase.from("messages").insert({
    player_id: playerId,
    location_id: null,
    location_name: location,
    author_name: author,
    author_skin_tone: skinTone,
    content,
  });
}

export function subscribeToMessages(
  location: string,
  onInsert: (m: ChatMessage) => void,
) {
  if (isDemo) return () => {};
  let stopped = false;
  let unsub = () => {};
  (async () => {
    const supabase = await getSupabase();
    if (!supabase || stopped) return;
    const channel = supabase
      .channel(`messages-${location}`)
      .on(
        "postgres_changes",
        {
          event: "INSERT",
          schema: "public",
          table: "messages",
          filter: `location_name=eq.${location}`,
        },
        (payload) => onInsert(payload.new as ChatMessage),
      )
      .subscribe();
    unsub = () => supabase.removeChannel(channel);
  })();
  return () => {
    stopped = true;
    unsub();
  };
}

export function currentElectionMonth() {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}`;
}

export type Candidate = {
  id: number;
  election_month: string;
  player_id: string;
  name: string;
  party: string;
  color: string;
};

export async function ensureElection(month: string) {
  const supabase = await getSupabase();
  if (!supabase) return;
  const { data } = await supabase
    .from("elections")
    .select("id")
    .eq("month", Number(month.split("-")[1]))
    .eq("year", Number(month.split("-")[0]))
    .maybeSingle();
  if (!data) {
    await supabase.from("elections").insert({
      month: Number(month.split("-")[1]),
      year: Number(month.split("-")[0]),
    });
  }
}

export async function fetchCandidates(month: string) {
  const supabase = await getSupabase();
  if (!supabase) return [] as Candidate[];
  const { data } = await supabase
    .from("candidates")
    .select("id,election_month,player_id,name,party,color")
    .eq("election_month", month);
  return (data as Candidate[]) ?? [];
}

export async function registerCandidate(
  month: string,
  playerId: string,
  name: string,
  party: string,
  color: string,
) {
  const supabase = await getSupabase();
  if (!supabase) return { error: "demo" };
  const { error } = await supabase
    .from("candidates")
    .insert({ election_month: month, player_id: playerId, name, party, color });
  return { error: error?.message };
}

export async function castVote(
  month: string,
  playerId: string,
  candidateId: number,
) {
  const supabase = await getSupabase();
  if (!supabase) return { error: "demo" };
  const { error } = await supabase
    .from("election_votes")
    .insert({ election_month: month, player_id: playerId, candidate_id: candidateId });
  return { error: error?.message };
}

export async function fetchVoteCounts(month: string) {
  const supabase = await getSupabase();
  if (!supabase) return {} as Record<number, number>;
  const { data } = await supabase
    .from("election_votes")
    .select("candidate_id")
    .eq("election_month", month);
  const counts: Record<number, number> = {};
  for (const row of data ?? []) {
    const id = (row as { candidate_id: number }).candidate_id;
    counts[id] = (counts[id] ?? 0) + 1;
  }
  return counts;
}

export async function hasVoted(month: string, playerId: string) {
  const supabase = await getSupabase();
  if (!supabase) return false;
  const { data } = await supabase
    .from("election_votes")
    .select("player_id")
    .eq("election_month", month)
    .eq("player_id", playerId)
    .maybeSingle();
  return !!data;
}

export function subscribeToElection(month: string, onChange: () => void) {
  if (isDemo) return () => {};
  let stopped = false;
  let unsub = () => {};
  (async () => {
    const supabase = await getSupabase();
    if (!supabase || stopped) return;
    const channel = supabase
      .channel(`election-${month}`)
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "election_votes" },
        onChange,
      )
      .on(
        "postgres_changes",
        { event: "*", schema: "public", table: "candidates" },
        onChange,
      )
      .subscribe();
    unsub = () => supabase.removeChannel(channel);
  })();
  return () => {
    stopped = true;
    unsub();
  };
}

export async function crownPresident(
  month: string,
  winnerPlayerId: string,
) {
  const supabase = await getSupabase();
  if (!supabase) return;
  await supabase
    .from("elections")
    .update({ winner: winnerPlayerId })
    .eq("month", Number(month.split("-")[1]))
    .eq("year", Number(month.split("-")[0]));
  await supabase
    .from("players")
    .update({ is_president: false, president_month: null })
    .eq("president_month", month);
  await supabase
    .from("players")
    .update({ is_president: true, president_month: month })
    .eq("id", winnerPlayerId);
}
