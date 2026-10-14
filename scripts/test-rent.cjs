const fs = require("node:fs"),
  ts = require("typescript"),
  assert = require("node:assert/strict");
const cache = new Map();
function load(name) {
  if (cache.has(name)) return cache.get(name);
  const module = { exports: {} };
  const code = ts.transpileModule(fs.readFileSync(`lib/${name}.ts`, "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS },
  }).outputText;
  new Function("module", "exports", "require", code)(
    module,
    module.exports,
    (p) => load(p.replace("./", "")),
  );
  cache.set(name, module.exports);
  return module.exports;
}
const { settleRent, rentFor, garageSlots } = load("rent");
const { homes } = load("data");

for (const h of homes) assert.equal(rentFor(h.name), h.rent, `${h.name} rent`);
assert.equal(rentFor("Nowhere"), 0, "unknown home is free");
assert.equal(garageSlots("Chambre de bonne"), 0);
assert.equal(garageSlots("Studio"), 0);
assert.equal(garageSlots("Appartement"), 1);
assert.equal(garageSlots("Villa"), 2);

assert.deepEqual(
  settleRent("Studio", 50000, null, "2026-10-11"),
  { paid: 0, due: 0, lastRentDate: "2026-10-11" },
  "move-in day is free",
);
assert.equal(
  settleRent("Studio", 50000, "2026-10-11", "2026-10-11"),
  null,
  "never charged twice on the same day",
);
assert.deepEqual(
  settleRent("Studio", 50000, "2026-10-10", "2026-10-11"),
  { paid: 6500, due: 6500, lastRentDate: "2026-10-11" },
  "next day charges the home's rent",
);
assert.equal(
  settleRent("Villa", 50000, "2026-09-01", "2026-10-11").paid,
  38000,
  "missed days are not back-charged",
);
assert.deepEqual(
  settleRent("Villa", 1000, "2026-10-10", "2026-10-11"),
  { paid: 1000, due: 38000, lastRentDate: "2026-10-11" },
  "short balance pays what it can, never negative",
);
console.log(
  "Passed: rent per home, free move-in day, once per day, no back-charging, no negative balance.",
);
