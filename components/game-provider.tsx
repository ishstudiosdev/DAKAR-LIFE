"use client";
import { createContext, useContext, useEffect, useMemo, useRef, useState } from "react";
import { isDemo } from "@/lib/supabase";
import {
  ensureAuth,
  heartbeat,
  subscribeToOnlinePlayers,
  upsertPlayer,
  type OnlinePlayer,
} from "@/lib/multiplayer";
import { decayNeeds, needsThatCrossedWarning } from "@/lib/needs-decay";
import { settleRent } from "@/lib/rent";
import { coin } from "@/lib/sound";
import { playerKeepsakes } from "@/lib/player-keepsakes";
import { settleDailyExpenses, type ExpenseLine } from "@/lib/daily-expenses";
import { CLOTHING, clothingQuote } from "@/lib/clothing-shop";
import { beginClothingPurchase, finishClothingPurchase, refundClothingPurchase } from "@/lib/clothing-purchase";
import { VEHICLES, vehicle } from "@/lib/garage";
import { migrateGarage } from "@/lib/vehicle-migration";
import { beginVehiclePurchase, finishVehiclePurchase, refundVehiclePurchase } from "@/lib/vehicle-purchase";
export type Player = {
  pendingVehicle?: {id:string;cost:number};
  vehicleSerials?: Record<string,number>;
  pendingClothing?: {id: string; cost: number};
  clothingSerials?: Record<string, number>;
  startingOutfit?: { outfit: string; outfitColor: string };
  homeLights?: Record<string,boolean>;
  /** "Ta première journée à Dakar" progress; absent for players who never get it. */
  firstDay?: import("@/lib/first-day").FirstDay;
  homeLayout?: import('@/lib/home-layout').FurniturePlacement[];
  /** A separate furniture layout for each owned property. */
  homeLayouts?: Record<string, import('@/lib/home-layout').FurniturePlacement[]>;
  username: string;
  gender: string;
  skinTone: string;
  hairStyle: string;
  hairColor: string;
  facialHair: "none" | "moustache" | "goatee" | "beard";
  eyeShape: string;
  faceShape: string;
  bodyBuild: string;
  accessory: string;
  height: string;
  outfit: string;
  outfitColor: string;
  balance: number;
  hunger: number;
  energy: number;
  fun: number;
  social: number;
  hygiene: number;
  location: string;
  /** Home neighborhood id chosen at character creation (see lib/isometric-world). */
  neighborhood: string;
  home: string;
  ownedHomes?: string[];
  job: string;
  /** Career progression is independent from global player XP. */
  careerId?: string;
  careerXp?: number;
  careerPerformance?: number;
  careerSkills?: Record<string, number>;
  nextShiftAt?: string | null;
  lastShiftDate?: string | null;
  lastCatchKg?: number;
  bestCatchKg?: number;
  fishingQuality?: number;
  xp: number;
  inventory: string[];
  activeVehicle?: string;
  vehicleColors?: Record<string, string>;
  vehicleFuel?: Record<string, number>;
  vehicleCondition?: Record<string, number>;
  joined: boolean;
  days: number;
  achievements: string[];
  introSeen: boolean;
  homeVisited: boolean;
  background: string;
  sympathyBonus: boolean;
  isPresident: boolean;
  presidentMonth: string | null;
  lastLoginDate: string | null;
  /** Last day (YYYY-MM-DD, UTC = Dakar time) daily rent was settled. */
  lastRentDate: string | null;
  lastExpenseDate?: string | null;
  lastDailyExpenses?: ExpenseLine[];
  loginStreak: number;
};
const initial: Player = {
  username: "",
  gender: "Femme",
  skinTone: "#9b5e3c",
  hairStyle: "short",
  hairColor: "#1b0f08",
  facialHair: "none",
  eyeShape: "round",
  faceShape: "oval",
  bodyBuild: "normal",
  accessory: "none",
  height: "medium",
  outfit: "streetwear",
  outfitColor: "#2d6a4f",
  balance: 50000,
  hunger: 88,
  energy: 82,
  fun: 76,
  social: 70,
  hygiene: 90,
  location: "Centre Ville Park",
  neighborhood: "",
  home: "Chambre de bonne",
  ownedHomes: ["Chambre de bonne"],
  job: "Vendeur ambulant",
  careerId: undefined,
  careerXp: 0,
  careerPerformance: 50,
  careerSkills: {},
  nextShiftAt: null,
  lastShiftDate: null,
  xp: 0,
  inventory: [],
  activeVehicle: undefined,
  vehicleColors: {},
  vehicleFuel: {},
  vehicleCondition: {},
  joined: false,
  days: 1,
  achievements: ["Premier pas"],
  introSeen: false,
  homeVisited: false,
  background: "Classe moyenne",
  sympathyBonus: false,
  isPresident: false,
  presidentMonth: null,
  lastLoginDate: null,
  lastRentDate: null,
  lastExpenseDate: null,
  lastDailyExpenses: [],
  loginStreak: 0,
};
type Ctx = {
  purchaseLimitedVehicle: (id:string) => Promise<boolean>;
  purchaseLimitedClothing: (id: string) => Promise<boolean>;
  clothingBusy: boolean;
  player: Player;
  hydrated: boolean;
  /** Merge a patch, or a function of the latest state returning one (pure). */
  update: (p: Partial<Player> | ((x: Player) => Partial<Player>)) => void;
  toast: string;
  notify: (s: string) => void;
  spend: (n: number) => boolean;
  earn: (n: number) => void;
  supabaseId: string | null;
  onlinePlayers: OnlinePlayer[];
  isDemo: boolean;
};
const GameContext = createContext<Ctx | null>(null);
export function GameProvider({ children }: { children: React.ReactNode }) {
  const [clothingBusy, setClothingBusy] = useState(false);
  const clothingLock = useRef(false);
  const [player, setPlayer] = useState(initial);
  const [hydrated, setHydrated] = useState(false);
  const [toast, setToast] = useState("");
  const [supabaseId, setSupabaseId] = useState<string | null>(null);
  const [onlinePlayers, setOnlinePlayers] = useState<OnlinePlayer[]>([]);
  const playerRef = useRef(player);
  playerRef.current = player;

  useEffect(() => {
    try {
      const character = localStorage.getItem("dakarlife-character-v3");
      const progress = localStorage.getItem("dakarlife-player");
      const saved = progress ? JSON.parse(progress) : {};
      if (character)
        setPlayer(migrateGarage({
          ...initial,
          ...JSON.parse(character),
          ...saved,
          ...playerKeepsakes(saved, JSON.parse(character)),
          joined: true,
        }));
      else
        setPlayer(migrateGarage({
          ...initial,
          ...saved,
          username: "",
          joined: false,
          introSeen: false,
        }));
    } catch {
      setPlayer(initial);
    } finally {
      setHydrated(true);
    }
  }, []);
  useEffect(() => {
    if (hydrated)
      localStorage.setItem("dakarlife-player", JSON.stringify(player));
  }, [player, hydrated]);

  // Daily rent: settled once per real day on the first load of that day,
  // whichever page the player opens.
  const rentChecked = useRef(false);
  useEffect(() => {
    if (!hydrated || !player.joined || rentChecked.current) return;
    rentChecked.current = true;
    const today = new Date().toISOString().slice(0, 10);
    const rent = settleRent(
      player.home,
      player.balance,
      player.lastRentDate,
      today,
    );
    if (!rent) return;
    setPlayer((x) => ({
      ...x,
      balance: x.balance - rent.paid,
      lastRentDate: rent.lastRentDate,
    }));
    if (rent.due)
      notify(
        rent.paid < rent.due
          ? `Loyer impayé : il manquait ${money(rent.due - rent.paid)} pour ${player.home}.`
          : `Loyer payé : -${money(rent.paid)} pour ${player.home}.`,
      );
  }, [hydrated, player.joined]);

  // Food, utilities, phone and transport make every salary meaningful. Like
  // rent, living costs settle once per real Dakar day and never back-charge.
  const expensesChecked = useRef(false);
  useEffect(() => {
    if (!hydrated || !player.joined || expensesChecked.current) return;
    expensesChecked.current = true;
    const today = new Date().toISOString().slice(0, 10);
    const result = settleDailyExpenses(
      player.balance,
      player.lastExpenseDate,
      today,
      !!player.activeVehicle,
      player.activeVehicle ? vehicle(player.activeVehicle).upkeep : 900,
    );
    if (!result) return;
    setPlayer((current) => ({
      ...current,
      balance: Math.max(0, current.balance - Math.min(current.balance, result.due)),
      lastExpenseDate: result.lastExpenseDate,
      lastDailyExpenses: result.lines,
    }));
    if (result.due)
      notify(
        result.paid < result.due
          ? `Charges du jour partiellement payées : ${money(result.paid)}.`
          : `Charges du jour réglées : -${money(result.paid)}.`,
      );
  }, [hydrated, player.joined]);

  // Decay needs every 60s and warn once when any need newly crosses below
  // the threshold (not on every subsequent tick while it stays low).
  useEffect(() => {
    if (!hydrated) return;
    const needLabels: Record<string, string> = {
      hunger: "Faim",
      energy: "Énergie",
      fun: "Humeur",
      social: "Social",
      hygiene: "Hygiène",
    };
    const t = setInterval(() => {
      setPlayer((x) => {
        const before = {
          hunger: x.hunger,
          energy: x.energy,
          fun: x.fun,
          social: x.social,
          hygiene: x.hygiene,
        };
        const after = decayNeeds(before);
        const crossed = needsThatCrossedWarning(before, after);
        if (crossed.length) {
          setToast(
            `Attention : ${crossed.map((k) => needLabels[k]).join(", ")} en baisse !`,
          );
          setTimeout(() => setToast(""), 3200);
        }
        return { ...x, ...after };
      });
    }, 60000);
    return () => clearInterval(t);
  }, [hydrated]);

  // Real-time multiplayer sync (no-op in demo mode without Supabase creds).
  useEffect(() => {
    if (isDemo || !hydrated || !player.joined) return;
    let stopped = false;
    let unsubscribe = () => {};
    (async () => {
      const uid = await ensureAuth();
      if (!uid || stopped) return;
      setSupabaseId(uid);
      await upsertPlayer(uid, playerRef.current);
      unsubscribe = subscribeToOnlinePlayers(setOnlinePlayers);
    })();
    return () => {
      stopped = true;
      unsubscribe();
    };
  }, [hydrated, player.joined]);

  useEffect(() => {
    if (isDemo || !supabaseId) return;
    const t = setInterval(() => heartbeat(supabaseId, playerRef.current.location), 20000);
    return () => clearInterval(t);
  }, [supabaseId]);

  useEffect(() => {
    if (isDemo || !supabaseId) return;
    heartbeat(supabaseId, player.location);
  }, [player.location, supabaseId]);

  const update = (change: Partial<Player> | ((x: Player) => Partial<Player>)) =>
    setPlayer((x) => {
      const patch = typeof change === "function" ? change(x) : change;
      const next = { ...x, ...patch };
      if (patch.joined === true && !x.joined)
        next.startingOutfit = { outfit: next.outfit, outfitColor: next.outfitColor };
      if (patch.joined === true)
        localStorage.setItem(
          "dakarlife-character-v3",
          JSON.stringify({
            username: next.username,
            gender: next.gender,
            skinTone: next.skinTone,
            hairStyle: next.hairStyle,
            hairColor: next.hairColor,
            facialHair: next.facialHair,
            eyeShape: next.eyeShape,
            faceShape: next.faceShape,
            bodyBuild: next.bodyBuild,
            accessory: next.accessory,
            height: next.height,
            outfit: next.outfit,
            outfitColor: next.outfitColor,
            location: next.location,
            neighborhood: next.neighborhood,
            job: next.job,
            background: next.background,
            balance: next.balance,
            sympathyBonus: next.sympathyBonus,
          }),
        );
      return next;
    });
  const notify = (s: string) => {
    setToast(s);
    setTimeout(() => setToast(""), 3200);
  };
  const purchaseLimitedClothing = async (id: string): Promise<boolean> => {
    if (clothingLock.current) return false;
    clothingLock.current = true;
    setClothingBusy(true);
    // Persist the debit and pending receipt together before the network call.
    // A lost response/reload resumes the same server receipt, not a second sale.
    const commit = (patch: Partial<Player>) => {
      const next = {...playerRef.current, ...patch};
      localStorage.setItem("dakarlife-player", JSON.stringify(next));
      playerRef.current = next;
      setPlayer(next);
    };
    try {
      const item = CLOTHING.find(p => p.id === id && p.editionSize);
      if (!item) return false;
      const current = playerRef.current;
      if (current.pendingVehicle) { notify("Termine d’abord l’achat en attente au garage."); return false; }
      if (current.pendingClothing && current.pendingClothing.id !== id) {
        notify("Termine d’abord l’achat en attente dans la boutique."); return false;
      }
      if (current.inventory.includes(id)) {
        commit({outfit: item.outfit, outfitColor: item.outfitColor}); return true;
      }
      if (!current.pendingClothing) {
        const quote = clothingQuote(id, current.inventory, current.balance);
        if (!quote.ok) { notify(quote.reason); return false; }
        commit(beginClothingPurchase(current, item));
      }
      const response = await fetch("/api/clothing", {
        method: "POST", headers: {"Content-Type": "application/json"},
        body: JSON.stringify({itemId: id, balance: item.price}),
      });
      const result = await response.json();
      const latest = playerRef.current;
      if (result.ok) {
        commit(finishClothingPurchase(latest, item, result.serial));
        coin(); notify(`${item.name} · exemplaire n° ${result.serial}/${item.editionSize}.`);
        return true;
      }
      if (!result.retry) {
        commit(refundClothingPurchase(latest, id));
      }
      notify(result.reason || "Achat en attente. Rouvre la boutique pour réessayer.");
      return false;
    } catch {
      notify("Connexion interrompue : ton achat est en attente. Réessaie dans la boutique, sans second débit.");
      return false;
    } finally { clothingLock.current = false; setClothingBusy(false); }
  };
  const purchaseLimitedVehicle = async (id:string):Promise<boolean> => {
    if(clothingLock.current)return false;
    clothingLock.current=true;setClothingBusy(true);
    const commit=(next:Player)=>{localStorage.setItem("dakarlife-player",JSON.stringify(next));playerRef.current=next;setPlayer(next);};
    try{
      const item=VEHICLES.find(p=>p.id===id);
      if(!item)return false;
      const current=playerRef.current;
      if(current.pendingClothing){notify("Termine d’abord l’achat en attente à l’atelier.");return false;}
      if(current.pendingVehicle&&current.pendingVehicle.id!==id){notify("Termine d’abord l’achat en attente au garage.");return false;}
      if(current.inventory.includes(id)){commit({...current,activeVehicle:id});return true;}
      if(VEHICLES.some(car=>car.model===item.model&&current.inventory.includes(car.id))){notify("Tu possèdes déjà ce modèle. Un seul exemplaire par modèle.");return false;}
      if(!current.pendingVehicle){
        if(!Number.isFinite(current.balance)||current.balance<item.price){notify("Il te manque des VCFA pour ce véhicule.");return false;}
        commit(beginVehiclePurchase(current,item));
      }
      const response=await fetch("/api/vehicles",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({itemId:id,balance:item.price})});
      const result=await response.json();
      if(result.ok){commit(finishVehiclePurchase(playerRef.current,item,result.serial));coin();notify(item.editionSize?`${item.name} · exemplaire n° ${result.serial}/${item.editionSize}.`:`${item.name} est maintenant dans ton garage.`);return true;}
      if(!result.retry)commit(refundVehiclePurchase(playerRef.current,id));
      notify(result.reason||"Achat en attente. Réessaie au garage.");return false;
    }catch{notify("Connexion interrompue : reprends ton achat au garage, sans second débit.");return false;}
    finally{clothingLock.current=false;setClothingBusy(false);}
  };
  const value = useMemo(
    () => ({
      player,
      hydrated,
      update,
      toast,
      notify,
      supabaseId,
      onlinePlayers,
      isDemo,
      purchaseLimitedClothing,
      purchaseLimitedVehicle,
      clothingBusy,
      spend: (n: number) => {
        if (player.balance < n) {
          notify("Ton solde est trop bas pour cette action.");
          return false;
        }
        setPlayer((x) => ({ ...x, balance: x.balance - n }));
        return true;
      },
      earn: (n: number) => {
        if (n > 0) coin();
        setPlayer((x) => ({
          ...x,
          balance: x.balance + (x.isPresident ? Math.round(n * 1.1) : n),
        }));
      },
    }),
    [player, hydrated, toast, supabaseId, onlinePlayers, clothingBusy],
  );
  return (
    <GameContext.Provider value={value}>
      {children}
      {toast && (
        <div className="game-toast fixed left-1/2 top-5 z-[90] flex w-[min(92vw,420px)] -translate-x-1/2 items-center gap-3 rounded-2xl border border-white/15 bg-[#2a1810]/95 px-4 py-3 text-sm font-bold text-white shadow-2xl backdrop-blur-xl">
          <span className="grid h-8 w-8 shrink-0 place-items-center rounded-xl bg-[#e8a045] text-black">
            ✦
          </span>
          {toast}
        </div>
      )}
    </GameContext.Provider>
  );
}
export function useGame() {
  const v = useContext(GameContext);
  if (!v) throw Error("GameProvider missing");
  return v;
}
export const money = (n: number) =>
  new Intl.NumberFormat("fr-FR").format(n) + " VCFA";
/** Player level: one level per 150 XP, starting at 1. */
export const levelFor = (xp: number) => Math.floor(xp / 150) + 1;
