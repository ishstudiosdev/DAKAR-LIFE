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
import { CafeTerangaPanel } from "./cafe-teranga-panel";
import { SalonPanel } from "./salon-panel";
import { GaragePanel } from "./garage-panel";
import { PlayerSocialPanel } from "./player-social-panel";
import type { CafeNeed } from "@/lib/cafe-teranga";
import { cafeNeedsAfter } from "@/lib/cafe-teranga";
import { clothingQuote } from "@/lib/clothing-shop";
import { furnitureQuote } from "@/lib/furniture-shop";
import { AnimatePresence, motion } from "motion/react";
import { levelFor, money, useGame } from "../game-provider";
import { Avatar, type AvatarAppearance } from "../avatar/avatar";
import { DailyBonus } from "../daily-bonus";
import { CulturalEventsHud } from "../cultural-events";
import { heartbeat } from "@/lib/multiplayer";
import type { OnlinePlayer } from "@/lib/multiplayer";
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
import { QuestIntro, QuestSummary, QuestTracker } from "./quest-tracker";
import type { QuestTarget } from "./scene";
import {
  FIRST_DAY_STEPS,
  newFirstDay,
  questActive,
  questComplete,
  questProgress,
  type QuestEvent,
} from "@/lib/first-day";
import {
  venue,
  venueForPlace,
  venueSelection,
  type VenueKind,
} from "@/lib/venues";
import { currentHour, dayPhase, PHASE_LABEL } from "@/lib/daytime";
import type { SalonLook } from "@/lib/salon";
import {
  fuelUsed,
  ownedVehicles,
  ownsVehicle,
  refuelPrice,
  repairPrice,
  vehicle,
} from "@/lib/garage";
import { validRoadRide } from "@/lib/vehicle-motion";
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
  effect: "work" | "eat" | "sleep" | "wash" | "relax" | "style";
  furniture?: string;
  /** Where a work shift happens, for the first-day quest. */
  placeId?: string;
  gains?: Partial<Record<CafeNeed, number>>;
  appearance?: SalonLook;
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
  const shopPlace = findPlace(venue("furniture").placeId)!;
  const city = useMemo(() => buildCity(homeHood), [homeHood]);
  // The district under the player's feet; the city is one connected map.
  const [hood, setHood] = useState<NeighborhoodId>(homeHood);
  const hoodName = district(hood).name;
  const ownsCar = ownsVehicle(player.inventory);
  const activeCar = ownedVehicles(player.inventory).find((car) => car.id === player.activeVehicle) ?? ownedVehicles(player.inventory)[0];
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
  const [immersive,setImmersive]=useState(true);
  const [moveInput,setMoveInput]=useState<Point|null>(null);
  const [driveBrake,setDriveBrake]=useState(false);
  const [driveProgress,setDriveProgress]=useState(0);
  const [driveBraking,setDriveBraking]=useState(false);
  useEffect(()=>{setMoveInput(null);setDriveBrake(false);},[inside,rideStage?.stage,immersive]);
  useEffect(()=>{const reset=()=>{setMoveInput(null);setDriveBrake(false);};window.addEventListener('blur',reset);return()=>window.removeEventListener('blur',reset);},[]);
  const [shop, setShop] = useState<false | VenueKind>(false);
  const activeVenue = shop ? venue(shop) : null;
  const activeVenuePlace = activeVenue ? findPlace(activeVenue.placeId)! : null;
  const [shopSelection, setShopSelection] = useState<string | null>(null);
  const [selectedPeer, setSelectedPeer] = useState<OnlinePlayer | null>(null);
  const [outsideSpawn, setOutsideSpawn] = useState<Point>(() =>
    entrance(home),
  );
  const purchased = useRef(new Set<string>());
  const salonBooking = useRef<{ look: SalonLook; cost: number } | null>(null);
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
    const next = activeVenue
      ? activeVenue.area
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
    if (activity && activity.effect !== "work" && activity.effect !== "style" && !activity.gains) {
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
    if (activity.gains) {
      g.update(cafeNeedsAfter({
        hunger: g.player.hunger,
        energy: g.player.energy,
        fun: g.player.fun,
        social: g.player.social,
      }, activity.gains));
    }
    if (activity.effect === "work") {
      const salary = getJobSalary(g.player.job);
      g.earn(salary);
      g.update({
        xp: g.player.xp + 25,
        energy: Math.max(0, g.player.energy - 12),
        hunger: Math.max(0, g.player.hunger - 8),
      });
      g.notify(`Jërejëf ! +${money(salary)} pour ton travail.`);
      if (activity.placeId) emit({ type: "worked", placeId: activity.placeId });
    }
    if (activity.effect === "style" && activity.appearance) {
      g.update(activity.appearance);
      g.notify("Jërejëf ! Ton nouveau look est prêt.");
    }
    if (activity.effect === "eat") emit({ type: "ate", atHome: inside });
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
        activeVenuePlace ? district(activeVenuePlace.hood).name : inside ? homeName : hoodName,
        [p.x, p.y],
        activeVenue
          ? activeVenue.space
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
    gains?: Partial<Record<CafeNeed, number>>,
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
      gains,
      placeId: place?.id,
    });
  };
  const startSalon = (look: SalonLook, cost: number) => {
    if (actionLock.current || !spend(cost)) return;
    actionLock.current = true;
    setActivity({
      effect: "style",
      label: "Marième soigne les derniers détails",
      duration: 5000,
      end: Date.now() + 5000,
      furniture: "salon-chair",
      appearance: look,
      placeId: "salon",
    });
  };
  const bookSalon = (look: SalonLook, cost: number) => {
    salonBooking.current = { look, cost };
    setPlace(null);
    browseShop("chair");
  };
  const buy = (
    id: string,
    cost: number,
    extra: Partial<typeof player> = {},
  ): boolean => {
    if (
      purchased.current.has(id) ||
      latest.current.player.inventory.includes(id)
    ) {
      notify("Tu possèdes déjà cet objet.");
      return false;
    }
    if (!spend(cost)) return false;
    purchased.current.add(id);
    update({ inventory: [...latest.current.player.inventory, id], ...extra });
    notify("Jërejëf ! Ton achat est enregistré.");
    setCelebrate(true);
    return true;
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
    if (!value && inside) emit({ type: "went-outside" });
  };
  const enterShop = (kind: VenueKind = "furniture") => {
    if (actionLock.current) return;
    setInside(false);
    setShop(kind);
    setPlace(null);
    setMenu(false);
    setShopSelection(null);
    setDestination(null);
    setFocus((v) => v + 1);
    const destinationShop = findPlace(venue(kind).placeId)!;
    update({ location: district(destinationShop.hood).name });
  };
  const leaveShop = () => {
    if (actionLock.current) return;
    const destinationShop = activeVenuePlace ?? shopPlace;
    setOutsideSpawn(entrance(destinationShop.place));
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
        ? entrance((activeVenuePlace ?? shopPlace).place)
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
    if(!validRoadRide(city,plan)){notify("Aucune route sûre pour ce trajet.");return;}
    setDriveProgress(0);setDriveBraking(false);
    if (plan.kind === "car" && !ownsCar) return;
    if (plan.kind === "car" && activeCar) {
      const fuel = player.vehicleFuel?.[activeCar.id] ?? 100;
      const used = fuelUsed(plan.route.length, activeCar);
      if (fuel < used) {
        notify("Pas assez de carburant. Passe au Garage Mamadou.");
        return;
      }
      update((current) => ({
        activeVehicle: activeCar.id,
        vehicleFuel: { ...current.vehicleFuel, [activeCar.id]: Math.max(0, fuel - used) },
        vehicleCondition: {
          ...current.vehicleCondition,
          [activeCar.id]: Math.max(1, (current.vehicleCondition?.[activeCar.id] ?? activeCar.condition) - Math.max(1, Math.ceil(plan.route.length / 35))),
        },
      }));
    }
    if (plan.fare && !spend(plan.fare)) return;
    setMenu(false);
    setPlace(null);
    setDestination(null);
    leaveBuilding();
    setRideStage({ stage: "walk", kind: plan.kind, label: trip.label });
    requestAnimationFrame(() =>
      setRide({ ...plan, vehicleId: plan.kind === "car" ? activeCar?.id : undefined, id: Date.now(), place: trip.place }),
    );
  };
  const navigate = (p: Place) =>
    walkTo({ key: p.id, label: p.name, sub: p.role, target: entrance(p), place: p });
  // Real device time drives the day/night cycle (see lib/daytime).
  const hour = currentHour(new Date(now));
  const clockLabel = `${PHASE_LABEL[dayPhase(hour)]} ${String(Math.floor(hour)).padStart(2, "0")}:${String(Math.floor((hour % 1) * 60)).padStart(2, "0")}`;
  // ─── "Ta première journée à Dakar" ───
  const day = player.firstDay;
  const questOn = questActive(day);
  /** Reports something that happened; pays the reward if a step completes. */
  const emit = (event: QuestEvent) => {
    const current = latest.current.player.firstDay;
    if (!questActive(current) || !current.introSeen) return;
    const { day: next, completed } = questProgress(current, event);
    if (next === current) return;
    update((x) => {
      if (!x.firstDay) return {};
      const patch: Partial<typeof x> = {
        firstDay: { ...next, earned: x.firstDay.earned },
      };
      if (completed) {
        patch.xp = x.xp + completed.reward.xp;
        patch.achievements = [...new Set([...x.achievements, ...next.achievements])];
        if (completed.id === "reveil") patch.hunger = 100;
      }
      return patch;
    });
    if (completed) {
      if (completed.reward.vcfa) earn(completed.reward.vcfa);
      const reward = completed.reward.vcfa ? ` · +${money(completed.reward.vcfa)}` : "";
      const badge = completed.reward.achievement ? ` · 🏅 ${completed.reward.achievement}` : "";
      notify(`✓ ${completed.title}${reward}${badge}`);
      setCelebrate(true);
    }
  };
  // Every VCFA earned during the first day counts toward its total.
  const lastBalance = useRef(player.balance);
  useEffect(() => {
    const gained = player.balance - lastBalance.current;
    lastBalance.current = player.balance;
    if (gained > 0 && questOn && day.introSeen && !questComplete(day))
      update((x) =>
        x.firstDay ? { firstDay: { ...x.firstDay, earned: x.firstDay.earned + gained } } : {},
      );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [player.balance]);
  // ?premierjour=1 replays the first day (for testing).
  useEffect(() => {
    const url = new URL(window.location.href);
    if (url.searchParams.get("premierjour") !== "1") return;
    update((x) => ({ firstDay: newFirstDay(x.xp) }));
    url.searchParams.delete("premierjour");
    window.history.replaceState(null, "", url.toString());
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  const ownsDecor = DECOR.some((d) => player.inventory.includes(d.id));
  // Where the guide arrow points for the current step.
  const toCity = (point: Point): QuestTarget =>
    inside
      ? { space: "home", point: { x: 5, y: 9.6 } }
      : shop
        ? { space: "shop", point: activeVenue!.exit }
        : { space: "city", point };
  let questTarget: QuestTarget | null = null;
  let questHint: string | undefined;
  let questAction: { label: string; onClick: () => void } | undefined;
  const stepId = questOn ? FIRST_DAY_STEPS[day.step]?.id : undefined;
  if (questOn && day.introSeen && !draft)
    switch (stepId) {
      case "reveil":
        questTarget = inside ? { space: "home", point: { x: 8.2, y: 1.4 } } : toCity(entrance(home));
        questHint = "Touche le réfrigérateur pour préparer un encas.";
        break;
      case "sortie":
        questTarget = inside ? { space: "home", point: { x: 5, y: 9.6 } } : null;
        questHint = "Touche la porte « Sortie » de ta maison.";
        break;
      case "travail":
        questTarget = toCity(entrance(findPlace("sandaga-market")!.place));
        questHint = "Une fois chez Fatou, touche « Travailler ».";
        break;
      case "achat":
        questTarget = toCity(entrance(findPlace("fashion")!.place));
        questHint = "Entre dans la cabine et choisis une tenue.";
        break;
      case "explore":
        questTarget = hood === "almadies" && !inside && !shop ? null : toCity(district("almadies").spawn);
        questHint = "Ouvre 🚕 Se déplacer et choisis un lieu à Almadies.";
        questAction = { label: "🚕 Se déplacer", onClick: () => setMenu(true) };
        break;
      case "rencontre":
        questTarget =
          inside || shop
            ? toCity({ x: 0, y: 0 })
            : { space: "city", resident: true, exclude: day.greeted };
        questHint = "Touche un habitant pour lui dire bonjour.";
        break;
      case "decore":
        if (!ownsDecor) {
          questTarget = shop === "furniture"
            ? { space: "shop", point: { x: 5, y: 2 } }
            : toCity(entrance(shopPlace.place));
          questHint = "Achète d'abord un meuble chez Moussa (Maison & Teranga, Almadies).";
        } else if (!inside) {
          questTarget = toCity(entrance(home));
          questHint = "Rentre chez toi, puis touche « Aménager ».";
        } else questHint = "Touche « Aménager », place ton meuble, puis « Enregistrer ».";
        break;
    }
  const pulse = " animate-pulse ring-2 ring-[#f3ce7d]";
  const peers = onlinePlayers.filter(
    (p) =>
      p.id !== supabaseId &&
      p.space_name ===
        (activeVenue?.space ?? "dakar-city-v1"),
  );
  const appearance = {
    skinTone: player.skinTone,
    outfit: player.outfit,
    outfitColor: player.outfitColor,
    hairStyle: player.hairStyle,
    hairColor: player.hairColor,
    facialHair: player.facialHair,
    accessory: player.accessory,
    eyeShape: player.eyeShape,
  } as AvatarAppearance;
  const button =
    "rounded-xl border border-white/15 bg-white/10 px-4 py-3 text-sm font-semibold transition hover:bg-white/20 disabled:opacity-40";
  return (
    <main className="relative h-[100dvh] overflow-hidden bg-[#ead8b8] text-[#fff5df]">
      <Scene
        immersive={immersive}
        moveInput={moveInput}
        driveBrake={driveBrake}
        onDriveProgress={(progress,braking)=>{setDriveProgress(progress);setDriveBraking(braking);}}
        shop={!!shop}
        shopKind={shop || "furniture"}
        shopSelection={shopSelection}
        outsideSpawn={outsideSpawn}
        onShopArrive={(id) => {
          setDestination(null);
          if (id === "exit") leaveShop();
          else if (shop && activeVenuePlace) {
            setShopSelection(venueSelection(shop, id));
            setPlace(activeVenuePlace.place);
            if (shop === "salon" && id === "chair" && salonBooking.current) {
              const booking = salonBooking.current;
              salonBooking.current = null;
              startSalon(booking.look, booking.cost);
            }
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
          activity?.furniture === "salon-chair"
            ? "sit"
            : activity?.furniture?.startsWith("cafe-table")
            ? "dine"
            : activity?.effect === "relax"
            ? "sit"
            : activity && activity.effect !== "work" && activity.effect !== "style"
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
        questTarget={questTarget}
        onGreet={(name) => {
          // Greeting a neighbour lifts the Social need.
          update((x) => ({ social: Math.min(100, x.social + 8) }));
          emit({ type: "greeted", name });
        }}
        onPeerArrive={(peer) => {
          setPlace(null);
          setMenu(false);
          setProfile(false);
          setSelectedPeer(peer);
        }}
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
          !!activity || !!place || menu || profile || !!selectedPeer || draft !== null || !!rideStage
        }
        ride={ride}
        onRideStage={(stage) => {
          if (stage === "done") {
            if (ride) emit({ type: "ride-ended", hood: districtAt(ride.dropoff).id });
            setRideStage(null);
            setRide(null);
          } else setRideStage((r) => (r ? { ...r, stage } : r));
        }}
        peers={peers}
        onPosition={onPosition}
        onArrive={(p) => {
          setDestination(null);
          update({ location: hoodName });
          const venueKind = venueForPlace(p.id);
          if (venueKind) enterShop(venueKind);
          else setPlace(p);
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
      <div className="absolute left-3 top-36 z-20 flex flex-col items-start gap-2">
        {questOn && day.introSeen && !questComplete(day) && (
          <QuestTracker
            day={day}
            hint={questHint}
            action={questAction}
            onToggle={() =>
              update((x) =>
                x.firstDay ? { firstDay: { ...x.firstDay, minimized: !x.firstDay.minimized } } : {},
              )
            }
          />
        )}
        {/* Always mounted so SENELEC cuts can strike during normal play. */}
        <CulturalEventsHud />
      </div>
      <div className="absolute right-3 top-36 z-20 flex gap-1 rounded-2xl border border-white/30 bg-[#3f4538]/90 p-1 shadow-lg sm:top-24">
        {(inside&&!shop||rideStage?.kind==='car')&&<button aria-label={immersive?'Passer à la vue isométrique':'Passer à la vue rapprochée'} aria-pressed={immersive} onClick={()=>setImmersive(v=>!v)} className="min-h-11 rounded-xl px-3 text-xs font-bold">{immersive?'Vue proche':'Vue ville'}</button>}
        <button
          aria-label="Tourner la caméra à gauche"
          disabled={rideStage?.kind==='car'}
          className="h-10 w-10 text-xl"
          onClick={() => setAngle((a) => (a + 3) % 4)}
        >
          ↶
        </button>
        <button
          aria-label="Tourner la caméra à droite"
          disabled={rideStage?.kind==='car'}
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
      <nav className={`${immersive&&(inside&&!shop||rideStage?.kind==='car')?'hidden':'flex'} absolute bottom-28 right-3 z-20 flex-col gap-2`}>
        <button
          aria-label="Se déplacer en ville"
          onClick={() => {
            if (draft === null) setMenu(!menu);
          }}
          className={button + " !bg-[#4d5949]" + (stepId === "explore" && !menu ? pulse : "")}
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
      {immersive&&inside&&!shop&&!activity&&!place&&!menu&&!profile&&!selectedPeer&&draft===null&&<div className="absolute bottom-28 right-3 z-20 grid grid-cols-3 gap-1 rounded-2xl border border-white/25 bg-[#344d3e]/95 p-2" aria-label="Marcher dans la maison">
        {[[0,-1,'Avancer','↑'],[-1,0,'À gauche','←'],[0,1,'Reculer','↓'],[1,0,'À droite','→']].map(([x,y,label,icon],i)=><button key={String(label)} aria-label={String(label)} className={`h-11 w-11 rounded-xl bg-white/10 text-xl focus-visible:outline-2 focus-visible:outline-[#efd58e] ${i===0?'col-start-2':i===1?'col-start-1':''}`} onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);setMoveInput({x:Number(x),y:Number(y)});}} onPointerUp={()=>setMoveInput(null)} onPointerCancel={()=>setMoveInput(null)} onLostPointerCapture={()=>setMoveInput(null)} onKeyDown={e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();setMoveInput({x:Number(x),y:Number(y)});}}} onKeyUp={()=>setMoveInput(null)} onBlur={()=>setMoveInput(null)}>{icon}</button>)}
      </div>}
      {immersive&&inside&&!shop&&!activity&&!place&&!menu&&!profile&&!selectedPeer&&draft===null&&<p className="pointer-events-none absolute bottom-[225px] right-3 z-20 max-w-44 rounded-xl bg-[#344d3e]/90 px-3 py-2 text-xs">Touche le sol pour marcher, ou utilise les flèches / WASD. Touche un meuble pour interagir.</p>}
      {immersive&&rideStage?.kind==='car'&&rideStage.stage==='aboard'&&activeCar&&<div className="absolute bottom-28 left-3 right-3 z-20 rounded-2xl border border-white/25 bg-[#344d3e]/95 p-4 sm:left-auto sm:w-80">
        <div className="flex justify-between gap-3"><b className="text-sm">{activeCar.modelName}</b><span className="text-sm text-[#eed28a]">{driveBrake||driveBraking?0:activeCar.speed*8} km/h</span></div>
        <p className="mt-1 text-xs text-white/75">Trajet guidé · {activeCar.colorName} · carburant {player.vehicleFuel?.[activeCar.id]??100} %</p>
        <div className="mt-3 h-1.5 overflow-hidden rounded-full bg-black/25" role="progressbar" aria-label="Progression du trajet" aria-valuemin={0} aria-valuemax={100} aria-valuenow={Math.round(driveProgress*100)}><div className="h-full bg-[#e7c569]" style={{width:`${Math.max(0,Math.min(100,driveProgress*100))}%`}}/></div>
        <button className="mt-3 min-h-11 w-full rounded-xl bg-white/12 px-3 text-sm font-semibold" aria-label="Maintenir pour freiner, ou maintenir Espace" onPointerDown={e=>{e.currentTarget.setPointerCapture(e.pointerId);setDriveBrake(true);}} onPointerUp={()=>setDriveBrake(false)} onPointerCancel={()=>setDriveBrake(false)} onLostPointerCapture={()=>setDriveBrake(false)} onKeyDown={e=>{if(e.key===' '||e.key==='Enter'){e.preventDefault();setDriveBrake(true);}}} onKeyUp={()=>setDriveBrake(false)} onBlur={()=>setDriveBrake(false)}>{driveBrake?'Frein maintenu':'Maintenir pour freiner · Espace'}</button>
      </div>}
      {!place && !menu && !profile && !selectedPeer && draft === null && (
        <div className="absolute bottom-28 left-3 z-20 flex max-w-[calc(100%-90px)] flex-wrap gap-2">
          {shop ? (
            <>
              <button
                disabled={!!activity}
                className={button + " !bg-[#426653]"}
                onClick={() => activeVenue && browseShop(activeVenue.sellerTarget)}
              >
                Parler à {activeVenue?.sellerName}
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
                className={button + " !bg-[#4d5949]" + (stepId === "decore" && ownsDecor ? pulse : "")}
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
        {(place || menu || profile || selectedPeer) && (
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
                setSelectedPeer(null);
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
                  here={inside ? homeHood : activeVenuePlace?.hood ?? hood}
                  ownsCar={ownsCar}
                  activeCar={activeCar}
                  fuel={activeCar ? player.vehicleFuel?.[activeCar.id] ?? 100 : 0}
                  condition={activeCar ? player.vehicleCondition?.[activeCar.id] ?? activeCar.condition : 0}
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
            ) : selectedPeer ? (
              <PlayerSocialPanel
                peer={selectedPeer}
                me={{ username: player.username, skinTone: player.skinTone }}
                myId={supabaseId}
                location={activeVenue?.space ?? hoodName}
                isDemo={isDemo}
                onGreet={() => {
                  update((current) => ({ social: Math.min(100, current.social + 8) }));
                  emit({ type: "greeted", name: selectedPeer.username });
                  notify(`Tu as salué ${selectedPeer.username}.`);
                }}
              />
            ) : shop === "garage" && place?.id === "car" ? (
              <>
                <GaragePanel
                  key={`${place.id}:${shopSelection ?? "dealer"}`}
                  inventory={player.inventory}
                  balance={player.balance}
                  activeVehicle={activeCar?.id}
                  vehicleColors={player.vehicleColors ?? {}}
                  fuel={player.vehicleFuel ?? {}}
                  condition={player.vehicleCondition ?? {}}
                  initialSelection={shopSelection}
                  busy={!!activity || game.clothingBusy}
                  pendingId={player.pendingVehicle?.id}
                  serials={player.vehicleSerials}
                  onBuy={async (id) => { await game.purchaseLimitedVehicle(id); }}
                  onSelect={(id, color) => {
                    if (!latest.current.player.inventory.includes(id)) return;
                    color = vehicle(id).color;
                    update((current) => ({ activeVehicle: id, vehicleColors: { ...current.vehicleColors, [id]: color } }));
                    notify(`${vehicle(id).name} est prête pour la route.`);
                  }}
                  onRefuel={(id) => {
                    const currentFuel = latest.current.player.vehicleFuel?.[id] ?? 100;
                    if (!spend(refuelPrice(currentFuel))) return;
                    update((current) => ({ vehicleFuel: { ...current.vehicleFuel, [id]: 100 } }));
                    notify("Le plein est fait.");
                  }}
                  onRepair={(id) => {
                    const currentCondition = latest.current.player.vehicleCondition?.[id] ?? vehicle(id).condition;
                    if (!spend(repairPrice(currentCondition))) return;
                    update((current) => ({ vehicleCondition: { ...current.vehicleCondition, [id]: 100 } }));
                    notify("Révision terminée. Le véhicule est comme neuf.");
                  }}
                  onLeave={() => setPlace(null)}
                />
                <div className="mt-4"><VoiceRoom location="Garage Mamadou" peopleHere={peers.length + 1} /></div>
              </>
            ) : shop === "salon" && place?.id === "salon" ? (
              <>
                <SalonPanel
                  key={`${place.id}:${shopSelection ?? "seller"}`}
                  appearance={appearance}
                  balance={player.balance}
                  busy={!!activity}
                  initialStation={shopSelection}
                  onBook={bookSalon}
                  onLeave={() => setPlace(null)}
                />
                <div className="mt-4"><VoiceRoom location="Salon Marième" peopleHere={peers.length + 1} /></div>
              </>
            ) : shop === "cafe" && place?.id === "cafe" ? (
              <>
                <CafeTerangaPanel
                  balance={player.balance}
                  table={shopSelection?.startsWith("table-") ? shopSelection : null}
                  busy={!!activity}
                  onOrder={(item) => start("eat", `${item.name} chez Awa`, item.price, `cafe-${shopSelection?.startsWith("table-") ? shopSelection : "table-1"}`, item.gains)}
                  onWork={() => start("work", "Donner un coup de main à Awa", 0, "cafe-counter")}
                  onLeave={() => setPlace(null)}
                />
                <div className="mt-4"><VoiceRoom location="Café Teranga" peopleHere={peers.length + 1} /></div>
              </>
            ) : shop === "fashion" && place?.kind === "fashion" ? (
              <>
              <ClothingShopPanel
                startingOutfit={player.startingOutfit}
                onRestore={() => {
                  if (latest.current.player.startingOutfit) {
                    update(latest.current.player.startingOutfit!);
                    notify("Ta tenue de départ est remise. Aucun débit.");
                  }
                }}
                key={`${place.id}:${shopSelection ?? "seller"}`}
                initialSelection={shopSelection}
                openPreview={shopSelection !== null}
                appearance={appearance}
                inventory={player.inventory}
                balance={player.balance}
                busy={game.clothingBusy}
                pendingId={player.pendingClothing?.id}
                serials={player.clothingSerials}
                seller={place.seller || "Awa"}
                onLeave={() => setPlace(null)}
                onEquip={async (id) => {
                  const current = latest.current.player;
                  const quote = clothingQuote(id, current.inventory, current.balance);
                  if (id.startsWith("boubou-")) {
                    const owned = current.inventory.includes(id);
                    if (await game.purchaseLimitedClothing(id)) {
                      if (!owned) emit({type: "bought-outfit"});
                    }
                    return;
                  }
                  if (!quote.ok) { notify(quote.reason); return; }
                  const look = { outfit: quote.item.outfit, outfitColor: quote.item.outfitColor };
                  if (quote.owned) {
                    update(look);
                    notify(`Tu portes la tenue ${quote.item.name}.`);
                  } else if (buy(id, quote.cost, look))
                    emit({ type: "bought-outfit" });
                }}
              />
              <button className={button + " mt-3 w-full"} disabled={!!activity}
                onClick={() => start("work", `Donner un coup de main à ${place.seller}`)}>
                Travailler · +{money(getJobSalary(player.job))} · 8 s
              </button>
              <div className="mt-4"><VoiceRoom location={hoodName} peopleHere={peers.length + 1} /></div>
              </>
            ) : shop === "furniture" && place?.kind === "furniture" ? (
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
                            onClick={() => enterShop("furniture")}
                          >
                            Entrer chez Moussa →
                          </button>
                        )}
                        {place.kind === "car" && <button
                          className={button + " !bg-[#d2a653] !text-[#302617]"}
                          disabled={!!activity}
                          onClick={() => enterShop("garage")}
                        >
                          Entrer au Garage Mamadou →
                        </button>}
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
            emit({ type: "placed-furniture", count: draft.length });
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
      {questOn && !day.introSeen && (
        <QuestIntro
          name={player.username}
          onStart={() =>
            update((x) => (x.firstDay ? { firstDay: { ...x.firstDay, introSeen: true } } : {}))
          }
        />
      )}
      {questOn && (
        <QuestSummary
          day={day}
          xpGained={player.xp - day.startXp}
          onContinue={() =>
            update((x) => (x.firstDay ? { firstDay: { ...x.firstDay, finished: true } } : {}))
          }
        />
      )}
    </main>
  );
}
