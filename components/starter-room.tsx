"use client";
import { useEffect, useState } from "react";
import dynamic from "next/dynamic";
import { motion } from "motion/react";
import { money, useGame } from "./game-provider";
import { ArrowRight, Bed, Lightning } from "./icons";
const Character3D = dynamic(
  () => import("./character-3d").then((m) => m.Character3D),
  { ssr: false, loading: () => null },
);

export function StarterRoom({ onLeave }: { onLeave: () => void }) {
  const { player, update } = useGame();
  const [resting, setResting] = useState(false);

  useEffect(() => {
    if (!resting) return;
    if (player.energy >= 100) {
      setResting(false);
      return;
    }
    const t = setTimeout(
      () => update({ energy: Math.min(100, player.energy + 2) }),
      800,
    );
    return () => clearTimeout(t);
  }, [resting, player.energy]);

  return (
    <motion.main
      initial={{ opacity: 0 }}
      animate={{ opacity: 1 }}
      className="relative min-h-[100dvh] overflow-hidden bg-[#1a0f0a] text-white"
    >
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_80%_10%,#4a2f12_0%,transparent_35%),linear-gradient(180deg,#241509,#150c07)]" />
      <div className="relative mx-auto flex min-h-[100dvh] max-w-3xl flex-col px-5 py-8">
        <header className="text-center">
          <p className="text-xs font-bold uppercase tracking-[.2em] text-[#e8a045]">
            Ta chambre de bonne
          </p>
        </header>

        <div className="relative mt-6 flex-1 overflow-hidden rounded-[2.5rem] border border-white/10 shadow-2xl">
          <div className="absolute inset-0 bg-[linear-gradient(170deg,#3a2514_0%,#241509_55%,#1a0f0a_100%)]" />
          <svg
            viewBox="0 0 400 280"
            className="absolute inset-0 h-full w-full"
            preserveAspectRatio="xMidYMax slice"
          >
            <rect width="400" height="280" fill="#2e1c0f" />
            <rect y="220" width="400" height="60" fill="#1d1208" />
            <g>
              <rect x="40" y="40" width="110" height="90" rx="6" fill="#1a3c3a" opacity=".85" />
              <rect x="48" y="48" width="94" height="74" rx="3" fill="#e8a045" opacity=".35" />
              <path d="M48 48 L142 122 M142 48 L48 122" stroke="#1a0f0a" strokeWidth="2" opacity=".4" />
              <rect x="36" y="36" width="118" height="98" rx="8" fill="none" stroke="#5c3a20" strokeWidth="6" />
            </g>
            <g>
              <rect x="300" y="30" width="70" height="190" rx="4" fill="#3a2414" />
              <rect x="308" y="38" width="54" height="174" rx="3" fill="#2d6a4f" opacity=".3" />
              <circle cx="358" cy="128" r="3" fill="#e8a045" />
            </g>
            <g>
              <rect x="150" y="165" width="130" height="55" rx="10" fill="#8a5a33" />
              <rect x="150" y="150" width="130" height="24" rx="10" fill="#e8a045" opacity=".9" />
              <rect x="158" y="140" width="38" height="20" rx="8" fill="#f5e6d3" />
              <rect x="150" y="165" width="130" height="55" rx="10" fill="none" stroke="#5c3a20" strokeWidth="4" />
            </g>
            <rect x="0" y="216" width="400" height="4" fill="#5c3a20" opacity=".6" />
          </svg>
          <div className="absolute inset-x-0 bottom-[22%] mx-auto h-[150px] w-[120px] sm:h-[190px] sm:w-[150px]">
            <Character3D
              appearance={{
                skinTone: player.skinTone,
                hairStyle: player.hairStyle,
                hairColor: player.hairColor,
                eyeShape: player.eyeShape,
                faceShape: player.faceShape,
                bodyBuild: player.bodyBuild,
                accessory: player.accessory,
                height: player.height,
                outfit: player.outfit,
                outfitColor: player.outfitColor,
              }}
              className="h-full w-full"
            />
          </div>
        </div>

        <section className="panel mt-5 p-5 text-center">
          <h1 className="text-2xl font-black md:text-3xl">
            Bienvenue à Dakar, {player.username}.
          </h1>
          <p className="mt-2 text-[#c9a882]">
            C'est ta chambre. Tu commences avec{" "}
            <b className="text-[#e8a045]">{money(player.balance)}</b>.
          </p>

          {resting && (
            <div className="mx-auto mt-4 max-w-xs">
              <div className="flex items-center justify-between text-xs text-[#c9a882]">
                <span className="flex items-center gap-1.5">
                  <Lightning size={14} className="text-[#52b788]" />
                  Tu te reposes…
                </span>
                <b className="num">{player.energy}%</b>
              </div>
              <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-white/10">
                <motion.div
                  animate={{ width: `${player.energy}%` }}
                  className="h-full rounded-full bg-[#52b788]"
                  style={{ boxShadow: "0 0 10px #52b78888" }}
                />
              </div>
            </div>
          )}

          <div className="mt-6 flex flex-col gap-3 sm:flex-row">
            <button
              onClick={() => setResting((r) => !r)}
              className={`focus-ring flex flex-1 items-center justify-center gap-2 rounded-2xl px-5 py-4 font-bold transition ${resting ? "bg-[#52b788] text-[#0f2419]" : "bg-white/8 hover:bg-white/14"}`}
            >
              <Bed size={19} weight="fill" />
              {resting ? "Arrêter de te reposer" : "Rester ici"}
            </button>
            <motion.button
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.97 }}
              onClick={onLeave}
              className="focus-ring flex flex-1 items-center justify-center gap-2 rounded-2xl bg-[#e8a045] px-5 py-4 font-black text-black"
            >
              Explorer la ville <ArrowRight weight="bold" />
            </motion.button>
          </div>
        </section>
      </div>
    </motion.main>
  );
}
