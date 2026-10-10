"use client";
import { useEffect, useState } from "react";
import { Shell } from "@/components/shell";
import { useGame, money } from "@/components/game-provider";
import { ShieldCheck, Waveform } from "@/components/icons";

const packs: [number, number, string][] = [
  [1000, 100000, "Essentiel"],
  [2000, 250000, "Populaire"],
  [5000, 700000, "Meilleure valeur"],
];

export default function Topup() {
  const { earn, notify, supabaseId, isDemo } = useGame();
  const [loading, setLoading] = useState<number | null>(null);

  useEffect(() => {
    const status = new URLSearchParams(window.location.search).get("status");
    if (status === "success")
      notify("Paiement confirmé. Ton solde sera crédité dans quelques secondes.");
    if (status === "error") notify("Le paiement Wave a été annulé.");
  }, []);

  const pay = async (real: number, virtual: number) => {
    if (isDemo || !supabaseId) {
      earn(virtual);
      notify(`Paiement Wave simulé : +${money(virtual)}`);
      return;
    }
    setLoading(real);
    try {
      const res = await fetch("/api/wave/checkout", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ amountFcfa: real, playerId: supabaseId }),
      });
      const data = await res.json();
      if (data.demo) {
        earn(virtual);
        notify(`Paiement Wave simulé : +${money(virtual)}`);
        return;
      }
      if (!res.ok || !data.launchUrl) {
        notify(data.error || "Le paiement Wave a échoué.");
        return;
      }
      window.location.href = data.launchUrl;
    } catch {
      notify("Impossible de joindre Wave.");
    } finally {
      setLoading(null);
    }
  };

  return (
    <Shell title="Recharge ton solde">
      <div className="mx-auto max-w-2xl">
        <div className="panel mb-5 p-5">
          <div className="flex items-start gap-3">
            <ShieldCheck size={24} className="text-[#52b788]" />
            <div>
              <h2 className="font-black">Paiement sécurisé par Wave</h2>
              <p className="mt-1 text-sm leading-relaxed text-[#c9a882]">
                {isDemo
                  ? "Le mode démo crédite directement ton compte. En production, un webhook Wave vérifié par signature valide la transaction avant le crédit."
                  : "Tu seras redirigé vers Wave pour confirmer le paiement. Ton solde est crédité automatiquement dès que le webhook Wave confirme la transaction."}
              </p>
            </div>
          </div>
        </div>
        <div className="grid gap-3">
          {packs.map(([real, virtual, label], i) => (
            <article
              key={real}
              className={`panel flex items-center gap-4 p-5 ${i === 2 ? "border-[#e8a045]" : ""}`}
            >
              <div className="rounded-xl bg-[#1db6e8] p-3 text-white">
                <Waveform size={28} weight="bold" />
              </div>
              <div>
                <p className="text-xs text-[#c9a882]">{label}</p>
                <h2 className="text-xl font-black">{money(virtual)}</h2>
                {i > 0 && <p className="text-xs text-[#52b788]">Bonus inclus</p>}
              </div>
              <button
                onClick={() => pay(real, virtual)}
                disabled={loading !== null}
                className="focus-ring ml-auto rounded-xl bg-white px-4 py-3 text-sm font-black text-black disabled:opacity-50"
              >
                {loading === real ? "Connexion..." : `${real.toLocaleString("fr-FR")} FCFA`}
              </button>
            </article>
          ))}
        </div>
        <p className="mt-5 text-center text-xs leading-relaxed text-[#a8835f]">
          Les VCFA sont une monnaie virtuelle utilisable uniquement dans DakarLife.
          Aucun remboursement ni conversion en argent réel.
        </p>
      </div>
    </Shell>
  );
}
