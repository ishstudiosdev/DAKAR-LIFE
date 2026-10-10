"use client";
import Link from "next/link";
import { AnimatePresence, motion } from "motion/react";
import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { money, useGame } from "./game-provider";
import { StarterRoom } from "./starter-room";
import { CulturalEventsHud } from "./cultural-events";
import { DailyBonus } from "./daily-bonus";
import { isMagalActive } from "@/lib/events";
const VoiceRoom = dynamic(() => import("./voice-room").then((m) => m.VoiceRoom), {
  ssr: false,
  loading: () => (
    <div className="h-12 w-48 animate-pulse rounded-2xl bg-white/5" />
  ),
});
import {
  Bed,
  Briefcase,
  ChatCircleDots,
  Coins,
  Crown,
  Drop,
  ForkKnife,
  Lightning,
  MapPin,
  Medal,
  Microphone,
  MoonStars,
  ShoppingBagOpen,
  Smiley,
  Storefront,
  UsersThree,
  X,
} from "./icons";
type District = {
  name: string;
  desc: string;
  cost: number;
  time: string;
  color: string;
  path: string;
  x: number;
  y: number;
};
function blobPath(cx: number, cy: number, r: number, seed: number) {
  const points = 10;
  const pts: [number, number][] = [];
  for (let i = 0; i < points; i++) {
    const a = (i / points) * Math.PI * 2;
    const jitter = 0.78 + 0.26 * Math.sin(seed + i * 2.3);
    const rad = r * jitter;
    pts.push([cx + Math.cos(a) * rad, cy + Math.sin(a) * rad * 0.84]);
  }
  let d = `M ${pts[0][0].toFixed(1)} ${pts[0][1].toFixed(1)} `;
  for (let i = 0; i < points; i++) {
    const cur = pts[i];
    const next = pts[(i + 1) % points];
    const mid = [(cur[0] + next[0]) / 2, (cur[1] + next[1]) / 2];
    d += `Q ${cur[0].toFixed(1)} ${cur[1].toFixed(1)} ${mid[0].toFixed(1)} ${mid[1].toFixed(1)} `;
  }
  return d + "Z";
}
// Peninsula districts keep their hand-tuned coastline shapes (unchanged pixel
// coordinates in the original 900x700 space). The banlieue cluster below adds
// 9 more neighborhoods in a widened viewBox (-520 to 900) using generated blobs.
// Geography is stylized for playability, not a literal map.
const districts: District[] = [
  {
    name: "Yoff",
    desc: "Plage, pêche et traditions léboues.",
    cost: 300,
    time: "6 min",
    color: "#e89a3d",
    path: "M65 90 L245 62 L305 178 L248 280 L72 245 L38 164 Z",
    x: 48,
    y: 24,
  },
  {
    name: "Parcelles",
    desc: "Vie de quartier et vraie teranga.",
    cost: 350,
    time: "8 min",
    color: "#d66b43",
    path: "M250 62 L465 82 L493 218 L305 267 L305 178 Z",
    x: 60.7,
    y: 23,
  },
  {
    name: "VDN",
    desc: "Grande avenue et nouvelles adresses.",
    cost: 500,
    time: "11 min",
    color: "#e7b43b",
    path: "M470 84 L652 116 L670 277 L502 307 L493 218 Z",
    x: 74,
    y: 26,
  },
  {
    name: "Almadies",
    desc: "Océan, restaurants et nuits animées.",
    cost: 650,
    time: "14 min",
    color: "#c9573f",
    path: "M38 170 L248 286 L232 442 L58 468 L20 340 Z",
    x: 46.8,
    y: 52,
  },
  {
    name: "Grand Dakar",
    desc: "Le grand carrefour qui ne dort jamais.",
    cost: 300,
    time: "7 min",
    color: "#e1883e",
    path: "M252 280 L496 223 L514 414 L360 488 L230 440 Z",
    x: 62,
    y: 50,
  },
  {
    name: "Médina",
    desc: "Musique, artisanat et histoire populaire.",
    cost: 250,
    time: "5 min",
    color: "#d85b45",
    path: "M360 490 L520 416 L646 484 L605 638 L406 664 L322 580 Z",
    x: 69,
    y: 73,
  },
  {
    name: "Sandaga",
    desc: "Le marché où tout Dakar se rencontre.",
    cost: 300,
    time: "6 min",
    color: "#efbe3b",
    path: "M518 312 L672 279 L758 395 L646 483 L516 414 Z",
    x: 78.5,
    y: 47,
  },
  {
    name: "Plateau",
    desc: "Bureaux, banques et grandes ambitions.",
    cost: 450,
    time: "9 min",
    color: "#d9783e",
    path: "M650 486 L760 397 L860 478 L823 645 L608 640 Z",
    x: 84,
    y: 70,
  },
  {
    name: "Thiès",
    desc: "Grande ville voisine, le bout de la ligne.",
    cost: 3500,
    time: "55 min",
    color: "#a0522d",
    path: blobPath(-440, 110, 95, 1.1),
    x: 5.6,
    y: 15.7,
  },
  {
    name: "Guédiawaye",
    desc: "Grande banlieue populaire, énergie ouvrière.",
    cost: 320,
    time: "12 min",
    color: "#c77b3d",
    path: blobPath(-270, 110, 85, 2.4),
    x: 17.6,
    y: 15.7,
  },
  {
    name: "HLM",
    desc: "Quartier de logements accessibles et marché textile.",
    cost: 280,
    time: "7 min",
    color: "#d9a441",
    path: blobPath(-100, 130, 70, 3.6),
    x: 29.6,
    y: 18.6,
  },
  {
    name: "Pikine",
    desc: "La plus grande banlieue de Dakar, toujours animée.",
    cost: 350,
    time: "13 min",
    color: "#b86a4a",
    path: blobPath(-440, 350, 100, 4.8),
    x: 5.6,
    y: 50,
  },
  {
    name: "Rufisque",
    desc: "Ville côtière historique, comptoir colonial d'antan.",
    cost: 900,
    time: "25 min",
    color: "#8a6a4f",
    path: blobPath(-270, 350, 85, 5.9),
    x: 17.6,
    y: 50,
  },
  {
    name: "Liberté",
    desc: "Quartier résidentiel de la classe moyenne.",
    cost: 320,
    time: "8 min",
    color: "#cf8f52",
    path: blobPath(-100, 360, 70, 7.2),
    x: 29.6,
    y: 51.4,
  },
  {
    name: "Ouakam",
    desc: "Quartier côtier près de la base militaire.",
    cost: 400,
    time: "9 min",
    color: "#5a9b8f",
    path: blobPath(-440, 580, 80, 8.5),
    x: 5.6,
    y: 82.9,
  },
  {
    name: "Ngor",
    desc: "Petit village de pêcheurs et plage mythique.",
    cost: 420,
    time: "10 min",
    color: "#3f8b8f",
    path: blobPath(-270, 580, 70, 9.7),
    x: 17.6,
    y: 82.9,
  },
  {
    name: "Mermoz",
    desc: "Quartier résidentiel chic près de l'océan.",
    cost: 480,
    time: "9 min",
    color: "#4f8f8a",
    path: blobPath(-100, 580, 75, 11),
    x: 29.6,
    y: 82.9,
  },
  {
    name: "Touba",
    desc: "Ville sainte du mouridisme, lieu de pèlerinage.",
    cost: 2500,
    time: "45 min",
    color: "#d8b466",
    path: blobPath(-440, 650, 70, 12.5),
    x: 5.6,
    y: 92.9,
  },
];
function playChime() {
  try {
    const Ctx = window.AudioContext || (window as any).webkitAudioContext;
    const ctx = new Ctx();
    const notes = [660, 880, 1100];
    notes.forEach((freq, i) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = "sine";
      osc.frequency.value = freq;
      const start = ctx.currentTime + i * 0.09;
      gain.gain.setValueAtTime(0, start);
      gain.gain.linearRampToValueAtTime(0.14, start + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0001, start + 0.4);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start(start);
      osc.stop(start + 0.45);
    });
    setTimeout(() => ctx.close(), 900);
  } catch {}
}
function fakePlayerCount(name: string) {
  let h = 0;
  for (let i = 0; i < name.length; i++) h = (h * 31 + name.charCodeAt(i)) >>> 0;
  return 1 + (h % 6);
}
const needDefs = [
  ["Faim", "hunger", "🍖"],
  ["Énergie", "energy", "🔋"],
  ["Fun", "fun", "🎉"],
  ["Social", "social", "👥"],
  ["Hygiène", "hygiene", "🚿"],
] as const;
export function GameWorldV2() {
  const { player, update, spend, earn, notify, onlinePlayers, supabaseId, isDemo } = useGame();
  const [selected, setSelected] = useState<District | null>(null);
  const [arrived, setArrived] = useState<District | null>(null);
  const [travelling, setTravelling] = useState(false);
  const [profile, setProfile] = useState(false);
  const [hover, setHover] = useState<District | null>(null);
  const current =
    districts.find((x) => x.name === player.location) ?? districts[5];
  const travel = (d: District) => {
    if (!spend(d.cost)) return;
    setTravelling(true);
    setTimeout(() => {
      const magalBonus = d.name === "Touba" && isMagalActive();
      update({
        location: d.name,
        energy: Math.max(0, player.energy - 3),
        xp: player.xp + (magalBonus ? 60 : 0),
        fun: magalBonus ? Math.min(100, player.fun + 25) : player.fun,
      });
      setTravelling(false);
      setSelected(null);
      setArrived(d);
      notify(
        magalBonus
          ? "🕌 Tu as rejoint le Grand Magal. Bénédiction reçue : +60 XP, +25 Fun."
          : `Bienvenue à ${d.name}. Jàmm rekk.`,
      );
    }, 1800);
  };
  const act = (type: string) => {
    if (type === "Travailler") {
      earn(5000);
      update({
        energy: Math.max(0, player.energy - 12),
        hunger: Math.max(0, player.hunger - 8),
        xp: player.xp + 25,
      });
      notify("Shift terminé. Tu as gagné 5 000 VCFA.");
    }
    if (type === "Manger" && spend(1500)) {
      update({ hunger: Math.min(100, player.hunger + 28) });
      notify("Thiéboudiène dégusté. +28 faim.");
    }
    if (type === "Dormir") {
      update({ energy: Math.min(100, player.energy + 30) });
      notify("Tu as bien dormi. +30 énergie.");
    }
    if (type === "Discuter") {
      update({ social: Math.min(100, player.social + 18) });
      notify("Waaw, bonne discussion. +18 social.");
    }
  };
  if (!player.introSeen)
    return <CityIntro onEnter={() => update({ introSeen: true })} />;
  if (!player.homeVisited)
    return <StarterRoom onLeave={() => update({ homeVisited: true })} />;
  return (
    <main className="relative h-[100dvh] overflow-hidden bg-[#1a0f0a] text-white">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_18%_15%,#a74725_0%,transparent_31%),linear-gradient(145deg,#351b0d,#0f312d)]" />
      <div className="absolute inset-0 opacity-10 [background-image:radial-gradient(#f7c866_1px,transparent_1px)] [background-size:18px_18px]" />
      <header className="absolute inset-x-0 top-0 z-40 flex items-start justify-between p-3 md:p-5">
        <button
          aria-label="Ouvrir le profil"
          onClick={() => setProfile(true)}
          className="focus-ring flex items-center gap-2 rounded-2xl border border-white/15 bg-[#2a1810]/90 p-2 pr-3 shadow-xl backdrop-blur-xl"
        >
          <Avatar color={player.skinTone} />
          <span className="hidden text-left sm:block">
            <b className="block text-sm">{player.username}</b>
            <small className="text-white/45">{player.job}</small>
          </span>
        </button>
        <CulturalEventsHud />
        <div className="flex items-center gap-2 rounded-2xl border border-white/15 bg-[#2a1810]/90 px-3 py-2 shadow-xl backdrop-blur-xl">
          <Coins size={21} weight="fill" className="text-[#e8a045]" />
          <b className="num text-sm text-[#e8a045]">{money(player.balance)}</b>
          <Link
            href="/topup"
            className="grid h-8 w-8 place-items-center rounded-xl bg-[#e8a045] font-black text-black"
          >
            +
          </Link>
        </div>
      </header>
      <section
        aria-label="Carte de Dakar"
        className="absolute inset-x-2 bottom-[6.6rem] top-2 overflow-hidden rounded-[2rem] border border-[#f5ca75]/35 bg-[#e4bc73] shadow-[0_25px_100px_#090300] md:inset-x-5 md:bottom-[7.5rem]"
      >
        <svg
          viewBox="-520 0 1420 700"
          role="img"
          aria-label="Carte illustrée de Dakar et sa banlieue"
          className="h-full w-full"
        >
          <defs>
            <pattern
              id="sand"
              width="24"
              height="24"
              patternUnits="userSpaceOnUse"
            >
              <circle cx="5" cy="5" r="1.5" fill="#fff" opacity=".35" />
            </pattern>
            <filter id="zoneShadow">
              <feDropShadow
                dx="0"
                dy="8"
                stdDeviation="7"
                floodColor="#4b210d"
                floodOpacity=".24"
              />
            </filter>
          </defs>
          <rect x="-520" width="1420" height="700" fill="#dfb46b" />
          <rect x="-520" width="1420" height="700" fill="url(#sand)" />
          <g pointerEvents="none" opacity=".6">
            <text
              x="-270"
              y="40"
              textAnchor="middle"
              fill="#5c2b19"
              fontSize="20"
              fontWeight="900"
              letterSpacing="2"
            >
              GRANDE BANLIEUE
            </text>
            <path
              d="M-20 360 C 60 345 140 300 230 280"
              fill="none"
              stroke="#fae7af"
              strokeWidth="8"
              strokeLinecap="round"
              strokeDasharray="4 16"
              opacity=".8"
            />
          </g>
          <path
            className="ocean"
            d="M824 0 C770 125 805 218 746 320 C820 410 865 520 825 700 L900 700 L900 0 Z"
            fill="#1a6b7a"
          />
          <path
            className="ocean"
            style={{ animationDelay: ".6s" }}
            d="M0 646 C145 615 270 665 410 638 C575 608 700 665 900 620 L900 700 L0 700 Z"
            fill="#226f80"
          />
          <path
            className="wave-line"
            d="M0 638 C145 607 270 657 410 630 C575 600 700 657 900 612 L1000 612 L1060 657 L1110 630 L1160 657 L1210 612"
            fill="none"
            stroke="#9fd9cf"
            strokeWidth="9"
            opacity=".8"
          />
          <path
            className="wave-line"
            style={{ animationDuration: "9s", animationDirection: "reverse" }}
            d="M0 620 C145 589 270 639 410 612 C575 582 700 639 900 594 L1000 594 L1060 639 L1110 612 L1160 639 L1210 594"
            fill="none"
            stroke="#f0d9a8"
            strokeWidth="5"
            strokeDasharray="18 22"
            opacity=".7"
          />
          <path
            className="wave-line"
            style={{ animationDuration: "7s" }}
            d="M842 0 C792 126 828 221 771 324 C834 418 882 527 846 700"
            fill="none"
            stroke="#7fc9c2"
            strokeWidth="7"
            opacity=".55"
          />
          <g
            fill="none"
            stroke="#fae7af"
            strokeWidth="7"
            strokeLinecap="round"
            opacity=".72"
          >
            <path d="M75 350 C245 324 386 350 740 306" />
            <path d="M252 91 C347 245 440 382 604 636" />
            <path d="M88 535 C320 520 520 540 813 500" />
          </g>
          {districts.map((d) => (
            <motion.path
              key={d.name}
              d={d.path}
              fill={d.color}
              stroke={player.location === d.name ? "#fff7d6" : "#7e391d"}
              strokeWidth={player.location === d.name ? 8 : 3}
              filter="url(#zoneShadow)"
              role="button"
              tabIndex={0}
              aria-label={`${d.name}, ${d.desc}`}
              onClick={() =>
                player.location === d.name ? setArrived(d) : setSelected(d)
              }
              onMouseEnter={() => setHover(d)}
              onMouseLeave={() => setHover(null)}
              onKeyDown={(e) =>
                e.key === "Enter" &&
                (player.location === d.name ? setArrived(d) : setSelected(d))
              }
              whileHover={{ filter: "brightness(1.12)", scale: 1.015 }}
              style={{ transformOrigin: `${d.x}% ${d.y}%`, cursor: "pointer" }}
            />
          ))}
          <g
            pointerEvents="none"
            stroke="#5c2b19"
            strokeWidth="4"
            strokeLinejoin="round"
          >
            <g transform="translate(105 150)">
              <path d="M0 45h80V18l-40-16-40 16z" fill="#f7d368" />
              <path d="M8 45V25h14v20M58 45V25h14v20" fill="#d65e3e" />
              <path d="M30 45V20h20v25" fill="#fff0c2" />
            </g>
            <g transform="translate(352 130)">
              <path d="M0 52h88V25H0z" fill="#f0b33d" />
              <path d="M-6 25h100L82 4H8z" fill="#d94f3d" />
              <path d="M13 25v27M34 25v27M55 25v27M76 25v27" opacity=".55" />
            </g>
            <g transform="translate(544 192)">
              <path d="M0 52h82V26H0z" fill="#e6a33d" />
              <path d="M12 26c0-22 12-34 29-34s29 12 29 34" fill="#f5d56e" />
              <path d="M41-8v-20M32-28h18" />
              <path d="M8 52V5M74 52V5" />
            </g>
            <g transform="translate(84 354)" fill="none" stroke="#fff4c7">
              <path d="M0 8c16-16 32 16 48 0s32 16 48 0" />
              <path d="M0 27c16-16 32 16 48 0s32 16 48 0" />
            </g>
            <g transform="translate(382 390)">
              <circle cx="35" cy="15" r="12" fill="#318259" />
              <path d="M35 27v42M35 45L12 32M35 52l24-17" />
              <path d="M5 70h65" />
            </g>
            <g transform="translate(626 370)">
              <path d="M0 48h86V22H0z" fill="#e96643" />
              <path d="M-6 22h98L78 0H10z" fill="#f6cf5b" />
              <path d="M20 22v26M44 22v26M68 22v26" />
              <path d="M-10 48h106" stroke="#c94d33" strokeWidth="3" />
            </g>
            <g transform="translate(437 478)">
              <rect x="-6" y="40" width="92" height="20" fill="#2a7d5c" />
              <path d="M40 40c0-26 14-40 32-40s32 14 32 40" fill="#f3e4bd" />
              <rect x="34" y="-18" width="4" height="18" fill="#e8a045" />
              <circle cx="36" cy="-22" r="5" fill="none" stroke="#e8a045" strokeWidth="2" />
              <rect x="-2" y="18" width="18" height="22" fill="#1d5b40" />
              <rect x="62" y="18" width="18" height="22" fill="#1d5b40" />
              <path d="M-2 18c0-14 8-20 18-20M62 18c0-14 8-20 18-20" fill="none" stroke="#2a7d5c" strokeWidth="2" />
            </g>
            <g transform="translate(700 440)">
              <path d="M0 68h30V10h-30z" fill="#c7823a" />
              <path d="M38 68h26V-24h-26z" fill="#e8a045" />
              <path d="M70 68h24V22h-24z" fill="#c7823a" />
              <path d="M4 10v58M8 10v58M12 10v58M42-24v92M48-24v92M54-24v92M60-24v92M74 22v46M80 22v46" stroke="#5c2b19" strokeWidth="1.4" opacity=".5" />
            </g>
          </g>
          {districts.map((d) => (
            <g key={`${d.name}-label`} pointerEvents="none">
              <text
                x={d.x * 14.2 - 520}
                y={d.y * 7 + (player.location === d.name ? 24 : 0)}
                textAnchor="middle"
                fill="#32170c"
                fontSize="17"
                fontWeight="900"
                style={{
                  paintOrder: "stroke",
                  stroke: "#f7d99e",
                  strokeWidth: 5,
                }}
              >
                {d.name.toUpperCase()}
              </text>
            </g>
          ))}
        </svg>
        {hover && (
          <div
            className="pointer-events-none absolute z-30 -translate-x-1/2 -translate-y-full rounded-xl bg-[#2a1810] px-3 py-2 text-xs font-bold shadow-xl"
            style={{ left: `${hover.x}%`, top: `${hover.y}%` }}
          >
            {hover.name}
            <span className="block font-normal text-white/55">
              {hover.desc}
            </span>
          </div>
        )}
        <motion.div
          className="absolute z-40 -translate-x-1/2 -translate-y-1/2"
          initial={false}
          animate={{ left: `${current.x}%`, top: `${current.y}%` }}
          transition={{ duration: 1.7, ease: [0.22, 1, 0.36, 1] }}
        >
          <span className="absolute -inset-2 animate-ping rounded-full bg-[#e8a045]/50" />
          <div
            className="relative grid h-10 w-10 place-items-center rounded-full border-[3px] border-[#e8a045] shadow-xl"
            style={{ background: player.skinTone }}
          >
            <span className="mt-3 h-5 w-7 rounded-t-full bg-[#2d6a4f]" />
          </div>
          {player.isPresident && (
            <span className="absolute -left-1 -top-2 grid h-5 w-5 rotate-[-18deg] place-items-center rounded-full border-2 border-[#1a0f0a] bg-[#e8a045] text-black">
              <Crown size={11} weight="fill" />
            </span>
          )}
          {(isDemo
            ? fakePlayerCount(current.name) > 1
            : onlinePlayers.filter((p) => p.location_name === current.name && p.id !== supabaseId).length > 0) && (
            <span className="absolute -right-1 -top-1 grid h-5 w-5 place-items-center rounded-full border-2 border-[#1a0f0a] bg-[#52b788] text-[#0f2419]">
              <Microphone size={10} weight="fill" />
            </span>
          )}
        </motion.div>
        {!isDemo && onlinePlayers.length > 0
          ? onlinePlayers
              .filter((p) => p.id !== supabaseId)
              .map((p, i) => {
                const d = districts.find((x) => x.name === p.location_name);
                if (!d) return null;
                return (
                  <motion.span
                    key={p.id}
                    className="npc-dot absolute z-20 grid h-5 w-5 place-items-center rounded-full border border-[#f5e6d3]/70 text-[7px] font-black text-[#1a0f0a]"
                    animate={{ left: `${d.x}%`, top: `${d.y}%`, x: [0, 4, -2, 0], y: [0, -4, 2, 0] }}
                    transition={{
                      left: { duration: 1.4 },
                      top: { duration: 1.4 },
                      x: { repeat: Infinity, duration: 3 + (i % 5) * 0.4 },
                      y: { repeat: Infinity, duration: 3 + (i % 5) * 0.4 },
                    }}
                    style={{ background: p.skin_tone }}
                    title={p.username}
                  >
                    {p.is_president && (
                      <Crown
                        size={9}
                        weight="fill"
                        className="absolute -right-1 -top-1.5 rotate-[14deg] text-[#e8a045]"
                      />
                    )}
                    {p.username.slice(0, 2).toUpperCase()}
                  </motion.span>
                );
              })
          : [
              [27, 31, "MF", "#52b788"],
              [55, 19, "AB", "#e8a045"],
              [70, 39, "PN", "#e2574c"],
              [43, 65, "SK", "#3ba8b8"],
              [81, 61, "CF", "#c98761"],
            ].map(([x, y, n, c], i) => (
              <motion.span
                key={String(n)}
                className="npc-dot absolute z-20 grid h-5 w-5 place-items-center rounded-full border border-[#f5e6d3]/70 text-[7px] font-black text-[#1a0f0a]"
                animate={{ x: [0, 5, -3, 0], y: [0, -5, 3, 0] }}
                transition={{ repeat: Infinity, duration: 3 + i * 0.4 }}
                style={{ left: `${x}%`, top: `${y}%`, background: c as string }}
              >
                {n}
              </motion.span>
            ))}
        <div className="absolute bottom-4 left-4 rounded-xl bg-[#2a1810]/85 px-3 py-2 text-[10px] font-bold backdrop-blur">
          <span className="mr-2 inline-block h-2 w-2 rounded-full bg-[#52b788]" />
          {!isDemo
            ? `${onlinePlayers.length} joueur${onlinePlayers.length > 1 ? "s" : ""} en ligne`
            : "2 847 joueurs en ville"}
        </div>
      </section>
      <NeedsHud />
      <AnimatePresence>
        {selected && (
          <TravelConfirm
            from={current}
            to={selected}
            onClose={() => setSelected(null)}
            onConfirm={() => travel(selected)}
          />
        )}
      </AnimatePresence>
      <AnimatePresence>
        {travelling && (
          <TravelOverlay from={current} to={selected ?? current} />
        )}
      </AnimatePresence>
      <AnimatePresence>
        {arrived && !travelling && (
          <LocationPanel
            key={arrived.name}
            district={arrived}
            onClose={() => setArrived(null)}
            onAction={act}
          />
        )}
      </AnimatePresence>
      <AnimatePresence>
        {profile && <ProfilePanel onClose={() => setProfile(false)} />}
      </AnimatePresence>
      <DailyBonus />
    </main>
  );
}
function CityIntro({ onEnter }: { onEnter: () => void }) {
  const { player } = useGame();
  return (
    <motion.main
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="relative grid min-h-[100dvh] place-items-center overflow-hidden bg-[#d45e36] text-white"
    >
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_50%_5%,#f9c857,transparent_45%),linear-gradient(#c64f31,#243f35)]" />
      <motion.div
        initial={{ y: 100 }}
        animate={{ y: 0 }}
        transition={{ duration: 1.2, ease: [0.22, 1, 0.36, 1] }}
        className="absolute inset-x-0 bottom-0 h-[42%]"
      >
        <svg
          viewBox="0 0 1200 400"
          className="h-full w-full"
          preserveAspectRatio="none"
        >
          <path
            d="M0 400V240h85v-70h70v80h65V120h95v135h55V205h82v50h75V80h105v175h65v-95h92v95h70V190h100v65h92v145z"
            fill="#162c27"
          />
          <path d="M580 80V20M548 80h64" stroke="#e8a045" strokeWidth="12" />
        </svg>
      </motion.div>
      <div className="relative z-10 px-5 text-center">
        <motion.p
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.5 }}
          className="text-sm font-black text-[#402012]"
        >
          TERANGA, {player.username.toUpperCase()}
        </motion.p>
        <motion.h1
          initial={{ opacity: 0, y: 35 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 0.9 }}
          className="mt-3 text-5xl font-black leading-[.88] tracking-[-.06em] md:text-8xl"
        >
          Bienvenue à<br />
          Dakar.
        </motion.h1>
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          transition={{ delay: 1.8 }}
          className="mt-7 space-y-2 text-lg font-bold"
        >
          <p>
            Tu commences ta vie à{" "}
            <span className="text-[#fbe07f]">{player.location}</span>.
          </p>
          <p>
            Tu es <span className="text-[#fbe07f]">{player.job}</span>. Bonne
            chance.
          </p>
        </motion.div>
        <motion.button
          initial={{ opacity: 0, y: 15 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ delay: 2.7 }}
          onClick={onEnter}
          className="focus-ring mt-8 rounded-2xl bg-[#e8a045] px-7 py-4 text-lg font-black text-black"
        >
          Entrer dans la ville
        </motion.button>
      </div>
    </motion.main>
  );
}
function NeedsHud() {
  const { player } = useGame();
  return (
    <footer className="absolute inset-x-2 bottom-2 z-40 rounded-2xl border border-white/15 bg-[#2a1810]/95 p-2 shadow-2xl backdrop-blur-xl md:inset-x-5 md:bottom-4 md:p-3">
      <div className="mx-auto grid max-w-4xl grid-cols-5 gap-1.5 md:gap-4">
        {needDefs.map(([label, key, emoji]) => {
          const v = player[key];
          const low = v < 25;
          const color = low
            ? "#e2574c"
            : v > 75
              ? "#52b788"
              : v > 45
                ? "#e8a045"
                : "#d97b4c";
          return (
            <div
              key={label}
              className={low ? "need-low rounded-lg p-1" : ""}
            >
              <div className="mb-1 flex items-center gap-1">
                <span
                  className={`text-sm leading-none ${low ? "need-low-icon" : ""}`}
                >
                  {emoji}
                </span>
                <span
                  className={`hidden text-[10px] font-bold sm:block ${low ? "text-[#e2574c]" : ""}`}
                >
                  {label}
                </span>
                <b className="num ml-auto text-[9px]">{v}%</b>
              </div>
              <div className="h-1.5 overflow-hidden rounded-full bg-white/10">
                <motion.div
                  animate={{ width: `${v}%` }}
                  transition={{ type: "spring", stiffness: 90, damping: 18 }}
                  className="h-full rounded-full"
                  style={{
                    background: color,
                    boxShadow: `0 0 10px ${color}88`,
                  }}
                />
              </div>
            </div>
          );
        })}
      </div>
    </footer>
  );
}
function TravelConfirm({
  from,
  to,
  onClose,
  onConfirm,
}: {
  from: District;
  to: District;
  onClose: () => void;
  onConfirm: () => void;
}) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="absolute inset-0 z-50 grid place-items-center bg-black/55 p-4 backdrop-blur-sm"
    >
      <motion.section
        initial={{ scale: 0.88, y: 30 }}
        animate={{ scale: 1, y: 0 }}
        exit={{ scale: 0.9, y: 20 }}
        className="w-full max-w-sm rounded-[2rem] bg-[#2a1810] p-5 shadow-2xl"
      >
        <button
          onClick={onClose}
          className="float-right rounded-xl bg-white/8 p-2"
        >
          <X />
        </button>
        <p className="text-sm font-bold text-[#e8a045]">Voyager vers</p>
        <h2 className="mt-1 text-3xl font-black">{to.name}</h2>
        <p className="mt-2 text-sm text-white/55">{to.desc}</p>
        <div className="mt-6 flex items-center justify-between rounded-2xl bg-white/6 p-4">
          <span>
            <small className="block text-white/40">Depuis {from.name}</small>
            <b>{to.time} en car rapide</b>
          </span>
          <b className="text-[#e8a045]">{money(to.cost)}</b>
        </div>
        <button
          onClick={onConfirm}
          className="focus-ring mt-4 w-full rounded-2xl bg-[#e8a045] p-4 font-black text-black"
        >
          Confirmer le trajet
        </button>
      </motion.section>
    </motion.div>
  );
}
function TravelOverlay({ from, to }: { from: District; to: District }) {
  return (
    <motion.div
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      exit={{ opacity: 0 }}
      className="absolute inset-0 z-[60] grid place-items-center bg-[#2b160c]/75 backdrop-blur-md"
    >
      <div className="text-center">
        <motion.div
          animate={{ x: [-70, 70] }}
          transition={{ duration: 1.4, ease: "easeInOut" }}
          className="mx-auto grid h-14 w-14 place-items-center rounded-full border-4 border-white bg-[#e8a045] text-black"
        >
          <MapPin size={28} weight="fill" />
        </motion.div>
        <p className="mt-5 text-2xl font-black">
          {from.name} → {to.name}
        </p>
        <p className="mt-1 text-sm text-white/55">
          En route dans les rues de Dakar...
        </p>
      </div>
    </motion.div>
  );
}
function LocationPanel({
  district,
  onClose,
  onAction,
}: {
  district: District;
  onClose: () => void;
  onAction: (x: string) => void;
}) {
  const { onlinePlayers, supabaseId, isDemo } = useGame();
  const peopleHere = isDemo
    ? fakePlayerCount(district.name)
    : onlinePlayers.filter((p) => p.location_name === district.name && p.id !== supabaseId).length;
  const [active, setActive] = useState<{
    name: string;
    seconds: number;
    total: number;
  } | null>(null);
  const [celebrate, setCelebrate] = useState(false);
  const actions = [
    [Briefcase, "Travailler", "+5 000", "1h", "#f3be3d"],
    [ForkKnife, "Manger", "1 500", "15 min", "#ef704c"],
    [MoonStars, "Dormir", "Gratuit", "3h", "#9b71d0"],
    [Storefront, "Boutique", "Variable", "5 min", "#3ba8b8"],
    [ChatCircleDots, "Discuter", "Gratuit", "10 min", "#52b788"],
  ] as const;
  useEffect(() => {
    if (!active) return;
    if (active.seconds <= 0) {
      onAction(active.name);
      playChime();
      setCelebrate(true);
      const done = setTimeout(() => {
        setCelebrate(false);
        setActive(null);
      }, 1500);
      return () => clearTimeout(done);
    }
    const tick = setTimeout(
      () => setActive({ ...active, seconds: active.seconds - 1 }),
      1000,
    );
    return () => clearTimeout(tick);
  }, [active]);
  const begin = (name: string, index: number) => {
    if (index === 3) {
      location.assign("/shop");
      return;
    }
    setActive({
      name,
      seconds: index === 0 ? 6 : index === 2 ? 5 : 4,
      total: index === 0 ? 6 : index === 2 ? 5 : 4,
    });
  };
  return (
    <motion.aside
      initial={{ y: "100%" }}
      animate={{ y: 0 }}
      exit={{ y: "100%" }}
      transition={{ type: "spring", damping: 28 }}
      className="absolute inset-x-0 bottom-0 z-50 max-h-[78dvh] overflow-y-auto rounded-t-[2rem] bg-[#2a1810] p-4 pb-24 shadow-[0_-30px_90px_#160902] md:left-1/2 md:max-w-2xl md:-translate-x-1/2"
    >
      <div className="mx-auto h-1 w-12 rounded-full bg-white/20" />
      <button
        onClick={onClose}
        className="absolute right-4 top-4 rounded-xl bg-white/8 p-2"
      >
        <X />
      </button>
      <LocationIllustration district={district} />
      <p className="mt-4 text-xs font-bold text-[#e8a045]">TU ES ARRIVÉ</p>
      <h2 className="mt-1 text-4xl font-black">{district.name}</h2>
      <p className="mt-2 text-white/55">{district.desc}</p>
      <div className="mt-4">
        <VoiceRoom location={district.name} peopleHere={peopleHere} />
      </div>
      <div className="mt-6 grid grid-cols-2 gap-2 sm:grid-cols-5">
        {actions.map(([I, x, cost, time, color], i) => (
          <button
            key={x}
            disabled={!!active}
            onClick={() => begin(x, i)}
            className="focus-ring rounded-2xl bg-white/7 p-3 text-left transition hover:-translate-y-1 hover:bg-white/12 active:scale-95 disabled:opacity-45"
          >
            <span
              className="grid h-11 w-11 place-items-center rounded-xl text-[#1a0f0a] shadow-lg"
              style={{ background: color }}
            >
              <I size={21} weight="fill" />
            </span>
            <b className="mt-3 block text-sm">{x}</b>
            <small className="text-[10px] text-white/40">
              {cost} · {time}
            </small>
          </button>
        ))}
      </div>
      <AnimatePresence>
        {active && (
          <motion.div
            initial={{ opacity: 0, y: 15 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0 }}
            className="mt-4 overflow-hidden rounded-2xl border border-white/10 bg-[#241508] p-4"
          >
            <div className="flex items-center justify-between">
              <span>
                <small className="block text-white/45">Action en cours</small>
                <b>{active.name}</b>
              </span>
              <b className="num text-2xl text-[#e8a045]">
                00:{String(active.seconds).padStart(2, "0")}
              </b>
            </div>
            <div className="mt-3 h-2 overflow-hidden rounded-full bg-white/10">
              <motion.div
                className="h-full bg-[#e8a045]"
                animate={{
                  width: `${((active.total - active.seconds) / active.total) * 100}%`,
                }}
                transition={{ duration: 0.8 }}
              />
            </div>
          </motion.div>
        )}
      </AnimatePresence>
      {celebrate && <CelebrationBurst />}
    </motion.aside>
  );
}
function LocationIllustration({ district }: { district: District }) {
  return (
    <div
      className="relative mt-4 h-28 overflow-hidden rounded-2xl"
      style={{
        background: `linear-gradient(145deg,${district.color},#7d2d1f)`,
      }}
    >
      <div className="absolute inset-0 opacity-25 [background-image:radial-gradient(#fff_1px,transparent_1px)] [background-size:14px_14px]" />
      <div className="absolute bottom-0 left-[8%] h-12 w-16 bg-[#2b1b11]" />
      <div className="absolute bottom-0 left-[28%] h-20 w-20 rounded-t-full bg-[#3b2517]" />
      <div className="absolute bottom-0 left-[55%] h-16 w-28 bg-[#2b1b11]" />
      <div className="absolute bottom-0 right-[7%] h-24 w-4 bg-[#3b2517]" />
      <div className="absolute bottom-20 right-[4%] h-3 w-10 bg-[#e8a045]" />
      <div className="absolute left-5 top-4">
        <b className="block text-xl">{district.name}</b>
        <small className="text-white/70">Dakar bou bess</small>
      </div>
    </div>
  );
}
function CelebrationBurst() {
  const colors = ["#e8a045", "#ef704c", "#52b788", "#3ba8b8"];
  return (
    <div className="pointer-events-none fixed inset-0 z-[80] overflow-hidden">
      {Array.from({ length: 28 }).map((_, i) => (
        <span
          key={i}
          className="absolute -top-4 h-3 w-2"
          style={{
            left: `${(i * 37) % 100}%`,
            background: colors[i % 4],
            animation: `confetti-fall ${0.9 + (i % 5) * 0.13}s ease-out forwards`,
            animationDelay: `${(i % 6) * 0.04}s`,
          }}
        />
      ))}
      <motion.div
        initial={{ scale: 0.2, opacity: 0 }}
        animate={{ scale: 1, opacity: 1 }}
        className="absolute left-1/2 top-1/3 -translate-x-1/2 rounded-3xl bg-[#e8a045] px-6 py-4 text-center text-black shadow-[0_0_70px_#e8a045]"
      >
        <b className="text-xl">Jërejëf !</b>
        <small className="block">Action terminée</small>
      </motion.div>
    </div>
  );
}
function ProfilePanel({ onClose }: { onClose: () => void }) {
  const { player } = useGame();
  return (
    <>
      <motion.button
        aria-label="Fermer"
        onClick={onClose}
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        exit={{ opacity: 0 }}
        className="absolute inset-0 z-50 bg-black/50"
      />
      <motion.aside
        initial={{ x: "-100%" }}
        animate={{ x: 0 }}
        exit={{ x: "-100%" }}
        className="absolute inset-y-0 left-0 z-[60] w-[min(88vw,380px)] bg-[#2a1810] p-5"
      >
        <button
          onClick={onClose}
          className="absolute right-4 top-4 rounded-xl bg-white/8 p-2"
        >
          <X />
        </button>
        <div className="mt-10">
          <Avatar color={player.skinTone} large />
          <h2 className="mt-4 text-3xl font-black">{player.username}</h2>
          <p className="text-white/45">
            {player.job} · Niveau {Math.floor(player.xp / 150) + 1}
          </p>
        </div>
        <div className="mt-6 grid grid-cols-2 gap-2">
          <div className="rounded-2xl bg-[#e8a045] p-4 text-black">
            <Coins weight="fill" />
            <b className="mt-3 block">{money(player.balance)}</b>
          </div>
          <div className="rounded-2xl bg-[#c85d40] p-4">
            <Medal weight="fill" />
            <b className="mt-3 block">{player.days} jour à Dakar</b>
          </div>
        </div>
        <h3 className="mt-7 font-black">Succès</h3>
        <p className="mt-2 rounded-xl bg-white/6 p-3 text-sm">
          Premier pas · Bienvenue dans la ville
        </p>
      </motion.aside>
    </>
  );
}
function Avatar({ color, large = false }: { color: string; large?: boolean }) {
  return (
    <span
      className={`relative grid shrink-0 place-items-center overflow-hidden border-2 border-[#e8a045] ${large ? "h-24 w-24 rounded-[1.6rem]" : "h-10 w-10 rounded-xl"}`}
      style={{ background: color }}
    >
      <span
        className={`${large ? "mt-10 h-16 w-20" : "mt-3 h-7 w-8"} rounded-t-full bg-[#166843]`}
      />
    </span>
  );
}
