const fs = require("node:fs"),
  ts = require("typescript"),
  assert = require("node:assert/strict");
const mod = { exports: {} };
const code = ts.transpileModule(fs.readFileSync("lib/first-day.ts", "utf8"), {
  compilerOptions: { module: ts.ModuleKind.CommonJS },
}).outputText;
new Function("module", "exports", "require", code)(mod, mod.exports, () => ({}));
const { FIRST_DAY_STEPS, newFirstDay, questProgress, questActive, questComplete } = mod.exports;

assert.equal(FIRST_DAY_STEPS.length, 8, "eight steps");
assert.deepEqual(
  FIRST_DAY_STEPS.map((s) => s.reward.vcfa),
  [2000, 1000, 3000, 2000, 2000, 3000, 5000, 0],
  "rewards as designed",
);

let day = newFirstDay(40);
assert.ok(questActive(day) && !questComplete(day));
const step = (event, expect) => {
  const r = questProgress(day, event);
  day = r.day;
  assert.equal(r.completed?.id ?? null, expect, `${JSON.stringify(event)} → ${expect}`);
};

// Events for other steps don't count; steps go in order.
step({ type: "went-outside" }, null);
step({ type: "ate", atHome: false }, null);
step({ type: "ate", atHome: true }, "reveil");
step({ type: "worked", placeId: "sandaga-market" }, null);
step({ type: "went-outside" }, "sortie");
step({ type: "worked", placeId: "cafe" }, null);
step({ type: "worked", placeId: "sandaga-market" }, "travail");
step({ type: "bought-outfit" }, "achat");
step({ type: "ride-ended", hood: "plateau" }, null);
step({ type: "ride-ended", hood: "almadies" }, "explore");
assert.deepEqual(day.achievements, ["Explorateur de Dakar"]);
// Greeting the same person twice counts once.
step({ type: "greeted", name: "Aminata" }, null);
step({ type: "greeted", name: "Aminata" }, null);
step({ type: "greeted", name: "Ousmane" }, null);
assert.deepEqual(day.greeted, ["Aminata", "Ousmane"]);
step({ type: "greeted", name: "Bineta" }, "rencontre");
step({ type: "placed-furniture", count: 0 }, null);
step({ type: "placed-furniture", count: 1 }, "decore");
assert.ok(questComplete(day), "summary shows after the seventh task");
assert.deepEqual(day.achievements, [
  "Explorateur de Dakar",
  "Teranga",
  "Chez moi !",
  "Première journée à Dakar",
]);
assert.equal(day.startXp, 40, "keeps the starting XP for the summary");
// Nothing advances past the end, and a finished day is inert.
step({ type: "ate", atHome: true }, null);
day = { ...day, finished: true };
assert.ok(!questActive(day));
assert.ok(!questActive(undefined), "players without a first day never see it");
console.log("Passed: eight ordered steps, rewards, distinct greetings, achievements, summary, and a finished day stays finished.");
