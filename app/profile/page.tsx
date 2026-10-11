"use client";
import { Shell } from "@/components/shell";
import { useGame, money, levelFor } from "@/components/game-provider";
import { Avatar, type AvatarAppearance } from "@/components/avatar/avatar";
import { getJobSalary } from "@/lib/job-salary";
import { neighborhood, resolveNeighborhood } from "@/lib/isometric-world";
import {
  Briefcase,
  Crown,
  House,
  MapPin,
  Star,
  Trophy,
  ShoppingBagOpen,
} from "@/components/icons";

const XP_PER_LEVEL = 150;

export default function Profile() {
  const { player } = useGame();
  const level = levelFor(player.xp);
  const xpIntoLevel = player.xp % XP_PER_LEVEL;
  const homeHood = neighborhood(
    resolveNeighborhood(player.neighborhood, player.location),
  ).name;
  const appearance = {
    skinTone: player.skinTone,
    outfitColor: player.outfitColor,
    outfit: player.outfit,
    hairStyle: player.hairStyle,
    hairColor: player.hairColor,
    eyeShape: player.eyeShape,
    accessory: player.accessory,
  } as AvatarAppearance;
  const facts = [
    [MapPin, player.location, "Quartier actuel"],
    [Briefcase, player.job, `Métier · ${money(getJobSalary(player.job))} / shift`],
    [House, `${player.home} · ${homeHood}`, "Chez toi"],
    [ShoppingBagOpen, `${player.inventory.length} objets`, "Inventaire"],
  ] as const;
  return (
    <Shell title="Ton profil">
      <section className="panel overflow-hidden">
        <div className="h-28 bg-[linear-gradient(100deg,#124e30,#d2a829,#77251f)]" />
        <div className="px-5 pb-6">
          <div className="-mt-10 flex items-end gap-4">
            <div className="relative grid h-20 w-20 place-items-center rounded-2xl border-4 border-[#2a1810] bg-[#3f4538]">
              <Avatar appearance={appearance} size={56} />
              {player.isPresident && (
                <span className="absolute -right-2 -top-2 grid h-8 w-8 place-items-center rounded-full border-2 border-[#2a1810] bg-[#e8a045] text-black shadow-lg">
                  <Crown size={16} weight="fill" />
                </span>
              )}
            </div>
            <div className="pb-1">
              <h2 className="flex items-center gap-2 text-2xl font-black">
                {player.username || "Sans nom"}
                {player.isPresident && (
                  <span className="rounded-full bg-[#e8a045] px-2.5 py-1 text-[10px] font-black uppercase tracking-wide text-black">
                    Président
                  </span>
                )}
              </h2>
              <p className="text-sm text-[#c9a882]">
                {player.gender === "Femme" ? "Dakaroise" : "Dakarois"} ·{" "}
                {player.background}
              </p>
            </div>
          </div>
          <div className="mt-7 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
            {facts.map(([Icon, value, label]) => (
              <div key={label} className="rounded-xl bg-white/5 p-4">
                <Icon size={20} className="text-[#52b788]" />
                <p className="mt-4 text-xs text-[#c9a882]">{label}</p>
                <p className="mt-1 font-bold">{value}</p>
              </div>
            ))}
          </div>
        </div>
      </section>
      <div className="mt-4 grid gap-4 md:grid-cols-2">
        <section className="panel p-5">
          <div className="flex items-center gap-2">
            <Trophy className="text-[#e8a045]" />
            <h2 className="font-black">Progression</h2>
          </div>
          <div className="mt-5 grid grid-cols-3 gap-3 text-center">
            <div>
              <b className="text-2xl">{level}</b>
              <p className="text-xs text-[#c9a882]">Niveau</p>
            </div>
            <div>
              <b className="text-2xl">{player.xp}</b>
              <p className="text-xs text-[#c9a882]">XP</p>
            </div>
            <div>
              <b className="text-2xl">{player.loginStreak}</b>
              <p className="text-xs text-[#c9a882]">Jours de suite</p>
            </div>
          </div>
          <div className="mt-5 h-2 overflow-hidden rounded-full bg-white/5">
            <div
              className="h-full rounded-full bg-[#e8a045]"
              style={{ width: `${(xpIntoLevel / XP_PER_LEVEL) * 100}%` }}
            />
          </div>
          <p className="mt-2 text-xs text-[#c9a882]">
            {XP_PER_LEVEL - xpIntoLevel} XP avant le niveau {level + 1}
          </p>
        </section>
        <section className="panel p-5">
          <div className="flex items-center gap-2">
            <Star className="text-[#e8a045]" />
            <h2 className="font-black">Patrimoine</h2>
          </div>
          <p className="mt-5 text-3xl font-black">{money(player.balance)}</p>
          <p className="mt-1 text-xs text-[#c9a882]">Solde VCFA</p>
          <p className="mt-4 text-sm text-[#c9a882]">
            {player.achievements.length} succès débloqué
            {player.achievements.length > 1 ? "s" : ""}
          </p>
        </section>
      </div>
    </Shell>
  );
}
