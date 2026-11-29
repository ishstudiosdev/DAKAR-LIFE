// "Ta première journée à Dakar": the guided first session for new players.
// Pure state machine: the game reports what happened, this decides progress.
import type { NeighborhoodId } from "./isometric-world";

export type FirstDayStepId =
  | "reveil"
  | "sortie"
  | "travail"
  | "achat"
  | "explore"
  | "rencontre"
  | "decore"
  | "fin";

export type FirstDayStep = {
  id: FirstDayStepId;
  title: string;
  objective: string;
  reward: { vcfa: number; xp: number; achievement?: string };
};

export const GREETINGS_NEEDED = 3;

export const FIRST_DAY_STEPS: FirstDayStep[] = [
  {
    id: "reveil",
    title: "Réveil",
    objective: "Lève-toi et mange quelque chose au frigo",
    reward: { vcfa: 2000, xp: 20 },
  },
  {
    id: "sortie",
    title: "Sors de chez toi",
    objective: "Sors dans la rue par la porte",
    reward: { vcfa: 1000, xp: 20 },
  },
  {
    id: "travail",
    title: "Travaille",
    objective: "Va travailler chez Fatou au Marché Sandaga",
    reward: { vcfa: 3000, xp: 30 },
  },
  {
    id: "achat",
    title: "Achète quelque chose",
    objective: "Achète ta première tenue à l'Atelier Ndeye",
    reward: { vcfa: 2000, xp: 20 },
  },
  {
    id: "explore",
    title: "Explore",
    objective: "Prends un taxi ou le car rapide jusqu'à Almadies",
    reward: { vcfa: 2000, xp: 30, achievement: "Explorateur de Dakar" },
  },
  {
    id: "rencontre",
    title: "Rencontre",
    objective: `Dis bonjour à ${GREETINGS_NEEDED} habitants de Dakar (touche-les)`,
    reward: { vcfa: 3000, xp: 30, achievement: "Teranga" },
  },
  {
    id: "decore",
    title: "Décore",
    objective: "Rentre chez toi et ajoute un meuble",
    reward: { vcfa: 5000, xp: 40, achievement: "Chez moi !" },
  },
  {
    id: "fin",
    title: "Fin de journée",
    objective: "Ta première journée est terminée !",
    reward: { vcfa: 0, xp: 0, achievement: "Première journée à Dakar" },
  },
];

export type FirstDay = {
  sandaga?: import("./sandaga-first-day").SandagaDay;
  /** Index of the current step; 7 ("fin") means the summary is showing. */
  step: number;
  /** Residents greeted during the "rencontre" step. */
  greeted: string[];
  /** VCFA earned since the day began (salaries and rewards). */
  earned: number;
  /** XP when the day began, to report XP gained. */
  startXp: number;
  achievements: string[];
  introSeen: boolean;
  minimized: boolean;
  /** The summary was dismissed: the day is over for good. */
  finished: boolean;
};

export const newFirstDay = (xp = 0): FirstDay => ({
  step: 0,
  greeted: [],
  earned: 0,
  startXp: xp,
  achievements: [],
  introSeen: false,
  minimized: false,
  finished: false,
});

export type QuestEvent =
  | { type: "ate"; atHome: boolean }
  | { type: "went-outside" }
  | { type: "worked"; placeId: string }
  | { type: "bought-outfit" }
  | { type: "ride-ended"; hood: NeighborhoodId }
  | { type: "greeted"; name: string }
  | { type: "placed-furniture"; count: number };

/** Whether `event` satisfies the current step (steps are done in order). */
function satisfies(day: FirstDay, event: QuestEvent): boolean {
  switch (FIRST_DAY_STEPS[day.step]?.id) {
    case "reveil":
      return event.type === "ate" && event.atHome;
    case "sortie":
      return event.type === "went-outside";
    case "travail":
      return event.type === "worked" && event.placeId === "sandaga-market";
    case "achat":
      return event.type === "bought-outfit";
    case "explore":
      return event.type === "ride-ended" && event.hood === "almadies";
    case "rencontre":
      return (
        event.type === "greeted" &&
        new Set([...day.greeted, event.name]).size >= GREETINGS_NEEDED
      );
    case "decore":
      return event.type === "placed-furniture" && event.count > 0;
    default:
      return false;
  }
}

/**
 * Applies an event. Returns the new state and, when a step was just
 * completed, that step (whose reward the game then pays out).
 */
export function questProgress(
  day: FirstDay,
  event: QuestEvent,
): { day: FirstDay; completed: FirstDayStep | null } {
  if (day.finished || day.step >= FIRST_DAY_STEPS.length - 1)
    return { day, completed: null };
  let next = day;
  if (
    FIRST_DAY_STEPS[day.step].id === "rencontre" &&
    event.type === "greeted" &&
    !day.greeted.includes(event.name)
  )
    next = { ...day, greeted: [...day.greeted, event.name] };
  if (!satisfies(day, event)) return { day: next, completed: null };
  const completed = FIRST_DAY_STEPS[day.step];
  const achievements = completed.reward.achievement
    ? [...next.achievements, completed.reward.achievement]
    : next.achievements;
  let step = day.step + 1;
  // Reaching the last step ("fin") completes the day and earns its badge.
  const final = FIRST_DAY_STEPS[step]?.id === "fin";
  return {
    day: {
      ...next,
      step,
      achievements:
        final && FIRST_DAY_STEPS[step].reward.achievement
          ? [...achievements, FIRST_DAY_STEPS[step].reward.achievement!]
          : achievements,
    },
    completed,
  };
}

/** True while the guided day is running (tracker visible). */
export const questActive = (day: FirstDay | undefined | null): day is FirstDay =>
  !!day && !day.finished;

/** True once all seven tasks are done and the summary should show. */
export const questComplete = (day: FirstDay) =>
  FIRST_DAY_STEPS[day.step]?.id === "fin";

export const WOLOF_GREETINGS = [
  "Nanga def ?",
  "Salamaleekum !",
  "Jàmm nga am ?",
  "Maa ngi fi rekk !",
  "Dalal ak jàmm !",
  "Ça va bien ?",
];
