const fs = require("node:fs");
const ts = require("typescript");
const assert = require("node:assert/strict");
const cache = new Map();
function load(name) {
  if (cache.has(name)) return cache.get(name);
  const module = { exports: {} };
  cache.set(name, module.exports);
  const code = ts.transpileModule(fs.readFileSync(`lib/${name}.ts`, "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS },
  }).outputText;
  new Function("module", "exports", "require", code)(module, module.exports, (path) => load(path.replace("./", "")));
  cache.set(name, module.exports);
  return module.exports;
}
const {
  SALON_HAIR_STYLES,
  SALON_HAIR_COLORS,
  SALON_FACIAL_HAIR,
  SALON_SPAWN,
  SALON_STOPS,
  SALON_OBSTACLES,
  salonPrice,
  salonQuote,
} = load("salon");
const { blocked, findPath } = load("isometric-world");

assert.equal(SALON_HAIR_STYLES.length, 5);
assert.equal(SALON_HAIR_COLORS.length, 5);
assert.equal(SALON_FACIAL_HAIR.length, 4);
for (const [id, stop] of Object.entries(SALON_STOPS)) {
  assert.equal(blocked(stop.x, stop.y, "shop", SALON_OBSTACLES), false, `${id} walkable`);
  const path = findPath(SALON_SPAWN, stop, "shop", SALON_OBSTACLES);
  assert.ok(path.length || Math.hypot(SALON_SPAWN.x - stop.x, SALON_SPAWN.y - stop.y) < 0.6, `${id} reachable`);
}
const current = { hairStyle: "short", hairColor: "#120b08", facialHair: "none", accessory: "none" };
const next = { hairStyle: "braids", hairColor: "#7a2a1d", facialHair: "goatee", accessory: "glasses" };
assert.equal(salonPrice(current, current), 0);
assert.equal(salonPrice(current, next), 9600);
assert.equal(salonQuote(current, next, 9000).ok, false);
assert.deepEqual(salonQuote(current, next, 10000), { ok: true, price: 9600, look: next });
console.log("Salon Marième: services, quotes, affordability, and walkable stations passed.");
