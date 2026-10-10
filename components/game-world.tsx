"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useRef, useState } from "react";
import { money, useGame } from "./game-provider";
import {
  ZONES,
  LOCKED_DISTRICTS,
  HUB_ID,
  getZone,
  zoneByName,
  clampToZone,
  travelPath,
  type Zone,
} from "@/lib/map-data";
import { getJobSalary } from "@/lib/job-salary";
import { randomExploreOutcome } from "@/lib/events";
import { needsThatCrossedWarning, type Needs } from "@/lib/needs-decay";
import { Avatar } from "@/components/avatar/avatar";
import { DailyBonus } from "./daily-bonus";
import { CulturalEventsHud } from "./cultural-events";
import {
  Bed,
  Briefcase,
  ChatCircleDots,
  Coins,
  ForkKnife,
  ShoppingBagOpen,
  X,
  Compass,
} from "./icons";
import { heartbeat } from "@/lib/multiplayer";

const Scene = dynamic(() => import("@/components/map/map-2d"), { ssr: false, loading: () => <WorldLoading /> });
const VoiceRoom = dynamic(() => import("./voice-room").then((m) => m.VoiceRoom), { ssr: false });

const needs = [
  ["🍖", "hunger", "Faim"],
  ["⚡", "energy", "Énergie"],
  ["😊", "fun", "Humeur"],
  ["👥", "social", "Social"],
  ["🚿", "hygiene", "Hygiène"],
] as const;

const needLabels: Record<string, string> = {
  hunger: "Faim",
  energy: "Énergie",
  fun: "Humeur",
  social: "Social",
  hygiene: "Hygiène",
};

export function GameWorld() {
  const { player, update, spend, earn, notify, onlinePlayers, supabaseId, isDemo } = useGame();

  const startZone = zoneByName(player.location) ?? getZone(HUB_ID);
  const [position, setPosition] = useState<[number, number]>([startZone.spawn[0], startZone.spawn[1]]);
  const [direction, setDirection] = useState<[number, number]>([0, 0]);
  const [pathQueue, setPathQueue] = useState<[number, number][] | null>(null);
  const [arrivedAt, setArrivedAt] = useState<Zone | null>(startZone);
  const [mapOpen, setMapOpen] = useState(false);
  const [action, setAction] = useState<{ name: string; left: number; total: number } | null>(null);
  const [celebrate, setCelebrate] = useState(false);
  const [profile, setProfile] = useState(false);
  const travelTarget = useRef<Zone | null>(null);

  const appearance = { skinTone: player.skinTone, outfitColor: player.outfitColor, outfit: player.outfit as any, hairStyle: player.hairStyle as any, hairColor: player.hairColor, eyeShape: player.eyeShape as any, accessory: player.accessory as any };
  const currentZone = zoneByName(player.location) ?? getZone(HUB_ID);

  const needsWarn = (before: Needs, after: Needs) => {
    const crossed = needsThatCrossedWarning(before, after);
    if (crossed.length) notify(`Attention : ${crossed.map((k) => needLabels[k]).join(", ")} en baisse !`);
  };

  // One-time correction: if a saved player's location is no longer an
  // active zone (e.g. an old save with a now-locked district), snap
  // them to the hub rather than rendering nothing.
  useEffect(() => {
    if (!zoneByName(player.location)) {
      update({ location: getZone(HUB_ID).name });
      notify("Bienvenue au Centre Ville Park.");
    }
  }, []);

  // Local movement within the current zone (WASD / joystick), only while
  // not mid-travel between zones. 2D top-down, so input axes map
  // directly onto world axes — no camera-relative rotation needed.
  useEffect(() => {
    if (pathQueue) return;
    if (!direction[0] && !direction[1]) return;
    const t = setInterval(() => {
      setPosition(([x, y]) => {
        const nx = x + direction[0] * 5;
        const ny = y + direction[1] * 5;
        return clampToZone(nx, ny, currentZone);
      });
    }, 30);
    return () => clearInterval(t);
  }, [direction, pathQueue, currentZone]);

  // Keyboard controls.
  useEffect(() => {
    const down = (e: KeyboardEvent) => {
      if (e.key === "w" || e.key === "ArrowUp") setDirection([0, -1]);
      if (e.key === "s" || e.key === "ArrowDown") setDirection([0, 1]);
      if (e.key === "a" || e.key === "ArrowLeft") setDirection([-1, 0]);
      if (e.key === "d" || e.key === "ArrowRight") setDirection([1, 0]);
    };
    const up = () => setDirection([0, 0]);
    addEventListener("keydown", down);
    addEventListener("keyup", up);
    return () => {
      removeEventListener("keydown", down);
      removeEventListener("keyup", up);
    };
  }, []);

  // Travel animation: step toward the next waypoint each tick. This
  // effect only moves the position — it never calls setPathQueue itself
  // (that was the StrictMode double-invoke risk flagged in the prior
  // project's review). A separate effect below, keyed off `position`,
  // decides when to advance the queue.
  useEffect(() => {
    if (!pathQueue || pathQueue.length === 0) return;
    const [tx, ty] = pathQueue[0];
    const t = setInterval(() => {
      setPosition(([x, y]) => {
        const dx = tx - x;
        const dy = ty - y;
        const dist = Math.hypot(dx, dy);
        if (dist < 4) return [tx, ty];
        const step = 6;
        return [x + (dx / dist) * step, y + (dy / dist) * step];
      });
    }, 30);
    return () => clearInterval(t);
  }, [pathQueue]);

  // Advance the waypoint queue once the position is close enough to the
  // current target — lives in its own effect, not nested inside the
  // position-updater above.
  useEffect(() => {
    if (!pathQueue || pathQueue.length === 0) return;
    const [tx, ty] = pathQueue[0];
    const dist = Math.hypot(tx - position[0], ty - position[1]);
    if (dist < 4) {
      setPathQueue((q) => (q && q.length ? q.slice(1) : null));
    }
  }, [position, pathQueue]);

  // When the waypoint queue empties, finalize arrival.
  useEffect(() => {
    if (pathQueue && pathQueue.length === 0) {
      setPathQueue(null);
      const dest = travelTarget.current;
      if (dest) {
        const before: Needs = { hunger: player.hunger, energy: player.energy, fun: player.fun, social: player.social, hygiene: player.hygiene };
        const after: Needs = { ...before, energy: Math.max(0, player.energy - 2) };
        update({ location: dest.name, energy: after.energy });
        needsWarn(before, after);
        setArrivedAt(dest);
        notify(`Bienvenue à ${dest.name}.`);
        travelTarget.current = null;
      }
    }
  }, [pathQueue]);

  useEffect(() => {
    if (isDemo || !supabaseId) return;
    const t = setTimeout(() => heartbeat(supabaseId, player.location, position), 420);
    return () => clearTimeout(t);
  }, [position, player.location, supabaseId, isDemo]);

  useEffect(() => {
    if (!action) return;
    if (action.left <= 0) {
      finishAction(action.name);
      setCelebrate(true);
      const t = setTimeout(() => {
        setAction(null);
        setCelebrate(false);
      }, 1400);
      return () => clearTimeout(t);
    }
    const t = setTimeout(() => setAction({ ...action, left: action.left - 1 }), 1000);
    return () => clearTimeout(t);
  }, [action?.left]);

  const finishAction = (name: string) => {
    const before: Needs = { hunger: player.hunger, energy: player.energy, fun: player.fun, social: player.social, hygiene: player.hygiene };
    if (name === "Travailler") {
      const salary = getJobSalary(player.job);
      earn(salary);
      const after: Needs = { ...before, energy: Math.max(0, player.energy - 12), hunger: Math.max(0, player.hunger - 8) };
      update({ energy: after.energy, hunger: after.hunger, xp: player.xp + 25 });
      needsWarn(before, after);
      notify(`Shift terminé. +${money(salary)}.`);
    }
    if (name === "Manger") {
      const after: Needs = { ...before, hunger: Math.min(100, player.hunger + 28) };
      update({ hunger: after.hunger });
      needsWarn(before, after);
      notify("Café Touba et fataya. +28 faim.");
    }
    if (name === "Dormir") {
      const after: Needs = { ...before, energy: Math.min(100, player.energy + 30) };
      update({ energy: after.energy });
      needsWarn(before, after);
      notify("Repos terminé. +30 énergie.");
    }
    if (name === "Explorer") {
      const outcome = randomExploreOutcome();
      const after: Needs = {
        ...before,
        fun: Math.max(0, Math.min(100, player.fun + outcome.funDelta)),
        energy: Math.max(0, Math.min(100, player.energy + outcome.energyDelta)),
      };
      update({ fun: after.fun, energy: after.energy, xp: player.xp + outcome.xpDelta });
      needsWarn(before, after);
      notify(outcome.message);
    }
  };

  const begin = (name: string, cost: number) => {
    if (cost && !spend(cost)) return;
    setAction({ name, left: name === "Travailler" ? 8 : 5, total: name === "Travailler" ? 8 : 5 });
  };

  const travelTo = (zoneName: string) => {
    // Ignore retargeting while a trip is already in progress — the
    // prior project's review caught this: starting a new path from the
    // stale `currentZone` while actually mid-trip would cross open
    // map space.
    if (pathQueue) return;
    const dest = ZONES.find((z) => z.name === zoneName);
    if (!dest) return;
    if (dest.id === currentZone.id) {
      setMapOpen(false);
      setArrivedAt(dest);
      return;
    }
    setMapOpen(false);
    setArrivedAt(null);
    travelTarget.current = dest;
    setPathQueue(travelPath(currentZone.id, dest.id));
  };

  const onLockedClick = (districtName: string) => {
    setMapOpen(false);
    notify(`${districtName} — Bientôt disponible !`);
  };

  const playersHere = onlinePlayers.filter(
    (p) => p.location_name === player.location && p.id !== supabaseId,
  );

  const traveling = pathQueue ? travelTarget.current?.name ?? null : null;

  return (
    <main className="relative h-[100dvh] overflow-hidden bg-[#d5a866] text-white">
      <div className="absolute inset-0">
        <Scene
          appearance={appearance}
          playerPosition={position}
          walking={!!(direction[0] || direction[1]) || !!pathQueue}
          onlinePlayers={playersHere}
          onZoneClick={travelTo}
          onLockedClick={onLockedClick}
        />
      </div>
      <div className="pointer-events-none absolute inset-x-0 top-0 z-30 h-44 bg-gradient-to-b from-[#1d1712]/70 to-transparent" />

      <TopHud player={player} location={currentZone.name} onProfile={() => setProfile(true)} />
      <div className="absolute left-3 top-24 z-30 hidden md:block">
        <CulturalEventsHud />
      </div>
      <div className="absolute right-3 top-24 z-30 rounded-full border border-white/20 bg-[#2d2924]/82 px-3 py-2 text-xs font-bold backdrop-blur-xl">
        <span className="mr-2 inline-block h-2 w-2 rounded-full bg-[#4ce388]" />
        {isDemo ? "Mode aperçu" : `${onlinePlayers.length} en ligne`}
      </div>

      <QuickRail onMap={() => setMapOpen(true)} onProfile={() => setProfile(true)} />
      <Joystick direction={direction} setDirection={setDirection} />
      <NeedsHud player={player} />
      <Minimap current={currentZone.id} onTravel={travelTo} onLocked={onLockedClick} />
      <DailyBonus />

      <AnimatePresence>
        {traveling && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            className="pointer-events-none absolute inset-x-0 top-36 z-[65] flex justify-center"
          >
            <span className="rounded-full border border-white/20 bg-[#241b14]/90 px-4 py-2 text-xs font-bold">
              En route vers {traveling}…
            </span>
          </motion.div>
        )}
      </AnimatePresence>

      <AnimatePresence>
        {mapOpen && (
          <TravelMap
            current={currentZone.id}
            onClose={() => setMapOpen(false)}
            onTravel={travelTo}
            onLocked={onLockedClick}
          />
        )}
      </AnimatePresence>
      <AnimatePresence>
        {arrivedAt && !pathQueue && (
          <ActionPanel
            zone={arrivedAt}
            active={action}
            peopleHere={playersHere.length + 1}
            onClose={() => setArrivedAt(null)}
            onBegin={begin}
          />
        )}
      </AnimatePresence>
      {/* Persistent reopen button: once the action panel is closed and
          the player isn't mid-travel, there must still be a visible way
          back in — the prior project's review flagged this as a
          dead-end once the user closed the panel with X. */}
      {!arrivedAt && !pathQueue && (
        <button
          onClick={() => setArrivedAt(currentZone)}
          className="absolute bottom-24 left-1/2 z-40 -translate-x-1/2 rounded-full bg-[#ffd02d] px-5 py-3 text-sm font-black text-[#24180f] shadow-[0_12px_30px_#d889253b] md:bottom-28"
        >
          {currentZone.name}
        </button>
      )}
      <AnimatePresence>{profile && <Profile onClose={() => setProfile(false)} />}</AnimatePresence>
      {celebrate && <Celebration />}
    </main>
  );
}

function TopHud({ player, location, onProfile }: { player: any; location: string; onProfile: () => void }) {
  return (
    <header className="absolute inset-x-0 top-0 z-40 flex items-start justify-between gap-2 p-3 md:gap-3 md:p-5">
      <button
        onClick={onProfile}
        className="flex min-w-0 items-center gap-2 rounded-2xl border border-white/20 bg-[#302a24]/88 p-2 pr-3 shadow-2xl backdrop-blur-xl md:gap-3 md:pr-4"
      >
        <Avatar appearance={{ skinTone: player.skinTone, outfitColor: player.outfitColor, hairStyle: player.hairStyle as any, hairColor: player.hairColor }} size={32} />
        <span className="min-w-0 text-left">
          <b className="block truncate text-sm">{player.username}</b>
          <small className="block truncate text-white/60">
            Niv. {Math.floor(player.xp / 150) + 1} · {location}
          </small>
        </span>
      </button>
      <div className="flex shrink-0 items-center gap-3">
        <div className="rounded-2xl border border-white/20 bg-[#302a24]/90 px-3 py-3 shadow-2xl backdrop-blur-xl md:px-4">
          <span className="flex items-center gap-2 whitespace-nowrap text-sm text-[#ffd34d] md:text-base">
            <Coins size={22} weight="fill" />
            <b className="num">{money(player.balance)}</b>
            <Link href="/topup" className="grid h-7 w-7 place-items-center rounded-lg bg-[#ffd34d] text-black">
              +
            </Link>
          </span>
        </div>
      </div>
    </header>
  );
}

function QuickRail({ onMap, onProfile }: { onMap: () => void; onProfile: () => void }) {
  return (
    <nav className="absolute bottom-28 right-3 z-40 flex flex-col gap-2 md:bottom-32 md:right-5">
      {[["🗺️", onMap, "Carte"], ["☆", onProfile, "Profil"]].map(([icon, fn, label]: any) => (
        <button
          key={label}
          onClick={fn}
          aria-label={label}
          className="grid h-13 w-13 place-items-center rounded-2xl border border-white/25 bg-[#2c2924]/88 text-2xl shadow-xl backdrop-blur-xl transition hover:-translate-y-1 hover:bg-[#ffd02d] hover:text-black md:h-14 md:w-14"
        >
          {icon}
        </button>
      ))}
    </nav>
  );
}

function Joystick({ direction, setDirection }: { direction: [number, number]; setDirection: (d: [number, number]) => void }) {
  const bind = (d: [number, number]) => ({
    onPointerDown: () => setDirection(d),
    onPointerUp: () => setDirection([0, 0]),
    onPointerLeave: () => setDirection([0, 0]),
  });
  return (
    <div className="absolute bottom-24 left-4 z-40 grid h-32 w-32 touch-none place-items-center rounded-full border-2 border-white/35 bg-black/25 shadow-2xl backdrop-blur-sm md:bottom-28 md:left-8 md:h-36 md:w-36">
      <div className="grid grid-cols-3 grid-rows-3 gap-1">
        <span />
        <button aria-label="Avancer" {...bind([0, -1])}>▲</button>
        <span />
        <button aria-label="Gauche" {...bind([-1, 0])}>◀</button>
        <span className={`h-12 w-12 rounded-full border border-white/40 bg-white/45 shadow-inner ${direction[0] || direction[1] ? "scale-90" : ""}`} />
        <button aria-label="Droite" {...bind([1, 0])}>▶</button>
        <span />
        <button aria-label="Reculer" {...bind([0, 1])}>▼</button>
      </div>
    </div>
  );
}

function NeedsHud({ player }: { player: any }) {
  return (
    <footer className="absolute inset-x-2 bottom-2 z-[70] rounded-2xl border border-white/20 bg-[#302a24]/92 p-2 shadow-2xl backdrop-blur-xl md:left-1/2 md:right-auto md:w-[min(760px,70vw)] md:-translate-x-1/2 md:p-3">
      <div className="grid grid-cols-5 gap-2 md:gap-5">
        {needs.map(([emoji, key, label]) => {
          const v = player[key];
          const low = v < 20;
          const color = low ? "#ef5347" : v > 75 ? "#50cf75" : "#f3b942";
          return (
            <div key={key}>
              <div className="mb-1 flex items-center gap-1">
                <span>{emoji}</span>
                <span className="hidden text-[10px] font-bold sm:block">{label}</span>
                <b className="ml-auto text-[9px]">{v}%</b>
              </div>
              <div className={`h-1.5 overflow-hidden rounded-full bg-black/35 ${low ? "animate-pulse" : ""}`}>
                <motion.div
                  animate={{ width: `${v}%` }}
                  transition={{ type: "spring", stiffness: 80, damping: 18 }}
                  className="h-full rounded-full"
                  style={{ background: color, boxShadow: `0 0 10px ${color}` }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </footer>
  );
}

function Minimap({
  current,
  onTravel,
  onLocked,
}: {
  current: string;
  onTravel: (name: string) => void;
  onLocked: (name: string) => void;
}) {
  return (
    <div className="absolute bottom-28 right-20 z-40 grid h-20 w-20 grid-cols-3 gap-1 rounded-2xl border border-white/20 bg-[#241b14]/88 p-2 backdrop-blur-xl md:bottom-32 md:right-24">
      {ZONES.map((z) => (
        <button
          key={z.id}
          onClick={() => onTravel(z.name)}
          aria-label={z.name}
          className="h-full w-full rounded-full"
          style={{
            background: z.color,
            outline: z.id === current ? "2px solid #ffd02d" : "none",
          }}
        />
      ))}
      {LOCKED_DISTRICTS.slice(0, 3).map((d) => (
        <button
          key={d.name}
          onClick={() => onLocked(d.name)}
          aria-label={d.name}
          className="h-full w-full rounded-full opacity-40"
          style={{ background: d.color }}
        />
      ))}
    </div>
  );
}

function TravelMap({
  current,
  onClose,
  onTravel,
  onLocked,
}: {
  current: string;
  onClose: () => void;
  onTravel: (name: string) => void;
  onLocked: (name: string) => void;
}) {
  return (
    <motion.section
      initial={{ opacity: 0, scale: 0.96 }}
      animate={{ opacity: 1, scale: 1 }}
      exit={{ opacity: 0, scale: 0.96 }}
      className="absolute inset-3 z-[60] overflow-hidden rounded-[2rem] border border-white/20 bg-[#241b14]/94 p-5 shadow-2xl backdrop-blur-2xl md:inset-10"
    >
      <button onClick={onClose} className="absolute right-5 top-5 z-10 rounded-xl bg-white/10 p-2">
        <X />
      </button>
      <p className="text-sm font-bold text-[#ffd02d]">SE DÉPLACER · GRATUIT</p>
      <h2 className="text-4xl font-black tracking-[-.04em]">Carte de Dakar</h2>
      <div className="relative mt-5 h-[calc(100%-6rem)] overflow-y-auto rounded-3xl bg-[#1b140e] p-4">
        <div className="grid grid-cols-2 gap-3 md:grid-cols-3">
          {ZONES.map((z) => (
            <button
              key={z.id}
              onClick={() => onTravel(z.name)}
              className={`rounded-2xl border p-3 text-left shadow-xl transition hover:-translate-y-1 ${
                z.name === current ? "border-[#ffd02d] bg-[#2b211a] text-white" : "border-white/50 bg-[#fff4dd]/95 text-[#281c14]"
              }`}
            >
              <b className="block">{z.name}</b>
              <small className="opacity-60">{z.name === current ? "Tu es ici" : "Voyager · Gratuit"}</small>
            </button>
          ))}
          {LOCKED_DISTRICTS.map((d) => (
            <button
              key={d.name}
              onClick={() => onLocked(d.name)}
              className="rounded-2xl border border-white/20 bg-[#2a211a]/70 p-3 text-left opacity-60"
            >
              <b className="block">🔒 {d.name}</b>
              <small className="opacity-60">Bientôt disponible</small>
            </button>
          ))}
        </div>
      </div>
    </motion.section>
  );
}

function ActionPanel({
  zone,
  active,
  peopleHere,
  onClose,
  onBegin,
}: {
  zone: Zone;
  active: { name: string; left: number; total: number } | null;
  peopleHere: number;
  onClose: () => void;
  onBegin: (name: string, cost: number) => void;
}) {
  const { player } = useGame();
  const salary = getJobSalary(player.job);
  const actions = [
    [Briefcase, "Travailler", `+${money(salary)}`, 0, "#f5bd35"],
    [ForkKnife, "Manger", "1 500", 1500, "#ef6f4b"],
    [Bed, "Dormir", "Gratuit", 0, "#7d72cc"],
    [Compass, "Explorer", "Gratuit", 0, "#37a7b1"],
  ] as const;
  return (
    <motion.aside
      initial={{ y: "100%" }}
      animate={{ y: 0 }}
      exit={{ y: "100%" }}
      transition={{ type: "spring", stiffness: 250, damping: 28 }}
      className="absolute inset-x-0 bottom-0 z-50 max-h-[72dvh] overflow-y-auto rounded-t-[2rem] border-t border-white/25 bg-[#261f19]/92 p-4 pb-24 shadow-[0_-24px_80px_#261207] backdrop-blur-2xl md:left-1/2 md:max-w-3xl md:-translate-x-1/2"
    >
      <div className="mx-auto h-1 w-12 rounded-full bg-white/30" />
      <button onClick={onClose} className="absolute right-4 top-4 rounded-xl bg-white/10 p-2">
        <X />
      </button>
      <div className="mt-4">
        <p className="text-xs font-black text-[#ffd34d]">TU ES À</p>
        <h2 className="text-3xl font-black">{zone.name}</h2>
        <p className="text-sm text-white/60">{zone.description}</p>
      </div>
      {active ? (
        <div className="mt-5 rounded-2xl bg-black/25 p-4">
          <div className="flex justify-between">
            <b>{active.name}</b>
            <b className="num text-3xl text-[#ffd34d]">00:{String(active.left).padStart(2, "0")}</b>
          </div>
          <div className="mt-3 h-2 overflow-hidden rounded-full bg-white/10">
            <motion.div animate={{ width: `${((active.total - active.left) / active.total) * 100}%` }} className="h-full bg-[#ffd34d]" />
          </div>
        </div>
      ) : (
        <>
          <div className="mt-4 grid grid-cols-3 gap-2 md:grid-cols-4">
            {actions.map(([Icon, name, cost, value, color]) => (
              <button
                key={name}
                onClick={() => onBegin(name, value)}
                className="rounded-2xl bg-white/8 p-3 text-left transition hover:-translate-y-1 hover:bg-white/15 active:scale-[.98]"
              >
                <span className="grid h-10 w-10 place-items-center rounded-xl text-black" style={{ background: color }}>
                  <Icon size={21} weight="fill" />
                </span>
                <b className="mt-2 block text-xs">{name}</b>
                <small className="text-[9px] text-white/45">{cost}</small>
              </button>
            ))}
            <Link
              href="/shop"
              className="rounded-2xl bg-white/8 p-3 text-left transition hover:-translate-y-1 hover:bg-white/15 active:scale-[.98]"
            >
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-[#37a7b1] text-black">
                <ShoppingBagOpen size={21} weight="fill" />
              </span>
              <b className="mt-2 block text-xs">Boutique</b>
              <small className="text-[9px] text-white/45">Ouvrir</small>
            </Link>
            <Link
              href="/chat"
              className="rounded-2xl bg-white/8 p-3 text-left transition hover:-translate-y-1 hover:bg-white/15 active:scale-[.98]"
            >
              <span className="grid h-10 w-10 place-items-center rounded-xl bg-[#4bbd72] text-black">
                <ChatCircleDots size={21} weight="fill" />
              </span>
              <b className="mt-2 block text-xs">Chat</b>
              <small className="text-[9px] text-white/45">Ouvrir</small>
            </Link>
          </div>
          <div className="mt-3">
            <VoiceRoom location={zone.name} peopleHere={peopleHere} />
          </div>
        </>
      )}
    </motion.aside>
  );
}

function Profile({ onClose }: { onClose: () => void }) {
  const { player } = useGame();
  return (
    <>
      <motion.button onClick={onClose} className="absolute inset-0 z-50 bg-black/45" />
      <motion.aside
        initial={{ x: "-100%" }}
        animate={{ x: 0 }}
        exit={{ x: "-100%" }}
        className="absolute inset-y-0 left-0 z-[60] w-[min(88vw,380px)] bg-[#2b2018]/96 p-5 backdrop-blur-xl"
      >
        <button onClick={onClose} className="absolute right-4 top-4 p-2">
          <X />
        </button>
        <Avatar
          appearance={{ skinTone: player.skinTone, outfitColor: player.outfitColor, hairStyle: player.hairStyle as any, hairColor: player.hairColor, eyeShape: player.eyeShape as any, accessory: player.accessory as any }}
          size={120}
        />
        <h2 className="mt-4 text-3xl font-black">{player.username}</h2>
        <p className="text-white/50">
          {player.job} · {player.background}
        </p>
        <div className="mt-6 rounded-2xl bg-[#ffd34d] p-4 text-black">
          <Coins weight="fill" />
          <b className="mt-2 block">{money(player.balance)}</b>
        </div>
        <p className="mt-4 text-sm text-white/60">
          {player.days} jour à Dakar · {player.achievements.length} succès
        </p>
      </motion.aside>
    </>
  );
}

function Celebration() {
  return (
    <div className="pointer-events-none absolute inset-0 z-[80] overflow-hidden">
      {Array.from({ length: 30 }).map((_, i) => (
        <span
          key={i}
          className="absolute -top-4 h-3 w-2"
          style={{
            left: `${(i * 37) % 100}%`,
            background: ["#ffd34d", "#ef6f4b", "#4bbd72", "#39a7b4"][i % 4],
            animation: `confetti-fall ${0.8 + (i % 5) * 0.12}s ease-out forwards`,
          }}
        />
      ))}
      <motion.div
        initial={{ scale: 0.2, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        className="absolute left-1/2 top-1/3 -translate-x-1/2 rounded-3xl bg-[#ffd34d] px-7 py-5 text-center text-black shadow-[0_0_80px_#ffd34d]"
      >
        <b className="text-2xl">Jërejëf</b>
        <small className="block">Action terminée</small>
      </motion.div>
    </div>
  );
}

function WorldLoading() {
  return (
    <div className="grid h-full w-full place-items-center bg-[linear-gradient(#e6ad68,#3a594b)] text-[#2d1c12]">
      <div className="text-center">
        <b className="text-3xl">DAKARLIFE</b>
        <p className="mt-2 text-sm font-bold">Le monde se réveille...</p>
      </div>
    </div>
  );
}
