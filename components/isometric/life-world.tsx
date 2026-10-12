"use client";
import dynamic from "next/dynamic";
import Link from "next/link";
import { useEffect, useRef, useState, useMemo } from "react";
import {
  DECOR,
  savedLayout,
  placementError,
  type FurniturePlacement,
} from "@/lib/home-layout";
import { HomeEditor } from "./home-editor";
import { FurnitureShopPanel } from "./furniture-shop-panel";
import { ClothingShopPanel } from "./clothing-shop-panel";
import { clothingQuote } from "@/lib/clothing-shop";
import { furnitureQuote } from "@/lib/furniture-shop";
import { AnimatePresence, motion } from "motion/react";
import { levelFor, money, useGame } from "../game-provider";
import { Avatar, type AvatarAppearance } from "../avatar/avatar";
import { DailyBonus } from "../daily-bonus";
import { CulturalEventsHud } from "../cultural-events";
import { heartbeat } from "@/lib/multiplayer";
import { getJobSalary } from "@/lib/job-salary";
import {
  isMuted,
  onMuteChange,
  setAmbience,
  setMuted,
  unlockAudio,
} from "@/lib/sound";
import { HOME_OBJECTS, type HomeObject } from "@/lib/home-objects";
import {
  CAR_ID,
  CAR_PRICE,
  buildCity,
  district,
  districtAt,
  entrance,
  findPlace,
  homePlace,
  resolveNeighborhood,
  type NeighborhoodId,
  type Point,
  type Place,
  type RidePlan,
} from "@/lib/isometric-world";
import { TravelMenu, type Trip } from "./travel-menu";
import { currentHour, dayPhase, PHASE_LABEL } from "@/lib/daytime";
const Scene = dynamic(() => import("./scene"), {
  ssr: false,
  loading: () => (
    <div className="absolute inset-0 grid place-items-center bg-[#ead8b8] text-[#65462e]">
      <div className="text-center">
        <p className="text-3xl font-black">DAKAR LIFE</p>
        <p className="mt-3 animate-pulse">Ton quartier se réveille…</p>
      </div>
    </div>
  ),
});
const VoiceRoom = dynamic(
  () => import("../voice-room").then((m) => m.VoiceRoom),
  { ssr: false },
);
type Activity = {
  label: string;
  end: number;
  duration: number;
  effect: "work" | "eat" | "sleep" | "wash" | "relax";
  furniture?: string;
};
const meters = [
  ["🍖", "hunger", "Faim", "#df9560"],
  ["🔋", "energy", "Énergie", "#6cadd1"],
  ["🎉", "fun", "Humeur", "#b78dc6"],
  ["👥", "social", "Social", "#7bb484"],
  ["🚿", "hygiene", "Hygiène", "#70bcb0"],
] as const;
export function LifeWorld() {
  const game = useGame(),
    { player, update, notify, spend, earn, onlinePlayers, supabaseId, isDemo } =
      game;
  const homeHood = resolveNeighborhood(player.neighborhood, player.location);
  const home = homePlace(homeHood);
  const homeName = district(homeHood).name;
  const shopPlace = findPlace("furniture")!;
  const city = useMemo(() => buildCity(homeHood), [homeHood]);
  // The district under the player's feet; the city is one connected map.
  const [hood, setHood] = useState<NeighborhoodId>(homeHood);
  const hoodName = district(hood).name;
  const ownsCar = player.inventory.includes(CAR_ID);
  const [ride, setRide] = useState<
    (RidePlan & { id: number; place: Place | null }) | null
  >(null);
  const [rideStage, setRideStage] = useState<{
    stage: "walk" | "wait" | "aboard";
    kind: RidePlan["kind"];
    label: string;
  } | null>(null);
  const [inside, setInside] = useState(true),
    [angle, setAngle] = useState(0),
    [zoom, setZoom] = useState(0.95),
    [focus, setFocus] = useState(0),
    [destination, setDestination] = useState<string | null>(null);
  const [shop, setShop] = useState(false);
  const [shopSelection, setShopSelection] = useState<string | null>(null);
  const [outsideSpawn, setOutsideSpawn] = useState<Point>(() =>
    entrance(home),
  );
  const purchased = useRef(new Set<string>());
  const [place, setPlace] = useState<Place | null>(null),
    [area, setArea] = useState(`Chez toi · ${homeName}`),
    [menu, setMenu] = useState(false),
    [profile, setProfile] = useState(false),
    [activity, setActivity] = useState<Activity | null>(null),
    [now, setNow] = useState(Date.now()),
    [celebrate, setCelebrate] = useState(false);
  const position = useRef<Point>({ x: 5, y: 6 }),
    latest = useRef(game);
  latest.current = game;
  const completed = useRef<Activity | null>(null),
    actionLock = useRef(false);
  const restored = useRef(0);
  const layout = useMemo(
    () => savedLayout(player.homeLayout, player.inventory),
    [player.homeLayout, player.inventory],
  );
  const [draft, setDraft] = useState<FurniturePlacement[] | null>(null);
  const [candidate, setCandidate] = useState<FurniturePlacement | null>(null);
  const placementIssue = candidate
    ? placementError(draft ?? layout, candidate, position.current)
    : null;
  const openEditor = () => {
    if (actionLock.current) return;
    setPlace(null);
    setMenu(false);
    setProfile(false);
    setDestination(null);
    setDraft(layout.map((p) => ({ ...p })));
    setCandidate(null);
  };
  const [selectedHome, setSelectedHome] = useState<HomeObject | null>(null);
  const [selectedDecor, setSelectedDecor] = useState<string | null>(null);
  const useFurniture = (object: HomeObject) => {
    if (actionLock.current) return;
    setPlace(null);
    setDestination(null);
    requestAnimationFrame(() => setDestination("home:" + object.id));
  };
  const useDecor = (id: string) => {
    if (actionLock.current) return;
    setPlace(null);
    setDestination(null);
    requestAnimationFrame(() => setDestination("decor:" + id));
  };
  const onPosition = (p: Point) => {
    position.current = p;
    if (!inside && !shop) {
      const here = districtAt(p).id;
      setHood((h) => (h === here ? h : here));
    }
    const next = shop
      ? "Maison & Teranga · Chez Moussa"
      : inside
        ? `Chez toi · ${homeName}`
        : hoodName;
    setArea((a) => (a === next ? a : next));
  };
  const [soundOff, setSoundOff] = useState(isMuted);
  useEffect(() => onMuteChange(setSoundOff), []);
  // Audio needs a user gesture before it may start.
  useEffect(() => {
    const unlock = () => unlockAudio();
    window.addEventListener("pointerdown", unlock);
    window.addEventListener("keydown", unlock);
    return () => {
      window.removeEventListener("pointerdown", unlock);
      window.removeEventListener("keydown", unlock);
      setAmbience(null);
    };
  }, []);
  // Outdoor ambience follows the district you walk into; homes and shops are quiet.
  useEffect(() => {
    setAmbience(inside || shop ? null : hood);
  }, [inside, shop, hood]);
  // Crossing into another district updates where you are (chat rooms etc.).
  useEffect(() => {
    if (!inside && !shop && latest.current.player.location !== hoodName)
      update({ location: hoodName });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [hoodName, inside, shop]);
  useEffect(() => {
    const id = setInterval(() => setNow(Date.now()), 250);
    return () => clearInterval(id);
  }, []);
  useEffect(() => {
    if (activity && activity.effect !== "work") {
      const effect = activity.effect,
        key =
          effect === "eat"
            ? "hunger"
            : effect === "sleep"
              ? "energy"
              : effect === "relax"
                ? "fun"
                : "hygiene";
      const gain =
        effect === "eat"
          ? 30
          : effect === "sleep"
            ? 35
            : effect === "relax"
              ? 25
              : 40;
      const target = Math.floor(
        gain *
          Math.max(
            0,
            Math.min(1, 1 - (activity.end - now) / activity.duration),
          ),
      );
      if (target > restored.current) {
        const g = latest.current;
        g.update({
          [key]: Math.min(100, g.player[key] + target - restored.current),
        });
        restored.current = target;
      }
    }
    if (!activity || now < activity.end || completed.current === activity)
      return;
    completed.current = activity;
    const g = latest.current;
    if (activity.effect === "work") {
      const salary = getJobSalary(g.player.job);
      g.earn(salary);
      g.update({
        xp: g.player.xp + 25,
        energy: Math.max(0, g.player.energy - 12),
        hunger: Math.max(0, g.player.hunger - 8),
      });
      g.notify(`Jërejëf ! +${money(salary)} pour ton travail.`);
    }
    setActivity(null);
    actionLock.current = false;
    setCelebrate(true);
  }, [now, activity]);
  useEffect(() => {
    if (!celebrate) return;
    const t = setTimeout(() => setCelebrate(false), 2200);
    return () => clearTimeout(t);
  }, [celebrate]);
  useEffect(() => {
    if (isDemo || !supabaseId) return;
    const t = setInterval(() => {
      const p = position.current;
      heartbeat(
        supabaseId,
        shop ? district(shopPlace.hood).name : inside ? homeName : hoodName,
        [p.x, p.y],
        shop
          ? "shop:maison-teranga-v1"
          : inside
            ? `home:${supabaseId}`
            : "dakar-city-v1",
      );
    }, 1000);
    return () => clearInterval(t);
  }, [inside, shop, hood, homeName, hoodName, isDemo, supabaseId]);
  const start = (
    effect: Activity["effect"],
    label: string,
    cost = 0,
    furniture?: string,
  ) => {
    if (actionLock.current) return;
    if (cost && !spend(cost)) return;
    actionLock.current = true;
    restored.current = 0;
    const duration = effect === "work" ? 8000 : 5000;
    setActivity({
      effect,
      label,
      duration,
      end: Date.now() + duration,
      furniture,
    });
  };
  const buy = (
    id: string,
    cost: number,
    extra: Partial<typeof player> = {},
  ) => {
    if (
      purchased.current.has(id) ||
      latest.current.player.inventory.includes(id)
    ) {
      notify("Tu possèdes déjà cet objet.");
      return;
    }
    if (!spend(cost)) return;
    purchased.current.add(id);
    update({ inventory: [...latest.current.player.inventory, id], ...extra });
    notify("Jërejëf ! Ton achat est enregistré.");
    setCelebrate(true);
  };
  const changeSpace = (value: boolean) => {
    if (actionLock.current || draft !== null) return;
    setInside(value);
    setShop(false);
    setShopSelection(null);
    setOutsideSpawn(entrance(home));
    setPlace(null);
    setDestination(null);
    setFocus((v) => v + 1);
    update({ homeVisited: true, location: homeName });
  };
  const enterShop = () => {
    if (actionLock.current) return;
    setInside(false);
    setShop(true);
    setPlace(null);
    setMenu(false);
    setShopSelection(null);
    setDestination(null);
    setFocus((v) => v + 1);
    update({ location: district(shopPlace.hood).name });
  };
  const leaveShop = () => {
    if (actionLock.current) return;
    setOutsideSpawn(entrance(shopPlace.place));
    setShop(false);
    setInside(false);
    setPlace(null);
    setShopSelection(null);
    setDestination(null);
    setFocus((v) => v + 1);
  };
  const browseShop = (id: string) => {
    if (actionLock.current) return;
    setPlace(null);
    setMenu(false);
    setProfile(false);
    setShopSelection(null);
    setDestination(null);
    requestAnimationFrame(() => setDestination("shop:" + id));
  };
  const leaveBuilding = () => {
    if (shop) leaveShop();
    else if (inside) changeSpace(false);
  };
  // Trips start at the door when leaving a building.
  const tripOrigin = (): Point =>
    inside
      ? entrance(home)
      : shop
        ? entrance(shopPlace.place)
        : { x: Math.round(position.current.x), y: Math.round(position.current.y) };
  const walkTo = (trip: Trip) => {
    if (actionLock.current || draft !== null || rideStage) return;
    setMenu(false);
    setPlace(null);
    leaveBuilding();
    setDestination(null);
    requestAnimationFrame(() =>
      setDestination(
        trip.place ? trip.place.id : `point:${trip.target.x},${trip.target.y}`,
      ),
    );
  };
  const takeRide = (plan: RidePlan, trip: Trip) => {
    if (actionLock.current || draft !== null || rideStage) return;
    if (plan.kind === "car" && !ownsCar) return;
    if (plan.fare && !spend(plan.fare)) return;
    setMenu(false);
    setPlace(null);
    setDestination(null);
    leaveBuilding();
    setRideStage({ stage: "walk", kind: plan.kind, label: trip.label });
    requestAnimationFrame(() =>
      setRide({ ...plan, id: Date.now(), place: trip.place }),
    );
  };
  const navigate = (p: Place) =>
    walkTo({ key: p.id, label: p.name, sub: p.role, target: entrance(p), place: p });
  // Real device time drives the day/night cycle (see lib/daytime).
  const hour = currentHour(new Date(now));
  const clockLabel = `${PHASE_LABEL[dayPhase(hour)]} ${String(Math.floor(hour)).padStart(2, "0")}:${String(Math.floor((hour % 1) * 60)).padStart(2, "0")}`;
  const peers = onlinePlayers.filter(
    (p) =>
      p.id !== supabaseId &&
      p.space_name ===
        (shop ? "shop:maison-teranga-v1" : "dakar-city-v1"),
  );
  const appearance = {
    skinTone: player.skinTone,
    outfit: player.outfit,
    outfitColor: player.outfitColor,
    hairStyle: player.hairStyle,
    hairColor: player.hairColor,
    accessory: player.accessory,
    eyeShape: player.eyeShape,
  } as AvatarAppearance;
  const button =
    "rounded-xl border border-white/15 bg-white/10 px-4 py-3 text-sm font-semibold transition hover:bg-white/20 disabled:opacity-40";
  return (
    <main className="relative h-[100dvh] overflow-hidden bg-[#ead8b8] text-[#fff5df]">
      <Scene
        shop={shop}
        shopSelection={shopSelection}
        outsideSpawn={outsideSpawn}
        onShopArrive={(id) => {
          setDestination(null);
          if (id === "exit") leaveShop();
          else {
            setShopSelection(id === "moussa" ? null : id);
            setPlace(shopPlace.place);
          }
        }}
        layout={draft ?? layout}
        editing={draft !== null}
        candidate={candidate}
        placementIssue={placementIssue}
        onFloorPick={(p) =>
          setCandidate((c) =>
            c ? { ...c, x: Math.floor(p.x), y: Math.floor(p.y) } : c,
          )
        }
        pose={
          activity?.effect === "relax"
            ? "sit"
            : activity && activity.effect !== "work"
              ? activity.effect
              : "idle"
        }
        activeFurniture={activity?.furniture ?? null}
        onDecorPick={(item) => {
          setSelectedHome(null);
          setSelectedDecor(item.id);
          setPlace(home);
        }}
        onDecorArrive={(item) => {
          setDestination(null);
          if (item.id === "iso-sofa")
            start("relax", "Un moment de détente · +25 humeur", 0, item.id);
          if (item.id === "iso-table")
            start("eat", "Déguster un encas · +30 faim", 500, item.id);
          if (item.id === "iso-lamp") {
            const lights = latest.current.player.homeLights ?? {};
            update({ homeLights: { ...lights, [item.id]: !lights[item.id] } });
            notify(
              lights[item.id]
                ? "Lampe éteinte."
                : "Une lumière douce chez toi. ✨",
            );
          }
        }}
        onExit={() => changeSpace(false)}
        onBlocked={() => {
          setDestination(null);
          notify(
            shop
              ? "Impossible de rejoindre cet article."
              : "Ce meuble est inaccessible. Libère un passage dans Décorer.",
          );
        }}
        onHomePick={(object) => {
          setSelectedDecor(null);
          setSelectedHome(object);
          setPlace(home);
        }}
        onHomeArrive={(object) => {
          setDestination(null);
          start(object.effect, object.action, object.cost);
        }}
        player={player}
        inside={inside}
        homeHood={homeHood}
        angle={angle}
        zoom={zoom}
        focus={focus}
        destination={destination}
        disabled={
          !!activity || !!place || menu || profile || draft !== null || !!rideStage
        }
        ride={ride}
        onRideStage={(stage) => {
          if (stage === "done") {
            setRideStage(null);
            setRide(null);
          } else setRideStage((r) => (r ? { ...r, stage } : r));
        }}
        peers={peers}
        onPosition={onPosition}
        onArrive={(p) => {
          setPlace(p);
          setDestination(null);
          update({ location: hoodName });
        }}
      />
      <motion.div
        key={shop ? "shop" : inside ? "home" : "street"}
        initial={{ opacity: 1 }}
        animate={{ opacity: 0 }}
        transition={{ duration: 0.4 }}
        className="pointer-events-none absolute inset-0 z-10 bg-[#ead8b8]"
      />
      <div className="pointer-events-none absolute inset-x-0 top-0 h-36 bg-gradient-to-b from-[#423522]/30 to-transparent" />
      <header className="absolute inset-x-0 top-0 z-20 flex items-start justify-between gap-2 p-3 sm:p-5">
        <button
          onClick={() => {
            if (draft === null) setProfile(true);
          }}
          className="flex items-center gap-2 rounded-2xl border border-white/30 bg-[#3f4538]/90 px-3 py-2 shadow-lg backdrop-blur-xl"
        >
          <Avatar appearance={appearance} size={25} />
          <span className="text-left">
            <b className="block text-sm">{player.username}</b>
            <small className="text-[#e5d6ae]">
              Niveau {levelFor(player.xp)} ·{" "}
              {isDemo ? "Solo" : "En ligne"}
            </small>
          </span>
        </button>
        <Link
          href="/topup"
          className="rounded-2xl border border-[#eacd80]/40 bg-[#3f4538]/90 px-3 py-4 text-sm font-bold text-[#ffda77] shadow-lg"
        >
          ◉ {money(player.balance)}
        </Link>
      </header>
      <div className="pointer-events-none absolute left-3 right-3 top-24 z-10 truncate rounded-full border border-white/40 bg-[#fff8e7]/90 px-4 py-2 text-xs font-bold text-[#5f573f] shadow-sm sm:right-auto">
        {clockLabel} · {area}
      </div>
      {/* Always mounted so SENELEC cuts can strike during normal play. */}
      <div className="absolute left-3 top-36 z-20">
        <CulturalEventsHud />
      </div>
      <div className="absolute right-3 top-36 z-20 flex gap-1 rounded-2xl border border-white/30 bg-[#3f4538]/90 p-1 shadow-lg sm:top-24">
        <button
          aria-label="Tourner la caméra à gauche"
          className="h-10 w-10 text-xl"
          onClick={() => setAngle((a) => (a + 3) % 4)}
        >
          ↶
        </button>
        <button
          aria-label="Tourner la caméra à droite"
          className="h-10 w-10 text-xl"
          onClick={() => setAngle((a) => (a + 1) % 4)}
        >
          ↷
        </button>
        <button
          aria-label={soundOff ? "Activer le son" : "Couper le son"}
          aria-pressed={soundOff}
          className="h-10 w-10 text-lg"
          onClick={() => setMuted(!soundOff)}
        >
          {soundOff ? "🔇" : "🔊"}
        </button>
      </div>
      <nav className="absolute bottom-28 right-3 z-20 flex flex-col gap-2">
        <button
          aria-label="Se déplacer en ville"
          onClick={() => {
            if (draft === null) setMenu(!menu);
          }}
          className={button + " !bg-[#4d5949]"}
        >
          🚕
        </button>
        <button
          aria-label="Recentrer sur mon personnage"
          onClick={() => setFocus((v) => v + 1)}
          className={button + " !bg-[#4d5949]"}
        >
          ◎
        </button>
        <button
          aria-label="Zoom avant"
          onClick={() => {
            setZoom((z) => Math.min(2, z + 0.2));
            setFocus((v) => v + 1);
          }}
          className={button + " !bg-[#4d5949]"}
        >
          +
        </button>
        <button
          aria-label="Zoom arrière"
          onClick={() => {
            setZoom((z) => Math.max(0.4, z - 0.2));
            setFocus((v) => v + 1);
          }}
          className={button + " !bg-[#4d5949]"}
        >
          −
        </button>
      </nav>
      {!place && !menu && !profile && draft === null && (
        <div className="absolute bottom-28 left-3 z-20 flex max-w-[calc(100%-90px)] flex-wrap gap-2">
          {shop ? (
            <>
              <button
                disabled={!!activity}
                className={button + " !bg-[#426653]"}
                onClick={() => browseShop("moussa")}
              >
                Parler à Moussa
              </button>
              <button
                disabled={!!activity}
                className={button + " !bg-[#4d5949]"}
                onClick={() => browseShop("exit")}
              >
                Sortir de la boutique →
              </button>
            </>
          ) : inside ? (
            <>
              <button
                disabled={!!activity}
                className={button + " !bg-[#426653]"}
                onClick={() => changeSpace(false)}
              >
                Sortir dans le quartier →
              </button>
              <button
                disabled={!!activity}
                className={button + " !bg-[#4d5949]"}
                onClick={() => setPlace(home)}
              >
                Ma maison
              </button>
              <button
                disabled={!!activity}
                className={button + " !bg-[#4d5949]"}
                onClick={openEditor}
              >
                Aménager
              </button>
            </>
          ) : (
            <span className="rounded-xl bg-[#fff8e7]/90 px-3 py-2 text-xs text-[#66583e]">
              Touche pour marcher · Glisse pour regarder
            </span>
          )}
        </div>
      )}
      <footer className="absolute inset-x-3 bottom-3 z-40 grid grid-cols-5 gap-3 rounded-2xl border border-white/25 bg-[#3f4538]/95 p-3 shadow-xl backdrop-blur-xl sm:left-1/2 sm:w-[560px] sm:-translate-x-1/2">
        {meters.map(([icon, key, label, color]) => (
          <div key={key} title={label}>
            <div className="mb-2 flex items-center justify-between">
              <span>{icon}</span>
              <span className="text-[10px] text-[#e3dcc7]">
                {Math.round(player[key])}
              </span>
            </div>
            <div className="h-1.5 overflow-hidden rounded-full bg-black/20">
              <div
                style={{
                  width: `${player[key]}%`,
                  background: player[key] < 20 ? "#ec6d61" : color,
                }}
                className={
                  "h-full rounded-full transition-all duration-700 " +
                  (player[key] < 20 ? "animate-pulse" : "")
                }
              />
            </div>
            <span className="mt-1 block text-[9px] text-[#e3dcc7]">
              {label}
            </span>
          </div>
        ))}
      </footer>
      <AnimatePresence>
        {(place || menu || profile) && (
          <motion.section
            initial={{ y: 50, opacity: 0 }}
            animate={{ y: 0, opacity: 1 }}
            exit={{ y: 50, opacity: 0 }}
            className="absolute inset-x-3 bottom-28 z-30 max-h-[60dvh] overflow-y-auto rounded-3xl border border-white/20 bg-[#303e33]/95 p-5 shadow-2xl backdrop-blur-xl sm:left-5 sm:right-auto sm:w-[390px]"
          >
            <button
              aria-label="Fermer"
              onClick={() => {
                setPlace(null);
                setMenu(false);
                setProfile(false);
              }}
              className="absolute right-4 top-3 h-10 w-10 rounded-full bg-white/10"
            >
              ×
            </button>
            {menu ? (
              <>
                <TravelMenu
                  city={city}
                  origin={tripOrigin()}
                  homeHood={homeHood}
                  here={inside ? homeHood : shop ? shopPlace.hood : hood}
                  ownsCar={ownsCar}
                  balance={player.balance}
                  busy={!!activity || !!rideStage}
                  onWalk={walkTo}
                  onRide={takeRide}
                />
                <div className="flex flex-wrap gap-3 pt-3 text-xs">
                  <Link href="/election">Élections</Link>
                  <Link href="/jobs">Emplois</Link>
                  <Link href="/chat">Messages</Link>
                </div>
              </>
            ) : profile ? (
              <>
                <Avatar appearance={appearance} size={65} />
                <h2 className="mt-3 text-2xl font-bold">{player.username}</h2>
                <p>
                  {player.job} · Niveau {levelFor(player.xp)}
                </p>
                <p className="mt-3 text-[#ffda77]">{money(player.balance)}</p>
                <p className="mt-2 text-sm">
                  {player.days} jours · {player.achievements.length} succès
                </p>
                <p className="mt-2 text-sm text-white/60">
                  {player.inventory.length} objets possédés
                </p>
              </>
            ) : place?.kind === "fashion" ? (
              <>
              <ClothingShopPanel
                key={place.id}
                appearance={appearance}
                inventory={player.inventory}
                balance={player.balance}
                seller={place.seller || "Awa"}
                onLeave={() => setPlace(null)}
                onEquip={(id) => {
                  const current = latest.current.player;
                  const quote = clothingQuote(id, current.inventory, current.balance);
                  if (!quote.ok) { notify(quote.reason); return; }
                  const look = { outfit: quote.item.outfit, outfitColor: quote.item.outfitColor };
                  if (quote.owned) {
                    update(look);
                    notify(`Tu portes la tenue ${quote.item.name}.`);
                  } else buy(id, quote.cost, look);
                }}
              />
              <button className={button + " mt-3 w-full"} disabled={!!activity}
                onClick={() => start("work", `Donner un coup de main à ${place.seller}`)}>
                Travailler · +{money(getJobSalary(player.job))} · 8 s
              </button>
              <div className="mt-4"><VoiceRoom location={hoodName} peopleHere={peers.length + 1} /></div>
              </>
            ) : shop && place?.kind === "furniture" ? (
              <FurnitureShopPanel
                selection={shopSelection}
                inventory={player.inventory}
                balance={player.balance}
                onBrowse={browseShop}
                onCatalogue={() => setShopSelection(null)}
                onHome={() => navigate(home)}
                onBuy={(id) => {
                  const quote = furnitureQuote(
                    id,
                    latest.current.player.inventory,
                    latest.current.player.balance,
                  );
                  if (!quote.ok) {
                    notify(quote.reason);
                    return;
                  }
                  buy(id, quote.product.price, { homeLayout: layout });
                }}
              />
            ) : (
              place && (
                <>
                  <p className="text-xs tracking-widest text-[#dac88e]">
                    {place.kind === "home"
                      ? "BIENVENUE CHEZ TOI"
                      : place.kind === "landmark"
                        ? "LIEU EMBLÉMATIQUE"
                        : "COMMERCE DU QUARTIER"}
                  </p>
                  <h2 className="mt-2 pr-8 text-2xl font-bold">{place.name}</h2>
                  <p className="mt-2 text-sm text-white/65">
                    {place.seller
                      ? `${place.seller} : « Dalal ak jàmm ! »`
                      : place.role}
                  </p>
                  <div className="mt-5 grid gap-2">
                    {place.kind === "home" ? (
                      inside ? (
                        <>
                          <button
                            className={button}
                            disabled={!!activity}
                            onClick={() => useFurniture(HOME_OBJECTS[0])}
                          >
                            🛏 Se reposer · gratuit · 5 s
                          </button>
                          <button
                            className={button}
                            disabled={!!activity}
                            onClick={() => useFurniture(HOME_OBJECTS[2])}
                          >
                            🚿 Se laver · gratuit · 5 s
                          </button>
                          <button
                            className={button}
                            disabled={!!activity}
                            onClick={() => useFurniture(HOME_OBJECTS[1])}
                          >
                            🥭 Préparer un encas · 500 VCFA · 5 s
                          </button>
                          <p className="text-xs text-white/60">
                            {selectedHome
                              ? selectedHome.name + " · "
                              : selectedDecor
                                ? DECOR.find(
                                    (item) => item.id === selectedDecor,
                                  )?.name + " · "
                                : ""}
                            Ton personnage rejoint le meuble avant de commencer.
                          </p>
                          {layout
                            .filter((item) => item.id !== "iso-plant")
                            .map((item) => (
                              <button
                                key={item.id}
                                className={button}
                                disabled={!!activity}
                                onClick={() => useDecor(item.id)}
                              >
                                {item.id === "iso-sofa"
                                  ? "🛋 Se détendre · +25 humeur · gratuit · 5 s"
                                  : item.id === "iso-table"
                                    ? "🍽 Manger à table · +30 faim · 500 VCFA · 5 s"
                                    : player.homeLights?.[item.id]
                                      ? "💡 Éteindre la lampe · gratuit"
                                      : "💡 Allumer la lampe · gratuit"}
                              </button>
                            ))}
                          <button
                            className={button}
                            disabled={!!activity}
                            onClick={() => changeSpace(false)}
                          >
                            Sortir →
                          </button>
                        </>
                      ) : (
                        <button
                          className={button}
                          onClick={() => changeSpace(true)}
                        >
                          Entrer chez moi →
                        </button>
                      )
                    ) : (
                      <>
                        {place.kind === "food" && (
                          <button
                            className={button}
                            disabled={!!activity}
                            onClick={() =>
                              start("eat", `${place.seller} prépare ta commande`, 1500)
                            }
                          >
                            {place.offer ?? "☕ Café Touba & fataya"} · 1 500 VCFA · 5 s
                          </button>
                        )}
                        {place.kind === "furniture" && (
                          <button
                            className={
                              button + " !bg-[#d2a653] !text-[#302617]"
                            }
                            disabled={!!activity}
                            onClick={enterShop}
                          >
                            Entrer chez Moussa →
                          </button>
                        )}
                        {place.kind === "car" &&
                          (ownsCar ? (
                            <p className="rounded-xl bg-white/5 p-3 text-sm text-white/65">
                              🚗 Ta Peugeot 504 est à toi. Choisis « Ma voiture »
                              dans Se déplacer pour conduire partout en ville.
                            </p>
                          ) : (
                            <button
                              className={button + " !bg-[#d2a653] !text-[#302617]"}
                              disabled={!!activity}
                              onClick={() => buy(CAR_ID, CAR_PRICE)}
                            >
                              🚗 Peugeot 504 d&apos;occasion · {money(CAR_PRICE)}
                            </button>
                          ))}
                        <button
                          className={button + " !bg-[#d2a653] !text-[#302617]"}
                          disabled={!!activity}
                          onClick={() =>
                            start(
                              "work",
                              `Donner un coup de main à ${place.seller}`,
                            )
                          }
                        >
                          Travailler · +{money(getJobSalary(player.job))} · 8 s
                        </button>
                      </>
                    )}
                  </div>
                  {!inside && (
                    <div className="mt-4">
                      <VoiceRoom
                        location={hoodName}
                        peopleHere={peers.length + 1}
                      />
                    </div>
                  )}
                </>
              )
            )}
          </motion.section>
        )}
      </AnimatePresence>
      {rideStage && (
        <div
          role="status"
          className="absolute left-1/2 top-40 z-40 w-[min(340px,90vw)] -translate-x-1/2 rounded-2xl bg-[#344d3e]/95 p-4 text-sm shadow-lg"
        >
          <b>
            {rideStage.kind === "taxi" ? "🚕" : rideStage.kind === "car-rapide" ? "🚐" : "🚗"}{" "}
            {rideStage.stage === "walk"
              ? rideStage.kind === "car-rapide"
                ? "Direction l'arrêt du car rapide…"
                : rideStage.kind === "car"
                  ? "Tu rejoins ta voiture…"
                  : "Tu rejoins le bord de la route…"
              : rideStage.stage === "wait"
                ? rideStage.kind === "taxi"
                  ? "Ton taxi arrive…"
                  : "Le car rapide arrive…"
                : `En route · ${rideStage.label}`}
          </b>
        </div>
      )}
      {activity && (
        <div
          role="status"
          className="absolute left-1/2 top-40 z-40 w-[min(340px,90vw)] -translate-x-1/2 rounded-2xl bg-[#344d3e]/95 p-4 shadow-lg"
        >
          <div className="flex justify-between text-sm">
            <b>{activity.label}</b>
            <span>{Math.max(0, Math.ceil((activity.end - now) / 1000))} s</span>
          </div>
          <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-white/15">
            <div
              className="h-full bg-[#e8c66d] transition-all"
              style={{
                width: `${Math.min(100, 100 * (1 - (activity.end - now) / activity.duration))}%`,
              }}
            />
          </div>
        </div>
      )}
      <AnimatePresence>
        {celebrate && (
          <motion.div
            role="status"
            initial={{ scale: 0.6, opacity: 0 }}
            animate={{ scale: 1, opacity: 1 }}
            exit={{ opacity: 0, y: -30 }}
            className="pointer-events-none absolute left-1/2 top-1/3 z-50 -translate-x-1/2 rounded-2xl bg-[#f4ce70] px-8 py-5 text-center text-[#4b3824] shadow-2xl"
          >
            <b className="text-2xl">✨ Jërejëf !</b>
            <p className="text-sm">Un pas de plus dans ta nouvelle vie.</p>
          </motion.div>
        )}
      </AnimatePresence>
      {draft !== null && (
        <HomeEditor
          inventory={player.inventory}
          layout={draft}
          candidate={candidate}
          error={placementIssue}
          onSelect={(id) =>
            setCandidate(
              draft.find((p) => p.id === id) ?? { id, x: 7, y: 4, rotation: 0 },
            )
          }
          onRotate={() =>
            setCandidate((c) =>
              c ? { ...c, rotation: (c.rotation + 1) % 4 } : c,
            )
          }
          onNudge={(x, y) =>
            setCandidate((c) => (c ? { ...c, x: c.x + x, y: c.y + y } : c))
          }
          onPlace={() => {
            if (
              candidate &&
              !placementError(draft, candidate, position.current)
            ) {
              setDraft([
                ...draft.filter((p) => p.id !== candidate.id),
                { ...candidate },
              ]);
              setCandidate(null);
            }
          }}
          onStore={() => {
            setDraft(draft.filter((p) => p.id !== candidate?.id));
            setCandidate(null);
          }}
          onSave={() => {
            update({ homeLayout: draft });
            setDraft(null);
            setCandidate(null);
            notify("Ta maison est enregistrée. Nanga def !");
          }}
          onCancel={() => {
            setDraft(null);
            setCandidate(null);
          }}
        />
      )}
      <DailyBonus />
    </main>
  );
}
