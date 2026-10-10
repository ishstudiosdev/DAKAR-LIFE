"use client";
import { useState } from "react";
import { AnimatePresence, motion } from "motion/react";
import { useGame } from "./game-provider";
import { Avatar, type AvatarAppearance } from "@/components/avatar/avatar";
import {
  ArrowRight,
  Briefcase,
  CheckCircle,
  MapPin,
  Sparkle,
  UserCircle,
  UsersThree,
} from "./icons";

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
const accessories = [["none","Aucun"],["glasses","Lunettes"],["chain","Chaîne"],["cap","Casquette"],["earrings","Boucles"]] as const;
const outfits = [
  ["streetwear", "Streetwear"],
  ["boubou", "Boubou traditionnel"],
  ["business", "Business"],
  ["sport", "Sport"],
] as const;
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
const neighborhoods = [
  { name: "Centre Ville Park", vibe: "Le parc central ou tout Dakar se retrouve", color: "#2d6a4f" },
  { name: "Sandaga", vibe: "Commerce, foule et bonnes affaires", color: "#e8b52d" },
  { name: "Plateau", vibe: "Bureaux, banques et grandes ambitions", color: "#d9783e" },
  { name: "Almadies", vibe: "Océan, restaurants et nuits animées", color: "#c9573f" },
  { name: "Yoff", vibe: "Plage, pêche et traditions léboues", color: "#3e9dad" },
  { name: "Grand Theatre", vibe: "Lumieres, scene et soirees animees", color: "#b96291" },
];

const STEP_LABELS = [
  "Ton nom", "Ton identité", "Ton teint", "Ta coiffure", "Ta couleur",
  "Tes yeux", "Tes accessoires", "Ta tenue", "Sa couleur", "Ton métier",
  "Ton histoire", "Ton quartier",
];
const LAST_STEP = STEP_LABELS.length - 1;

export function CharacterCreationV2() {
  const { update } = useGame();
  const [step, setStep] = useState(0);
  const [name, setName] = useState("");
  const [gender, setGender] = useState("Femme");
  const [tone, setTone] = useState(tones[2]);
  const [hairStyle, setHairStyle] = useState<AvatarAppearance["hairStyle"]>("short");
  const [hairColor, setHairColor] = useState(hairColors[0]);
  const [eyeShape, setEyeShape] = useState<AvatarAppearance["eyeShape"]>("round");
  const [accessory, setAccessory] = useState<AvatarAppearance["accessory"]>("none");
  const [outfit, setOutfit] = useState<AvatarAppearance["outfit"]>("streetwear");
  const [outfitColor, setOutfitColor] = useState(outfitColors[0]);
  const [job, setJob] = useState("Vendeur ambulant");
  const [background, setBackground] = useState("Classe moyenne");
  const [hood, setHood] = useState("Centre Ville Park");

  const appearance: AvatarAppearance = { skinTone: tone, hairStyle, hairColor, eyeShape, accessory, outfit, outfitColor };

  const next = () => setStep((x) => Math.min(LAST_STEP, x + 1));
  const start = () =>
    update({
      username: name.trim(),
      gender,
      skinTone: tone,
      hairStyle,
      hairColor,
      eyeShape,
      accessory,
      outfit,
      outfitColor,
      location: hood,
      job,
      background,
      balance: backgrounds.find((x) => x.name === background)?.balance ?? 100000,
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
          <span className="text-xs font-bold text-white/55">CRÉE TON PERSONNAGE</span>
        </header>
        <nav className="mt-5 grid grid-cols-12 gap-1">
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
              <Step key="gender" eyebrow="À ton image" title="Choisis ton genre">
                <div className="mt-8 grid grid-cols-3 gap-3">
                  {[["Femme", UserCircle], ["Homme", UserCircle], ["Libre", UsersThree]].map(([x, I]: any) => (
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
              <PreviewStep eyebrow="Dañu la bëgg" title="Ton teint" appearance={appearance}>
                <div className="flex flex-wrap gap-3">
                  {tones.map((x, i) => (
                    <button
                      key={x}
                      onClick={() => setTone(x)}
                      aria-label={`Teint ${i + 1}`}
                      className={`focus-ring relative h-14 w-14 rounded-full border-4 transition hover:scale-110 ${tone === x ? "border-[#e8a045] scale-110" : "border-white/10"}`}
                      style={{ background: x }}
                    >
                      {tone === x && <CheckCircle size={18} weight="fill" className="absolute -bottom-1 -right-1 rounded-full bg-black text-[#e8a045]" />}
                    </button>
                  ))}
                </div>
              </PreviewStep>
            )}
            {step === 3 && (
              <PreviewStep eyebrow="Dañu la bëgg" title="Ta coiffure" appearance={appearance}>
                <div className="grid grid-cols-3 gap-2">
                  {hairStyles.map(([v, label]) => (
                    <button key={v} onClick={() => setHairStyle(v)} className={`focus-ring rounded-xl px-3 py-4 text-sm font-bold transition ${hairStyle === v ? "bg-[#e8a045] text-black" : "bg-white/8 hover:bg-white/15"}`}>
                      {label}
                    </button>
                  ))}
                </div>
              </PreviewStep>
            )}
            {step === 4 && (
              <PreviewStep eyebrow="Dañu la bëgg" title="Couleur des cheveux" appearance={appearance}>
                <div className="flex flex-wrap gap-3">
                  {hairColors.map((c) => (
                    <button key={c} onClick={() => setHairColor(c)} aria-label={`Couleur ${c}`} className={`focus-ring h-11 w-11 rounded-full border-4 transition hover:scale-110 ${hairColor === c ? "border-[#e8a045] scale-110" : "border-white/10"}`} style={{ background: c }} />
                  ))}
                </div>
              </PreviewStep>
            )}
            {step === 5 && (
              <PreviewStep eyebrow="Dañu la bëgg" title="Forme des yeux" appearance={appearance}>
                <div className="grid grid-cols-2 gap-2">
                  {eyeShapes.map(([v, label]) => (
                    <button key={v} onClick={() => setEyeShape(v)} className={`focus-ring rounded-xl px-3 py-4 text-sm font-bold transition ${eyeShape === v ? "bg-[#e8a045] text-black" : "bg-white/8 hover:bg-white/15"}`}>
                      {label}
                    </button>
                  ))}
                </div>
              </PreviewStep>
            )}
            {step === 6 && (
              <PreviewStep eyebrow="Dañu la bëgg" title="Tes accessoires" appearance={appearance}>
                <div className="grid grid-cols-3 gap-2">
                  {accessories.map(([v, label]) => (
                    <button key={v} onClick={() => setAccessory(v)} className={`focus-ring rounded-xl px-2 py-4 text-xs font-bold transition ${accessory === v ? "bg-[#e8a045] text-black" : "bg-white/8 hover:bg-white/15"}`}>
                      {label}
                    </button>
                  ))}
                </div>
              </PreviewStep>
            )}
            {step === 7 && (
              <PreviewStep eyebrow="Dañu la bëgg" title="Ta tenue" appearance={appearance}>
                <div className="grid grid-cols-2 gap-2">
                  {outfits.map(([v, label]) => (
                    <button key={v} onClick={() => setOutfit(v)} className={`focus-ring rounded-xl px-3 py-4 text-sm font-bold transition ${outfit === v ? "bg-[#e8a045] text-black" : "bg-white/8 hover:bg-white/15"}`}>
                      {label}
                    </button>
                  ))}
                </div>
              </PreviewStep>
            )}
            {step === 8 && (
              <PreviewStep eyebrow="Dañu la bëgg" title="Couleur de la tenue" appearance={appearance}>
                <div className="flex flex-wrap gap-3">
                  {outfitColors.map((c) => (
                    <button key={c} onClick={() => setOutfitColor(c)} aria-label={`Couleur ${c}`} className={`focus-ring h-11 w-11 rounded-full border-4 transition hover:scale-110 ${outfitColor === c ? "border-[#e8a045] scale-110" : "border-white/10"}`} style={{ background: c }} />
                  ))}
                </div>
              </PreviewStep>
            )}
            {step === 9 && (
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
            {step === 10 && (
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
            {step === 11 && (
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
              <Sparkle weight="fill" /> Commencer ma vie à Dakar
            </motion.button>
          )}
        </footer>
      </div>
    </main>
  );
}

function Step({ eyebrow, title, children }: { eyebrow: string; title: string; children: React.ReactNode }) {
  return (
    <motion.div
      initial={{ opacity: 0, x: 45 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -45 }}
      transition={{ type: "spring", damping: 24 }}
      className="mx-auto max-w-2xl"
    >
      <p className="font-bold text-[#e8a045]">{eyebrow}</p>
      <h1 className="mt-2 text-4xl font-black leading-[.95] tracking-[-.045em] md:text-6xl">{title}</h1>
      {children}
    </motion.div>
  );
}

function PreviewStep({
  eyebrow,
  title,
  appearance,
  children,
}: {
  eyebrow: string;
  title: string;
  appearance: AvatarAppearance;
  children: React.ReactNode;
}) {
  return (
    <motion.div
      initial={{ opacity: 0, x: 45 }}
      animate={{ opacity: 1, x: 0 }}
      exit={{ opacity: 0, x: -45 }}
      transition={{ type: "spring", damping: 24 }}
      className="mx-auto grid max-w-3xl items-center gap-8 md:grid-cols-[1fr_1.1fr]"
    >
      <div className="flex flex-col items-center">
        <p className="self-start font-bold text-[#e8a045]">{eyebrow}</p>
        <h1 className="mt-2 self-start text-3xl font-black leading-[.95] tracking-[-.04em] md:text-4xl">{title}</h1>
        <div className="mt-6 avatar-preview-wobble">
          <Avatar appearance={appearance} size={200} animation="idle" />
        </div>
      </div>
      <div className="rounded-3xl border border-white/10 bg-white/5 p-6">{children}</div>
    </motion.div>
  );
}
