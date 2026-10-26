"use client";

import { Scissors } from "@phosphor-icons/react";
import { ModelPreview } from "../model-preview";
import type { AvatarAppearance } from "@/lib/avatar-appearance";
import type { SalonLook } from "@/lib/salon";

export function SalonPanel({ onLeave, appearance }: {
  appearance: AvatarAppearance;
  balance: number;
  busy: boolean;
  initialStation: string | null;
  onBook: (look: SalonLook, price: number) => void;
  onLeave: () => void;
}) {
  return <div className="max-h-[56dvh] overflow-y-auto overscroll-contain pr-1">
    <p className="pr-10 text-xs font-semibold tracking-[.18em] text-[#d9b264]">SALON MARIÈME · CENTRE VILLE</p>
    <h2 className="mt-2 text-2xl font-bold tracking-tight">Coiffure 3D en préparation</h2>
    <div className="mt-4 h-56 overflow-hidden rounded-2xl border border-white/12"><ModelPreview compact skinTone={appearance.skinTone} hairStyle={appearance.hairStyle} accessory={appearance.accessory} outfit={appearance.outfit} facialFeatures={appearance.facialFeatures} /></div>
    <p className="mt-4 text-sm leading-relaxed text-white/70">Le personnage affiché est le modèle 3D du jeu. Ses cheveux et son visage font encore partie d’un seul modèle : les coiffures du salon ne peuvent pas être appliquées correctement. Les achats de coiffure sont suspendus jusqu’à ce que nous ajoutions des cheveux 3D interchangeables. Aucun VCFA ne sera débité ici.</p>
    <button className="mt-5 min-h-12 w-full rounded-xl bg-[#d9b264] px-4 py-3 font-bold text-[#292219]" onClick={onLeave}><Scissors className="mr-2 inline" size={18} />Retour dans le salon</button>
  </div>;
}
