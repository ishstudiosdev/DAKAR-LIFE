"use client";
import { useRef,useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { useGame } from "./game-provider";
import {
  ArrowRight,
  Briefcase,
  MapPin,
  Sparkle,
} from "./icons";
import { DEFAULT_NEIGHBORHOOD, NEIGHBORHOODS } from "@/lib/isometric-world";
import { newFirstDay } from "@/lib/first-day";
import { ModelPreview } from "./model-preview";
import { SKIN_TONES, closestSkinTone } from "@/lib/skin-tones";
import { outfitTop, outfitPants, outfitShoes, combineOutfit, SHOE_STYLES } from "@/lib/modular-top";
import {DEFAULT_FACE,FACIAL_OPTIONS,normalizeFace,faceKey,type FacialFeatures} from '@/lib/facial-features';
import {MaleWardrobeControls} from './male-wardrobe-controls';
import {isMalePlayer} from '@/lib/male-customization';

const hairColors = ["#120b08", "#3d2414", "#7a2a1d", "#c99a3e", "#9a9a9a"];
const outfitColors = ["#2d6a4f", "#e8a045", "#d9724a", "#2a4a6a", "#f5e6d3", "#1a140d"];
const jobs = [
  { name: "Vendeur ambulant", salary: "4 500 VCFA", desc: "Vends dans les rues. Aucun diplôme demandé." },
  { name: "Pêcheur", salary: "7 200 VCFA", desc: "Pars tôt de Yoff et ramène la prise du jour." },
  { name: "Chauffeur", salary: "8 500 VCFA", desc: "Connais les raccourcis et transporte les Dakarois." },
];
const backgrounds = [
  { name: "Fils de riche", balance: 500000, icon: "👑", desc: "Un réseau solide et un compte bien garni." },
  { name: "Classe moyenne", balance: 100000, icon: "🏠", desc: "Un départ stable, mais chaque franc compte." },
  { name: "Talibé", balance: 10000, icon: "🤲", desc: "Tu pars de rien. Les joueurs t'offrent un bonus de teranga." },
];
// Each choice is a separate outdoor map; the home building lives in the chosen one.
const neighborhoods = NEIGHBORHOODS.map((n) => ({ id: n.id, name: n.name, vibe: n.tagline, color: n.color }));

const STEP_LABELS = ["Ton nom", "Ton personnage 3D", "Ton métier", "Ton histoire", "Ton quartier"];
const LAST_STEP = STEP_LABELS.length - 1;

export function CharacterCreationV2({ previewOnly = false }: { previewOnly?: boolean }) {
  const { update, player } = useGame();
  const [step, setStep] = useState(0);
  const [name, setName] = useState(previewOnly ? player.username : "");
  const [gender,setGender]=useState<'Femme'|'Homme'>(()=>isMalePlayer(player.gender)?'Homme':'Femme');
  const [skinTone, setSkinTone] = useState(() => closestSkinTone(player.skinTone));
  const [hairStyle, setHairStyle] = useState<"braids" | "short" | "bald">(()=>player.hairStyle==='bald' ? 'bald' : player.hairStyle==='braids' ? 'braids' : 'short');
  const [accessory, setAccessory] = useState<"none" | "glasses">(()=>player.accessory==='glasses' ? 'glasses' : 'none');
  const [outfit, setOutfit] = useState(player.outfit || "streetwear");
  const [facialFeatures,setFacialFeatures]=useState<FacialFeatures>(()=>normalizeFace(player.facialFeatures));
  const drafts=useRef<Record<string,{skinTone:string;hairStyle:'braids'|'short'|'bald';accessory:'none'|'glasses';outfit:string;facialFeatures:FacialFeatures}>>({});
  const chooseGender=(next:'Femme'|'Homme')=>{
    if(next===gender)return;
    drafts.current[gender]={skinTone,hairStyle,accessory,outfit,facialFeatures};
    const draft=drafts.current[next]??{skinTone,hairStyle:'braids' as const,accessory:'none' as const,outfit:next==='Homme'?'male-original|original|original':'streetwear',facialFeatures:{...DEFAULT_FACE}};
    setGender(next);setSkinTone(draft.skinTone);setHairStyle(draft.hairStyle);setAccessory(draft.accessory);setOutfit(draft.outfit);setFacialFeatures(draft.facialFeatures);
  };
  const [savedAppearance, setSavedAppearance] = useState<string | null>(null);
  const appearanceKey=[gender,outfit,skinTone,hairStyle,accessory,faceKey(facialFeatures)].join('|');
  const [job, setJob] = useState("Vendeur ambulant");
  const [background, setBackground] = useState("Classe moyenne");
  const [hood, setHood] = useState("Centre Ville Park");

  const next = () => setStep((x) => Math.min(LAST_STEP, x + 1));
  const start = () => {
    if (previewOnly) { window.location.assign("/world-3d"); return; }
    update({
      username: name.trim(),
      gender,
      skinTone,
      hairStyle,
      hairColor: player.hairColor || hairColors[0],
      eyeShape: player.eyeShape || "round",
      accessory,
      outfit,
      facialFeatures,
      outfitColor: player.outfitColor || outfitColors[0],
      location: hood,
      neighborhood: neighborhoods.find((x) => x.name === hood)?.id ?? DEFAULT_NEIGHBORHOOD,
      job,
      background,
      balance: backgrounds.find((x) => x.name === background)?.balance ?? 100000,
      sympathyBonus: background === "Talibé",
      joined: true,
      // New characters start the guided first day.
      firstDay: newFirstDay(0),
      introSeen: false,
      homeVisited: false,
    });
  };

  return (
    <main className="relative min-h-[100dvh] overflow-clip bg-[#1a0f0a] text-white">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_88%_8%,#b84e29_0%,transparent_30%),radial-gradient(circle_at_0%_92%,#196044_0%,transparent_38%)]" />
      <div className="absolute inset-0 opacity-20 [background-image:radial-gradient(#f7d77b_1px,transparent_1px)] [background-size:22px_22px]" />
      <div className="relative mx-auto flex min-h-[100dvh] max-w-5xl flex-col px-4 py-5 md:px-8 md:py-8">
        <header className="flex items-center justify-between">
          <b className="text-xl font-black tracking-[-.06em] md:text-2xl">
            DAKAR<span className="text-[#e8a045]">LIFE</span>
          </b>
          <span className="text-xs font-bold text-white/55">CRÉE TON PERSONNAGE</span>
        </header>
        {previewOnly && <div className="mt-4 flex items-center justify-between gap-3 rounded-xl border border-[#e8a045]/35 bg-[#e8a045]/10 px-4 py-3 text-xs text-[#f3d49e]"><span>Mode essai : clique sur « Enregistrer le personnage » pour appliquer tes choix au jeu.</span><a href="/world-3d" className="shrink-0 font-bold underline">Retour au jeu</a></div>}
        <nav className="mt-5 grid grid-cols-5 gap-1">
          {STEP_LABELS.map((_, i) => (
            <div key={i} className={`h-1 rounded-full transition-colors ${i <= step ? "bg-[#e8a045]" : "bg-white/10"}`} />
          ))}
        </nav>
        <section className="my-auto py-7">
          <AnimatePresence mode="wait">
            {step === 0 && (
              <Step key="name" eyebrow="Naka nga def ?" title="Comment tu t'appelles?">
                <p className="mt-3 max-w-md text-white/55">Choisis le nom que Dakar retiendra.</p>
                <input
                  autoFocus
                  value={name}
                  maxLength={18}
                  onChange={(e) => setName(e.target.value)}
                  onKeyDown={(e) => e.key === "Enter" && name.trim() && next()}
                  placeholder="Awa, Pape, Ndeye..."
                  className="focus-ring mt-8 w-full rounded-2xl border-2 border-white/15 bg-white/8 px-5 py-5 text-xl font-black placeholder:text-white/25 md:text-2xl"
                />
              </Step>
            )}
            {step === 1 && (
              <Step key="gender" eyebrow="À ton image" title="Ton personnage 3D" wide>
                <fieldset className="mt-5"><legend className="mb-2 text-sm font-bold">Personnage</legend><div className="flex gap-2">{(['Femme','Homme'] as const).map(value=><button type="button" key={value} aria-pressed={gender===value} onClick={()=>chooseGender(value)} className={`min-h-11 rounded-xl px-5 py-3 ${gender===value?'bg-[#e8a045] text-black':'bg-white/10'}`}>{value}</button>)}</div></fieldset>
                <div className="mt-6 grid gap-6 md:grid-cols-[minmax(0,1.7fr)_minmax(220px,1fr)] md:items-start">
                  <div className="md:sticky md:top-6"><a href="/vertex-preview" className="mb-3 block rounded-xl bg-[#e8a045] px-4 py-3 text-center font-bold text-black">Personnaliser le nouveau personnage féminin</a>{player.vertexAppearance && gender === "Femme" ? <div className="rounded-xl bg-white/10 p-6 text-sm">Nouveau personnage féminin sélectionné. Ouvre le studio pour modifier son apparence et la voir en 3D.</div> : <ModelPreview skinTone={skinTone} hairStyle={hairStyle} accessory={accessory} gender={gender} outfit={outfit} facialFeatures={facialFeatures} />}</div>
                  <div className="space-y-5 text-sm">
                    <p className="leading-relaxed text-white/65">Choisis ton teint, ta coiffure et tes accessoires. Fais glisser le personnage pour le regarder sous tous les angles.</p>
                    <fieldset><legend className="mb-2 font-bold">Teint</legend><div className="flex flex-wrap gap-2">{SKIN_TONES.map(tone=><button type="button" key={tone.color} aria-pressed={skinTone===tone.color} onClick={()=>setSkinTone(tone.color)} className={`flex min-h-11 items-center gap-2 rounded-xl border-2 px-3 py-2 ${skinTone===tone.color ? "border-[#e8a045] bg-[#e8a045]/15" : "border-transparent bg-white/10"}`}><span aria-hidden="true" className="h-6 w-6 rounded-full border border-white/30" style={{backgroundColor:tone.color}} />{tone.label}</button>)}</div></fieldset>
                    <div className="space-y-4 border-y border-white/15 py-4">
                      <p className="text-xs leading-relaxed text-white/65">Utilise le cadrage « Visage » pour comparer. Chaque choix modifie le véritable modèle 3D.</p>
                      {(['face','eyes','nose','mouth'] as const).map(group=><fieldset key={group}><legend className="mb-2 font-bold">{{face:'Forme du visage',eyes:'Yeux',nose:'Nez',mouth:'Bouche'}[group]}</legend><div className="flex flex-wrap gap-2">{Object.entries(FACIAL_OPTIONS[group]).map(([id,option])=><button type="button" key={id} aria-pressed={facialFeatures[group]===id} onClick={()=>setFacialFeatures(current=>normalizeFace({...current,[group]:id}))} className={`min-h-11 rounded-xl px-3 py-3 ${facialFeatures[group]===id ? 'bg-[#e8a045] text-black' : 'bg-white/10'}`}>{option.label}</button>)}</div></fieldset>)}
                      <button type="button" onClick={()=>setFacialFeatures({...DEFAULT_FACE})} className="min-h-11 rounded-xl border border-white/25 px-3 text-xs">Rétablir le visage original</button>
                    </div>
                    {gender==='Homme'?<MaleWardrobeControls outfit={outfit} onChange={setOutfit}/>:<><fieldset><legend className="mb-2 font-bold">Haut</legend><div className="flex flex-wrap gap-2">{[["streetwear","Haut original"],["indigo-tank","Débardeur indigo"]].map(([id,label])=>{
                      const active=id==='indigo-tank' ? outfitTop(outfit)===id : outfitTop(outfit)!=='indigo-tank';
                      return <button type="button" key={id} aria-pressed={active} onClick={()=>setOutfit(current=>combineOutfit(id,outfitPants(current),outfitShoes(current)))} className={`min-h-11 rounded-xl px-3 py-3 ${active ? "bg-[#e8a045] text-black" : "bg-white/10"}`}>{label}</button>;
                    })}</div></fieldset>
                    <fieldset><legend className="mb-2 font-bold">Pantalon</legend><div className="flex flex-wrap gap-2">{[['original','Pantalon jaune'],['dakar-print','Imprimé Dakar']].map(([id,label])=><button type="button" key={id} aria-pressed={outfitPants(outfit)===id} onClick={()=>setOutfit(current=>combineOutfit(outfitTop(current),id,outfitShoes(current)))} className={`min-h-11 rounded-xl px-3 py-3 ${outfitPants(outfit)===id ? 'bg-[#e8a045] text-black' : 'bg-white/10'}`}>{label}</button>)}</div><p className="mt-2 text-xs leading-relaxed text-white/55">Motif géométrique original, inspiré des imprimés contemporains de Dakar. Indigo, ocre et crème. Essai gratuit.</p></fieldset>
                    <fieldset><legend className="mb-2 font-bold">Chaussures</legend><div className="flex flex-wrap gap-2">{SHOE_STYLES.map(id=><button type="button" key={id} aria-pressed={outfitShoes(outfit)===id} onClick={()=>setOutfit(current=>combineOutfit(outfitTop(current),outfitPants(current),id))} className={`min-h-11 rounded-xl px-3 py-3 ${outfitShoes(outfit)===id ? 'bg-[#e8a045] text-black' : 'bg-white/10'}`}>{{original:'Baskets originales','everyday-sneakers':'Baskets crème','leather-sandals':'Sandales en cuir'}[id]}</button>)}</div><p className="mt-2 text-xs leading-relaxed text-white/55">Change de chaussures sans changer le haut ni le pantalon. Essai gratuit.</p></fieldset>
                    </>}
                    {previewOnly && <div><button type="button" onClick={()=>{update({gender,outfit,facialFeatures,skinTone,hairStyle,accessory});setSavedAppearance(appearanceKey);}} className="min-h-11 rounded-xl border border-[#e8a045]/60 px-4 py-2 font-semibold text-[#f3d49e]">Enregistrer le personnage</button><p role="status" className="mt-2 text-xs text-[#9ad3b0]">{savedAppearance===appearanceKey ? 'Personnage enregistré. Tu peux retourner au jeu.' : ''}</p></div>}
                    <div><p className="mb-2 font-bold">Coiffure</p><div className="flex flex-wrap gap-2">{([["braids", "Nattes collées"], ["short", gender==='Homme'?'Coupe courte':'Coiffure originale'], ["bald", "Sans cheveux"]] as const).map(([id,label]) => <button type="button" key={id} aria-pressed={hairStyle===id} onClick={() => setHairStyle(id)} className={`min-h-11 rounded-xl px-3 py-3 ${hairStyle === id ? "bg-[#e8a045] text-black" : "bg-white/10"}`}>{label}</button>)}</div></div>
                    {gender==='Femme'&&<div><p className="mb-2 font-bold">Lunettes</p><div className="flex gap-2">{([["none", "Sans"], ["glasses", "Avec lunettes"]] as const).map(([id,label]) => <button key={id} onClick={() => setAccessory(id)} className={`rounded-xl px-3 py-3 ${accessory === id ? "bg-[#e8a045] text-black" : "bg-white/10"}`}>{label}</button>)}</div></div>}
                  </div>
                </div>
              </Step>
            )}
            {step === 2 && (
              <Step key="job" eyebrow="Liggéey moy teranga" title="Ton premier métier">
                <div className="mt-7 grid gap-3">
                  {jobs.map((x) => (
                    <button key={x.name} onClick={() => setJob(x.name)} className={`focus-ring grid grid-cols-[auto_1fr_auto] items-center gap-4 rounded-2xl p-4 text-left transition hover:-translate-y-1 ${job === x.name ? "bg-[#eb6b47]" : "bg-white/8"}`}>
                      <span className="grid h-11 w-11 place-items-center rounded-xl bg-black/20">
                        <Briefcase size={23} weight="fill" />
                      </span>
                      <span>
                        <b className="block text-lg">{x.name}</b>
                        <small className="text-white/55">{x.desc}</small>
                      </span>
                      <b className="text-right text-xs text-[#f0c178]">
                        {x.salary}
                        <small className="block font-normal text-white/45">par shift</small>
                      </b>
                    </button>
                  ))}
                </div>
              </Step>
            )}
            {step === 3 && (
              <Step key="background" eyebrow="Chaque vie a son départ" title="Choisis ton histoire">
                <div className="mt-7 grid gap-3">
                  {backgrounds.map((x) => (
                    <button key={x.name} onClick={() => setBackground(x.name)} className={`focus-ring grid grid-cols-[auto_1fr_auto] items-center gap-4 rounded-2xl p-4 text-left transition hover:-translate-y-1 ${background === x.name ? "bg-[#e8a045] text-black" : "bg-white/8"}`}>
                      <span className="text-3xl">{x.icon}</span>
                      <span>
                        <b className="block text-lg">{x.name}</b>
                        <small className={background === x.name ? "text-black/55" : "text-white/55"}>{x.desc}</small>
                      </span>
                      <b className="num text-right text-sm">
                        {new Intl.NumberFormat("fr-FR").format(x.balance)}
                        <small className="block text-[10px] font-normal">VCFA</small>
                      </b>
                    </button>
                  ))}
                </div>
              </Step>
            )}
            {step === 4 && (
              <Step key="hood" eyebrow="Ton premier chez-toi" title="Où commence ton histoire?">
                <div className="mt-7 grid max-h-[46dvh] gap-3 overflow-y-auto pr-1 hide-scroll sm:grid-cols-2 md:max-h-[50dvh]">
                  {neighborhoods.map((x) => (
                    <button key={x.name} onClick={() => setHood(x.name)} className={`focus-ring flex items-start gap-4 rounded-2xl p-4 text-left transition hover:-translate-y-1 ${hood === x.name ? "bg-white text-black" : "bg-white/8"}`}>
                      <span className="grid h-11 w-11 shrink-0 place-items-center rounded-xl text-black" style={{ background: x.color }}>
                        <MapPin size={22} weight="fill" />
                      </span>
                      <span>
                        <b className="block text-lg">{x.name}</b>
                        <small className={hood === x.name ? "text-black/55" : "text-white/45"}>{x.vibe}</small>
                      </span>
                    </button>
                  ))}
                </div>
              </Step>
            )}
          </AnimatePresence>
        </section>
        <footer className="flex items-center gap-3">
          {step > 0 && (
            <button onClick={() => setStep((x) => x - 1)} className="focus-ring rounded-2xl bg-white/8 px-5 py-4 font-bold">
              Retour
            </button>
          )}
          {step < LAST_STEP ? (
            <motion.button
              whileHover={{ scale: 1.03 }}
              whileTap={{ scale: 0.97 }}
              disabled={step === 0 && !name.trim()}
              onClick={next}
              className="focus-ring ml-auto flex items-center gap-3 rounded-2xl bg-[#e8a045] px-7 py-4 text-lg font-black text-black disabled:opacity-30"
            >
              Continuer <ArrowRight weight="bold" />
            </motion.button>
          ) : (
            <motion.button
              animate={{ boxShadow: ["0 0 0 #e8a04500", "0 0 42px #e8a04577", "0 0 0 #e8a04500"] }}
              transition={{ repeat: Infinity, duration: 2 }}
              whileTap={{ scale: 0.96 }}
              onClick={start}
              className="focus-ring ml-auto flex items-center gap-3 rounded-2xl bg-[#e8a045] px-6 py-4 text-lg font-black text-black"
            >
              <Sparkle weight="fill" /> {previewOnly ? "Terminer l’essai" : "Commencer ma vie à Dakar"}
            </motion.button>
          )}
        </footer>
      </div>
    </main>
  );
}

function Step({ eyebrow, title, children,wide=false }: { eyebrow: string; title: string; children: React.ReactNode;wide?:boolean }) {
  return (
    <motion.div
      initial={{ opacity: 0, x: 45 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -45 }}
      transition={{ type: "spring", damping: 24 }}
      className={`mx-auto ${wide?'max-w-5xl':'max-w-2xl'}`}
    >
      <p className="font-bold text-[#e8a045]">{eyebrow}</p>
      <h1 className="mt-2 text-4xl font-black leading-[.95] tracking-[-.045em] md:text-6xl">{title}</h1>
      {children}
    </motion.div>
  );
}


