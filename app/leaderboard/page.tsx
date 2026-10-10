"use client";
import Link from "next/link";
import { Shell } from "@/components/shell";
import { money, useGame } from "@/components/game-provider";
import { Trophy, Vote } from "@/components/icons";

const mockPeople = [
  { name: "Moussa_Keur", balance: 12840000, hood: "Plateau" },
  { name: "FatouBiz", balance: 9245500, hood: "Almadies" },
  { name: "NdarBoy", balance: 7890200, hood: "Yoff" },
  { name: "Aminata221", balance: 5420100, hood: "VDN" },
  { name: "Cheikh_DKR", balance: 4805000, hood: "Médina" },
];

export default function Board() {
  const { player, onlinePlayers, isDemo, supabaseId } = useGame();

  const rows =
    !isDemo && onlinePlayers.length > 0
      ? onlinePlayers
          .map((p) => ({
            id: p.id,
            name: p.username,
            balance: p.cfa_balance,
            hood: p.location_name,
            job: p.job_name,
            mine: p.id === supabaseId,
          }))
          .sort((a, b) => b.balance - a.balance)
      : [
          ...mockPeople.map((p) => ({ ...p, job: null, mine: false, id: p.name })),
          {
            id: "me",
            name: player.username || "Toi",
            balance: player.balance,
            hood: player.location,
            job: player.job,
            mine: true,
          },
        ].sort((a, b) => b.balance - a.balance);

  const myRank = rows.findIndex((r) => r.mine) + 1;

  return (
    <Shell
      title="Les grands de Dakar"
      action={
        <Link
          href="/election"
          className="focus-ring flex items-center gap-2 rounded-xl bg-[#e8a045] px-3 py-2 text-xs font-black text-black"
        >
          <Vote size={17} /> Élection
        </Link>
      }
    >
      <div className="grid gap-4 lg:grid-cols-[1fr_.42fr]">
        <section className="panel overflow-hidden">
          <div className="flex items-center gap-3 border-b border-[#4a3020] p-5">
            <Trophy size={24} className="text-[#e8a045]" weight="fill" />
            <div>
              <h2 className="font-black">Plus grandes fortunes</h2>
              <p className="text-xs text-[#c9a882]">
                {isDemo
                  ? "Classement de démo — connecte-toi avec les autres joueurs via Supabase pour voir le vrai classement"
                  : "Mis à jour en direct"}
              </p>
            </div>
          </div>
          {rows.map((r, i) => (
            <div
              key={r.id}
              className={`grid grid-cols-[36px_1fr_auto] items-center gap-3 px-5 py-4 ${r.mine ? "bg-[#e8a045]/10" : "hover:bg-white/3"}`}
            >
              <b className={i < 3 ? "text-[#e8a045]" : "text-[#a8835f]"}>{i + 1}</b>
              <div>
                <p className="flex items-center gap-2 font-bold">
                  {r.name}
                  {r.mine && (
                    <span className="rounded-full bg-[#e8a045] px-2 py-0.5 text-[9px] font-black uppercase text-black">
                      Toi
                    </span>
                  )}
                </p>
                <p className="text-xs text-[#c9a882]">
                  {r.hood}
                  {r.job ? ` · ${r.job}` : ""}
                </p>
              </div>
              <span className="num text-sm font-black">{money(r.balance)}</span>
            </div>
          ))}
        </section>
        <aside className="space-y-4">
          <div className="panel p-5">
            <p className="text-xs text-[#c9a882]">Ta position</p>
            <p className="mt-2 text-4xl font-black">#{myRank}</p>
            <p className="mt-2 text-sm text-[#52b788]">{money(player.balance)}</p>
          </div>
          <div className="panel p-5">
            <p className="text-xs text-[#c9a882]">Ton quartier</p>
            <p className="mt-2 text-2xl font-black">{player.location}</p>
            <p className="mt-2 text-sm text-[#c9a882]">{player.job}</p>
          </div>
        </aside>
      </div>
    </Shell>
  );
}
