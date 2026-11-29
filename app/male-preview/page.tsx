import Link from 'next/link';
import {MaleModelPreview} from '@/components/male-model-preview';

export default function MalePreviewPage(){
  return <main className="mx-auto min-h-dvh max-w-5xl px-4 py-6 text-white sm:px-8">
    <Link href="/world-3d" className="inline-block min-h-11 py-3 text-sm text-white/70">← Retour à Dakar</Link>
    <p className="mt-3 text-xs uppercase tracking-[.18em] text-[#dfb36e]">Import Meshy · base masculine</p>
    <h1 className="mt-2 text-3xl font-bold">Le nouveau personnage masculin</h1>
    <p className="mb-6 mt-3 max-w-3xl text-sm leading-relaxed text-white/70">Aperçu isolé du véritable GLB fourni : squelette de 23 articulations, marche et course natives. Aucun changement au personnage féminin, aux PNJ ou à ta sauvegarde.</p>
    <MaleModelPreview/>
    <aside className="my-6 rounded-xl border border-[#dfb36e]/30 bg-[#dfb36e]/5 p-4 text-sm leading-relaxed text-white/70">
      <h2 className="font-semibold text-[#dfb36e]">Référence originale Meshy</h2>
      <p className="mt-2">Cette page conserve l’import original pour comparaison. La version personnalisable se trouve dans la création de personnage : choisis « Homme » pour tester les cinq teints, les visages et la garde-robe.</p>
      <Link href="/character-preview" className="mt-3 inline-block min-h-11 rounded-lg bg-[#dfb36e] px-4 py-3 font-semibold text-black">Personnaliser le personnage</Link>
    </aside>
  </main>;
}
