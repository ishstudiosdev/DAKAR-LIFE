import Link from 'next/link';
import { ModelPreview } from '@/components/model-preview';
import { NPC_CAST, NPC_HOSTS, NPC_RESIDENTS, GRAN_BADU, npcById } from '@/lib/npc-catalog';

export default async function NpcPreviewPage({searchParams}:{searchParams:Promise<{character?:string;group?:string}>}) {
  const query=await searchParams;
  const selected=npcById(query.character??'marieme')??npcById('marieme')!;
  const residents=query.group==='residents'||selected.kind==='resident';
  const list=residents?NPC_RESIDENTS:[...NPC_HOSTS,GRAN_BADU];
  const pending=selected.assetStatus==='male-integration-pending';
  const missing=NPC_CAST.filter(p=>p.assetStatus==='male-integration-pending').length;
  return <main className="mx-auto min-h-screen max-w-6xl px-4 py-6 text-white sm:px-8">
    <Link href="/world-3d" className="inline-block py-3 text-sm text-white/70">← Retour à Dakar</Link>
    <h1 className="mt-4 text-3xl font-bold">Les personnages de Dakar</h1>
    <p className="mt-2 text-sm leading-relaxed text-white/65">40 hôtes · 40 identités d’habitants · Gran Badu prévu. Pas de foule supplémentaire. La base masculine a été reçue ; {missing} personnages attendent encore leur adaptation. Les autres apparences restent des propositions à vérifier, sauf Marième approuvée.</p>
    <div className="mt-6 grid items-start gap-6 lg:grid-cols-[250px_minmax(0,1fr)]">
      <aside aria-label="Distribution des personnages">
        <nav className="mb-3 flex gap-2" aria-label="Type de personnage">
          <Link href="/npc-preview?character=marieme" aria-current={!residents?'page':undefined} className="rounded-lg bg-white/10 px-3 py-3 text-sm">Hôtes</Link>
          <Link href="/npc-preview?group=residents&character=resident-0" aria-current={residents?'page':undefined} className="rounded-lg bg-white/10 px-3 py-3 text-sm">Habitants</Link>
        </nav>
        <nav aria-label="Choisir un personnage" className="flex max-h-52 flex-col overflow-y-auto rounded-xl border border-white/10 lg:max-h-[700px]">
          {list.map(person=><Link key={person.id} href={`/npc-preview?character=${encodeURIComponent(person.id)}${residents?'&group=residents':''}`} prefetch={false} aria-current={selected.id===person.id?'page':undefined} className={`border-b border-white/10 px-4 py-3 text-sm ${selected.id===person.id?'bg-[#dfb36e] text-black':'bg-black/15 hover:bg-white/10'}`}>
            <span className="block font-semibold">{person.name}</span>
            <span className="block text-xs opacity-65">{person.place} · {person.assetStatus==='male-integration-pending'?'Intégration à préparer':person.assetStatus==='approved'?'Approuvée':'Prototype 3D'}</span>
          </Link>)}
        </nav>
      </aside>
      <section aria-labelledby="npc-name">
        <p className="text-xs uppercase tracking-[.18em] text-[#dfb36e]">{selected.assetStatus==='approved'?'Apparence approuvée':pending?'Dépendance de production':'Proposition visuelle · non approuvée'}</p>
        <h2 id="npc-name" className="mt-2 text-4xl font-bold">{selected.name}</h2>
        <p className="mb-5 mt-2 text-white/70">{selected.place} · {selected.role}</p>
        {pending?<div className="flex min-h-96 flex-col justify-center rounded-2xl border border-white/10 bg-[#32291f] p-8">
          <h3 className="text-xl font-semibold">Base masculine reçue · adaptation à préparer</h3>
          <p className="mt-3 max-w-lg leading-relaxed text-white/70">Le nouveau GLB masculin est disponible en test isolé. Les tenues, le visage et les animations de ce PNJ ne sont pas encore adaptés. La base féminine n’est pas utilisée pour le simuler.</p>
          <Link href="/male-preview" className="mt-5 inline-block self-start rounded-xl bg-[#dfb36e] px-4 py-3 font-semibold text-black">Voir le modèle masculin reçu</Link>
        </div>:<ModelPreview key={selected.id} character={selected.id} reviewAnimations/>}
        <p className="mt-5 leading-relaxed text-white/75">{selected.design}</p>
        <p className="mt-3 text-sm text-white/50">{selected.kind==='planned-guide'?'Entrée de conception uniquement : le guide et son parcours d’accueil ne sont pas encore placés en jeu.':'Glisse pour tourner, défile pour zoomer. Cet aperçu ne modifie pas le joueur. Les variantes partagent le rig, pas les matériaux ni les géométries modifiables.'}</p>
      </section>
    </div>
  </main>;
}
