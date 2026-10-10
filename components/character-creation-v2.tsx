"use client";
import { useState } from "react";
import dynamic from "next/dynamic";
import { AnimatePresence, motion } from "motion/react";
import { useGame } from "./game-provider";
import {
  ArrowRight,
  Briefcase,
  CheckCircle,
  MapPin,
  Sparkle,
  UserCircle,
  UsersThree,
} from "./icons";
const CharacterPreview = dynamic(
  () => import("./world/character-preview").then((m) => m.CharacterPreview),
  {
    ssr: false,
    loading: () => (
      <div className="grid h-full place-items-center rounded-2xl bg-[#2a1810] text-sm text-[#c9a882]">
        Chargement de l'aperçu 3D…
      </div>
    ),
  },
);
const tones = ["#49271a", "#70402b", "#9b5e3c", "#c98761", "#e7ae84"];
const hairStyles = [
  ["afro", "Afro"],
  ["braids", "Tresses"],
  ["short", "Court"],
  ["dreads", "Dreads"],
  ["bald", "Chauve"],
] as const;
const hairColors = ["#120b08", "#3d2414", "#7a2a1d", "#c99a3e", "#9a9a9a"];
const eyeShapes = [
  ["round", "Ronds"],
  ["almond", "Amande"],
] as const;
const faceShapes = [["oval","Ovale"],["round","Rond"],["square","Carré"],["heart","Cœur"]] as const;
const bodyBuilds = [["slim","Fin"],["normal","Normal"],["athletic","Athlétique"],["strong","Robuste"]] as const;
const accessories = [["none","Aucun"],["glasses","Lunettes"],["chain","Chaîne"],["cap","Casquette"],["earrings","Boucles"]] as const;
const heights = [
  ["short", "Petit"],
  ["medium", "Moyen"],
  ["tall", "Grand"],
] as const;
const outfits = [
  ["streetwear", "Streetwear"],
  ["boubou", "Boubou traditionnel"],
  ["business", "Business"],
  ["sport", "Sport"],
] as const;
const outfitColors = ["#2d6a4f", "#e8a045", "#d9724a", "#2a4a6a", "#f5e6d3", "#1a140d"];
const neighborhoods = [
  {
    name: "Médina",
    vibe: "Culture, musique et voisins toujours dehors",
    color: "#d95845",
  },
  {
    name: "Sandaga",
    vibe: "Commerce, foule et bonnes affaires",
    color: "#e8b52d",
  },
  {
    name: "Yoff",
    vibe: "Plage, pêche et traditions léboues",
    color: "#3e9dad",
  },
  {
    name: "Parcelles",
    vibe: "Vie de quartier et vraie teranga",
    color: "#e19136",
  },
  {
    name: "Grand Dakar",
    vibe: "Au centre de tout, jour et nuit",
    color: "#b96291",
  },
  {
    name: "VDN",
    vibe: "Grande avenue et nouvelles adresses",
    color: "#e7b43b",
  },
  {
    name: "Almadies",
    vibe: "Océan, restaurants et nuits animées",
    color: "#c9573f",
  },
  {
    name: "Plateau",
    vibe: "Bureaux, banques et grandes ambitions",
    color: "#d9783e",
  },
  {
    name: "Thiès",
    vibe: "Grande ville voisine, le bout de la ligne",
    color: "#a0522d",
  },
  {
    name: "Guédiawaye",
    vibe: "Grande banlieue populaire, énergie ouvrière",
    color: "#c77b3d",
  },
  {
    name: "HLM",
    vibe: "Logements accessibles et marché textile",
    color: "#d9a441",
  },
  {
    name: "Pikine",
    vibe: "La plus grande banlieue, toujours animée",
    color: "#b86a4a",
  },
  {
    name: "Rufisque",
    vibe: "Ville côtière historique",
    color: "#8a6a4f",
  },
  {
    name: "Liberté",
    vibe: "Quartier résidentiel de la classe moyenne",
    color: "#cf8f52",
  },
  {
    name: "Ouakam",
    vibe: "Quartier côtier près de la base militaire",
    color: "#5a9b8f",
  },
  {
    name: "Ngor",
    vibe: "Petit village de pêcheurs et plage mythique",
    color: "#3f8b8f",
  },
  {
    name: "Mermoz",
    vibe: "Quartier résidentiel chic près de l'océan",
    color: "#4f8f8a",
  },
];
const jobs = [
  {
    name: "Vendeur ambulant",
    salary: "4 500 VCFA",
    desc: "Vends dans les rues. Aucun diplôme demandé.",
  },
  {
    name: "Pêcheur",
    salary: "7 200 VCFA",
    desc: "Pars tôt de Yoff et ramène la prise du jour.",
  },
  {
    name: "Chauffeur",
    salary: "8 500 VCFA",
    desc: "Connais les raccourcis et transporte les Dakarois.",
  },
];
const backgrounds = [
  {
    name: "Fils de riche",
    balance: 500000,
    icon: "👑",
    desc: "Un réseau solide et un compte bien garni.",
  },
  {
    name: "Classe moyenne",
    balance: 100000,
    icon: "🏠",
    desc: "Un départ stable, mais chaque franc compte.",
  },
  {
    name: "Talibé",
    balance: 10000,
    icon: "🤲",
    desc: "Tu pars de rien. Les joueurs t'offrent un bonus de teranga.",
  },
];
export function CharacterCreationV2() {
  const { update } = useGame();
  const [step, setStep] = useState(0);
  const [name, setName] = useState("");
  const [gender, setGender] = useState("Femme");
  const [tone, setTone] = useState(tones[2]);
  const [hairStyle, setHairStyle] = useState<string>("short");
  const [hairColor, setHairColor] = useState(hairColors[0]);
  const [eyeShape, setEyeShape] = useState<string>("round");
  const [faceShape, setFaceShape] = useState<string>("oval");
  const [bodyBuild, setBodyBuild] = useState<string>("normal");
  const [accessory, setAccessory] = useState<string>("none");
  const [height, setHeight] = useState<string>("medium");
  const [outfit, setOutfit] = useState<string>("streetwear");
  const [outfitColor, setOutfitColor] = useState(outfitColors[0]);
  const [hood, setHood] = useState("Médina");
  const [job, setJob] = useState("Vendeur ambulant");
  const [background, setBackground] = useState("Classe moyenne");
  const appearance = { skinTone: tone, hairStyle, hairColor, eyeShape, faceShape, bodyBuild, accessory, height, outfit, outfitColor };
  const steps = [
    "Ton nom",
    "Ton identité",
    "Ton apparence",
    "Ton quartier",
    "Ton métier",
    "Ton histoire",
  ];
  const next = () => setStep((x) => Math.min(5, x + 1));
  const start = () =>
    update({
      username: name.trim(),
      gender,
      skinTone: tone,
      hairStyle,
      hairColor,
      eyeShape,
      faceShape,
      bodyBuild,
      accessory,
      height,
      outfit,
      outfitColor,
      location: hood,
      job,
      background,
      balance:
        backgrounds.find((x) => x.name === background)?.balance ?? 100000,
      sympathyBonus: background === "Talibé",
      joined: true,
      introSeen: false,
      homeVisited: false,
    });
  return (
    <main className="relative min-h-[100dvh] overflow-hidden bg-[#1a0f0a] text-white">
      <div className="absolute inset-0 bg-[radial-gradient(circle_at_88%_8%,#b84e29_0%,transparent_30%),radial-gradient(circle_at_0%_92%,#196044_0%,transparent_38%)]" />
      <div className="absolute inset-0 opacity-20 [background-image:radial-gradient(#f7d77b_1px,transparent_1px)] [background-size:22px_22px]" />
      <div className="relative mx-auto flex min-h-[100dvh] max-w-5xl flex-col px-4 py-5 md:px-8 md:py-8">
        <header className="flex items-center justify-between">
          <b className="text-xl font-black tracking-[-.06em] md:text-2xl">
            DAKAR<span className="text-[#e8a045]">LIFE</span>
          </b>
          <span className="text-xs font-bold text-white/55">
            CRÉE TON PERSONNAGE
          </span>
        </header>
        <nav className="mt-5 grid grid-cols-6 gap-1.5">
          {steps.map((x, i) => (
            <div key={x}>
              <div
                className={`h-1 rounded-full transition-colors ${i <= step ? "bg-[#e8a045]" : "bg-white/10"}`}
              />
              <span className="mt-1 hidden text-[9px] font-bold text-white/40 sm:block">
                {x}
              </span>
            </div>
          ))}
        </nav>
        <section className="my-auto py-7">
          <AnimatePresence mode="wait">
            {step === 0 && (
              <Step
                key="name"
                eyebrow="Naka nga def ?"
                title="Comment tu t'appelles?"
              >
                <p className="mt-3 max-w-md text-white/55">
                  Choisis le nom que Dakar retiendra.
                </p>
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
              <Step
                key="gender"
                eyebrow="À ton image"
                title="Choisis ton genre"
              >
                <div className="mt-8 grid grid-cols-3 gap-3">
                  {[
                    ["Femme", UserCircle],
                    ["Homme", UserCircle],
                    ["Libre", UsersThree],
                  ].map(([x, I]: any) => (
                    <button
                      key={x}
                      onClick={() => setGender(x)}
                      className={`focus-ring rounded-3xl p-5 text-center transition hover:-translate-y-1 ${gender === x ? "bg-[#e8a045] text-black" : "bg-white/8"}`}
                    >
                      <I size={44} weight="duotone" className="mx-auto" />
                      <b className="mt-3 block">{x}</b>
                    </button>
                  ))}
                </div>
              </Step>
            )}
            {step === 2 && (
              <motion.div
                key="appearance"
                initial={{ opacity: 0, x: 45 }}
                animate={{ opacity: 1, x: 0 }}
                exit={{ opacity: 0, x: -45 }}
                transition={{ type: "spring", damping: 24 }}
                className="mx-auto grid max-w-5xl gap-6 md:grid-cols-[1fr_1.3fr]"
              >
                <div>
                  <p className="font-bold text-[#e8a045]">Dañu la bëgg</p>
                  <h1 className="mt-2 text-3xl font-black leading-[.95] tracking-[-.04em] md:text-4xl">
                    Façonne ton personnage
                  </h1>
                  <div className="mt-5 h-[340px] overflow-hidden rounded-3xl border border-white/10 bg-gradient-to-b from-white/5 to-transparent md:h-[420px]">
                    <CharacterPreview appearance={appearance} className="h-full w-full" />
                  </div>
                </div>
                <div className="max-h-[420px] space-y-6 overflow-y-auto rounded-3xl border border-white/10 bg-white/5 p-5 pr-4 hide-scroll md:max-h-[476px]">
                  <OptionGroup label="Teint de peau">
                    <div className="flex flex-wrap gap-3">
                      {tones.map((x, i) => (
                        <button
                          key={x}
                          onClick={() => setTone(x)}
                          aria-label={`Teint ${i + 1}`}
                          className={`focus-ring relative h-12 w-12 rounded-full border-4 transition hover:scale-110 ${tone === x ? "border-[#e8a045] scale-110" : "border-white/10"}`}
                          style={{ background: x }}
                        >
                          {tone === x && (
                            <CheckCircle
                              size={16}
                              weight="fill"
                              className="absolute -bottom-1 -right-1 rounded-full bg-black text-[#e8a045]"
                            />
                          )}
                        </button>
                      ))}
                    </div>
                  </OptionGroup>
                  <OptionGroup label="Forme du visage">
                    <div className="grid grid-cols-4 gap-2">
                      {faceShapes.map(([v,label])=><button key={v} onClick={()=>setFaceShape(v)} className={`focus-ring rounded-xl px-2 py-2.5 text-xs font-bold transition ${faceShape===v?"bg-[#e8a045] text-black":"bg-white/8 hover:bg-white/15"}`}>{label}</button>)}
                    </div>
                  </OptionGroup>
                  <OptionGroup label="Coiffure">
                    <div className="grid grid-cols-3 gap-2">
                      {hairStyles.map(([v, label]) => (
                        <button
                          key={v}
                          onClick={() => setHairStyle(v)}
                          className={`focus-ring rounded-xl px-2 py-2.5 text-xs font-bold transition ${hairStyle === v ? "bg-[#e8a045] text-black" : "bg-white/8 hover:bg-white/15"}`}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                  </OptionGroup>
                  <OptionGroup label="Couleur des cheveux">
                    <div className="flex flex-wrap gap-3">
                      {hairColors.map((c) => (
                        <button
                          key={c}
                          onClick={() => setHairColor(c)}
                          aria-label={`Couleur ${c}`}
                          className={`focus-ring h-9 w-9 rounded-full border-4 transition hover:scale-110 ${hairColor === c ? "border-[#e8a045] scale-110" : "border-white/10"}`}
                          style={{ background: c }}
                        />
                      ))}
                    </div>
                  </OptionGroup>
                  <OptionGroup label="Forme des yeux">
                    <div className="grid grid-cols-2 gap-2">
                      {eyeShapes.map(([v, label]) => (
                        <button
                          key={v}
                          onClick={() => setEyeShape(v)}
                          className={`focus-ring rounded-xl px-3 py-2.5 text-xs font-bold transition ${eyeShape === v ? "bg-[#e8a045] text-black" : "bg-white/8 hover:bg-white/15"}`}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                  </OptionGroup>
                  <OptionGroup label="Taille">
                    <div className="grid grid-cols-3 gap-2">
                      {heights.map(([v, label]) => (
                        <button
                          key={v}
                          onClick={() => setHeight(v)}
                          className={`focus-ring rounded-xl px-2 py-2.5 text-xs font-bold transition ${height === v ? "bg-[#e8a045] text-black" : "bg-white/8 hover:bg-white/15"}`}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                  </OptionGroup>
                  <OptionGroup label="Corpulence">
                    <div className="grid grid-cols-4 gap-2">
                      {bodyBuilds.map(([v,label])=><button key={v} onClick={()=>setBodyBuild(v)} className={`focus-ring rounded-xl px-2 py-2.5 text-xs font-bold transition ${bodyBuild===v?"bg-[#e8a045] text-black":"bg-white/8 hover:bg-white/15"}`}>{label}</button>)}
                    </div>
                  </OptionGroup>
                  <OptionGroup label="Accessoires">
                    <div className="grid grid-cols-3 gap-2">
                      {accessories.map(([v,label])=><button key={v} onClick={()=>setAccessory(v)} className={`focus-ring rounded-xl px-2 py-2.5 text-xs font-bold transition ${accessory===v?"bg-[#e8a045] text-black":"bg-white/8 hover:bg-white/15"}`}>{label}</button>)}
                    </div>
                  </OptionGroup>
                  <OptionGroup label="Tenue">
                    <div className="grid grid-cols-2 gap-2">
                      {outfits.map(([v, label]) => (
                        <button
                          key={v}
                          onClick={() => setOutfit(v)}
                          className={`focus-ring rounded-xl px-2 py-2.5 text-xs font-bold transition ${outfit === v ? "bg-[#e8a045] text-black" : "bg-white/8 hover:bg-white/15"}`}
                        >
                          {label}
                        </button>
                      ))}
                    </div>
                  </OptionGroup>
                  <OptionGroup label="Couleur de la tenue">
                    <div className="flex flex-wrap gap-3">
                      {outfitColors.map((c) => (
                        <button
                          key={c}
                          onClick={() => setOutfitColor(c)}
                          aria-label={`Couleur ${c}`}
                          className={`focus-ring h-9 w-9 rounded-full border-4 transition hover:scale-110 ${outfitColor === c ? "border-[#e8a045] scale-110" : "border-white/10"}`}
                          style={{ background: c }}
                        />
                      ))}
                    </div>
                  </OptionGroup>
                </div>
              </motion.div>
            )}
            {step === 3 && (
              <Step
                key="hood"
                eyebrow="Ton premier chez-toi"
                title="Où commence ton histoire?"
              >
                <div className="mt-7 grid max-h-[46dvh] gap-3 overflow-y-auto pr-1 hide-scroll sm:grid-cols-2 md:max-h-[50dvh]">
                  {neighborhoods.map((x) => (
                    <button
                      key={x.name}
                      onClick={() => setHood(x.name)}
                      className={`focus-ring flex items-start gap-4 rounded-2xl p-4 text-left transition hover:-translate-y-1 ${hood === x.name ? "bg-white text-black" : "bg-white/8"}`}
                    >
                      <span
                        className="grid h-11 w-11 shrink-0 place-items-center rounded-xl text-black"
                        style={{ background: x.color }}
                      >
                        <MapPin size={22} weight="fill" />
                      </span>
                      <span>
                        <b className="block text-lg">{x.name}</b>
                        <small
                          className={
                            hood === x.name ? "text-black/55" : "text-white/45"
                          }
                        >
                          {x.vibe}
                        </small>
                      </span>
                    </button>
                  ))}
                </div>
              </Step>
            )}
            {step === 4 && (
              <Step
                key="job"
                eyebrow="Liggéey moy teranga"
                title="Ton premier métier"
              >
                <div className="mt-7 grid gap-3">
                  {jobs.map((x) => (
                    <button
                      key={x.name}
                      onClick={() => setJob(x.name)}
                      className={`focus-ring grid grid-cols-[auto_1fr_auto] items-center gap-4 rounded-2xl p-4 text-left transition hover:-translate-y-1 ${job === x.name ? "bg-[#eb6b47]" : "bg-white/8"}`}
                    >
                      <span className="grid h-11 w-11 place-items-center rounded-xl bg-black/20">
                        <Briefcase size={23} weight="fill" />
                      </span>
                      <span>
                        <b className="block text-lg">{x.name}</b>
                        <small className="text-white/55">{x.desc}</small>
                      </span>
                      <b className="text-right text-xs text-[#f0c178]">
                        {x.salary}
                        <small className="block font-normal text-white/45">
                          par shift
                        </small>
                      </b>
                    </button>
                  ))}
                </div>
              </Step>
            )}
            {step === 5 && (
              <Step
                key="background"
                eyebrow="Chaque vie a son départ"
                title="Choisis ton histoire"
              >
                <div className="mt-7 grid gap-3">
                  {backgrounds.map((x) => (
                    <button
                      key={x.name}
                      onClick={() => setBackground(x.name)}
                      className={`focus-ring grid grid-cols-[auto_1fr_auto] items-center gap-4 rounded-2xl p-4 text-left transition hover:-translate-y-1 ${background === x.name ? "bg-[#e8a045] text-black" : "bg-white/8"}`}
                    >
                      <span className="text-3xl">{x.icon}</span>
                      <span>
                        <b className="block text-lg">{x.name}</b>
                        <small
                          className={
                            background === x.name
                              ? "text-black/55"
                              : "text-white/55"
                          }
                        >
                          {x.desc}
                        </small>
                      </span>
                      <b className="num text-right text-sm">
                        {new Intl.NumberFormat("fr-FR").format(x.balance)}
                        <small className="block text-[10px] font-normal">
                          VCFA
                        </small>
                      </b>
                    </button>
                  ))}
                </div>
              </Step>
            )}
          </AnimatePresence>
        </section>
        <footer className="flex items-center gap-3">
          {step > 0 && (
            <button
              onClick={() => setStep((x) => x - 1)}
              className="focus-ring rounded-2xl bg-white/8 px-5 py-4 font-bold"
            >
              Retour
            </button>
          )}
          {step < 5 ? (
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
              animate={{
                boxShadow: [
                  "0 0 0 #e8a04500",
                  "0 0 42px #e8a04577",
                  "0 0 0 #e8a04500",
                ],
              }}
              transition={{ repeat: Infinity, duration: 2 }}
              whileTap={{ scale: 0.96 }}
              onClick={start}
              className="focus-ring ml-auto flex items-center gap-3 rounded-2xl bg-[#e8a045] px-6 py-4 text-lg font-black text-black"
            >
              <Sparkle weight="fill" /> Commencer ma vie à Dakar
            </motion.button>
          )}
        </footer>
      </div>
    </main>
  );
}
function Step({
  eyebrow,
  title,
  children,
}: {
  eyebrow: string;
  title: string;
  children: React.ReactNode;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, x: 45 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -45 }}
      transition={{ type: "spring", damping: 24 }}
      className="mx-auto max-w-2xl"
    >
      <p className="font-bold text-[#e8a045]">{eyebrow}</p>
      <h1 className="mt-2 text-4xl font-black leading-[.95] tracking-[-.045em] md:text-6xl">
        {title}
      </h1>
      {children}
    </motion.div>
  );
}
function OptionGroup({
  label,
  children,
}: {
  label: string;
  children: React.ReactNode;
}) {
  return (
    <div>
      <p className="mb-2 text-xs font-bold uppercase tracking-wider text-[#c9a882]">
        {label}
      </p>
      {children}
    </div>
  );
}
