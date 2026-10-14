"use client";
import { DECOR, type FurniturePlacement } from "@/lib/home-layout";
type Props = {
  inventory: string[];
  layout: FurniturePlacement[];
  candidate: FurniturePlacement | null;
  error: string | null;
  homeName: string;
  capacity: number;
  onSelect: (id: string) => void;
  onRotate: () => void;
  onNudge:(x:number,y:number)=>void;
  onPlace: () => void;
  onStore: () => void;
  onSave: () => void;
  onCancel: () => void;
};
export function HomeEditor(p: Props) {
  const owned = DECOR.filter((d) => p.inventory.includes(d.id));
  const btn =
    "rounded-xl border border-white/20 bg-white/10 px-3 py-2 text-xs font-semibold disabled:opacity-40";
  return (
    <section
      aria-label="Aménager ma maison"
      className="absolute inset-x-3 bottom-28 z-30 rounded-2xl border border-white/25 bg-[#303e33]/95 p-3 text-[#fff5df] shadow-xl backdrop-blur-xl sm:left-5 sm:right-auto sm:w-[380px]"
    >
      <div className="flex items-center justify-between">
        <div><h2 className="font-bold">Aménager chez moi</h2><p className="text-[10px] text-white/45">{p.homeName}</p></div>
        <span className="text-[10px] text-[#e2c983]">
          {p.layout.length} / {p.capacity} meubles
        </span>
      </div>
      <p className="my-2 text-xs text-white/65">
        Choisis un meuble, puis touche une case du sol.
      </p>
      <div className="flex gap-2 overflow-x-auto pb-2">
        {owned.map((d) => (
          <button
            key={d.id}
            aria-pressed={p.candidate?.id === d.id}
            onClick={() => p.onSelect(d.id)}
            className={
              btn +
              " shrink-0 " +
              (p.candidate?.id === d.id
                ? "!border-[#efd278] !bg-[#6f6b42]"
                : "")
            }
          >
            <span className="block text-lg">{d.icon}</span>
            {d.name}
            <small className="block text-white/60">
              {p.layout.some((l) => l.id === d.id)
                ? "Dans la pièce"
                : "En réserve"}
            </small>
          </button>
        ))}
      </div>
      {!owned.length && (
        <p className="my-3 text-sm">
          Moussa vend des meubles chez Maison & Teranga. Tes achats apparaîtront
          ici.
        </p>
      )}
      {p.candidate && (
        <>
          <p
            role="status"
            className={
              "my-2 text-xs " + (p.error ? "text-[#ffb29e]" : "text-[#a9d8ab]")
            }
          >
            {p.error ||
              `Emplacement libre · case ${p.candidate.x + 1}, ${p.candidate.y + 1}`}
          </p>
          <div className="flex flex-wrap gap-2">
            {[[0,-1,'↑'],[-1,0,'←'],[1,0,'→'],[0,1,'↓']].map(([x,y,icon])=><button key={String(icon)} aria-label={'Déplacer le meuble '+icon} className={btn} onClick={()=>p.onNudge(Number(x),Number(y))}>{icon}</button>)}
          </div>
          <div className="mt-2 flex flex-wrap gap-2">
            <button className={btn} onClick={p.onRotate}>
              ↻ Tourner
            </button>
            <button
              className={btn + " !bg-[#d3b567] !text-[#283429]"}
              disabled={!!p.error || (!p.layout.some((l) => l.id === p.candidate?.id) && p.layout.length >= p.capacity)}
              onClick={p.onPlace}
            >
              Placer ici
            </button>
            <button
              className={btn}
              onClick={p.onStore}
              disabled={!p.layout.some((l) => l.id === p.candidate?.id)}
            >
              Ranger
            </button>
          </div>
        </>
      )}
      <div className="mt-3 flex gap-2 border-t border-white/10 pt-3">
        <button className={btn + " flex-1 !bg-[#547c5a]"} onClick={p.onSave}>
          Enregistrer
        </button>
        <button className={btn} onClick={p.onCancel}>
          Annuler
        </button>
      </div>
      <p className="mt-2 text-[10px] text-white/45">
        {p.layout.length >= p.capacity ? "Capacité atteinte — améliore ton logement pour placer plus de meubles." : "Lit, douche et réfrigérateur restent fixes. Aucun coût pour déplacer."}
      </p>
    </section>
  );
}
