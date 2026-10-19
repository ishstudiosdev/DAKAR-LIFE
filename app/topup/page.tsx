"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { Shell } from "@/components/shell";
import { money, useGame } from "@/components/game-provider";
import { useProgression } from "@/components/progression-provider";
import { getSupabase } from "@/lib/supabase";
import { CREDIT_PACKS } from "@/lib/luxury";
import { isWorld3DReturn, worldReturnHref } from "@/lib/world-return";

export default function Topup() {
  const { notify, isDemo } = useGame();
  const progression = useProgression();
  const [loading, setLoading] = useState("");
  const [error, setError] = useState("");
  const [from3D, setFrom3D] = useState(false);
  useEffect(() => {
    setFrom3D(isWorld3DReturn(window.location.search));
    if (new URLSearchParams(window.location.search).get("status") !== "pending") return;
    notify("Paiement reçu par Wave : le crédit attend la confirmation du serveur.");
    void progression.refresh();
    let checks = 0;
    const timer = setInterval(() => { void progression.refresh(); if (++checks >= 10) clearInterval(timer); }, 3000);
    return () => clearInterval(timer);
    // Existing pending-payment polling runs once on arrival.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const pay = async (packId: string) => {
    setLoading(packId);
    setError("");
    try {
      const supabase = await getSupabase();
      const session = await supabase?.auth.getSession();
      if (!session?.data.session) throw Error("Les paiements réels demandent un compte en ligne. Les défis restent gratuits.");
      const response = await fetch("/api/wave/checkout", { method: "POST", headers: { "Content-Type": "application/json", Authorization: `Bearer ${session.data.session.access_token}` }, body: JSON.stringify({ packId }) });
      const data = await response.json();
      if (!response.ok) throw Error(data.error);
      window.location.assign(data.launchUrl);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : "Wave est indisponible.");
    } finally {
      setLoading("");
    }
  };

  return <Shell title="Accélère ta collection"><div className="mx-auto max-w-3xl">
    <p className="text-sm leading-relaxed text-[#d7c3a0]">Tous les objets de luxe se gagnent en jouant. Une recharge ajoute les mêmes éclats que les défis et de la monnaie pour la vie quotidienne. Aucun tirage aléatoire : tu choisis exactement ce que tu achètes.</p>
    <div className="mt-5 flex justify-between rounded-2xl border border-[#c9aa64]/30 bg-[#153b38] p-5"><span>Ton solde d’éclats</span><b className="text-[#efd184]">✦ {progression.account?.credits ?? 0}</b></div>
    {isDemo && <p className="mt-4 rounded-xl bg-white/5 p-4 text-sm text-[#e9d49f]">Serveur local : les paiements réels sont indisponibles. Joue les défis pour gagner des éclats.</p>}
    <div className="mt-5 grid gap-3">{CREDIT_PACKS.map((pack) => <article key={pack.id} className="panel flex flex-wrap items-center justify-between gap-4 p-5"><div><h2 className="text-2xl font-bold text-[#efd184]">✦ {pack.credits} éclats</h2><p className="mt-1 text-sm text-[#d7c3a0]">+{money(pack.vcfa)} pour tes besoins et tes projets</p></div><button disabled={!!loading || isDemo} onClick={() => pay(pack.id)} className="min-h-12 rounded-xl bg-[#efd184] px-5 font-bold text-[#173632] disabled:opacity-40">{loading === pack.id ? "Connexion à Wave…" : `${pack.fcfa.toLocaleString("fr-FR")} FCFA`}</button></article>)}</div>
    {error && <p role="status" className="mt-4 rounded-xl bg-red-900/20 p-4 text-sm text-[#f4c6aa]">{error}</p>}
    <p className="mt-5 text-xs leading-relaxed text-white/50">Le retour depuis Wave ne donne aucun crédit à lui seul. Une notification signée confirme le montant et crédite ton compte une seule fois. Éclats et VCFA ne sont pas convertibles en argent réel.</p>
    <Link href={worldReturnHref("/game", from3D)} className="mt-6 inline-flex min-h-11 items-center text-[#7ddac3] underline">Retourner jouer →</Link>
  </div></Shell>;
}
