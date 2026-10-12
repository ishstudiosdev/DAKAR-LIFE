const fs = require("node:fs"), ts = require("typescript"), assert = require("node:assert/strict");
const cache = new Map();
function load(name) {
  if (cache.has(name)) return cache.get(name);
  const m = { exports: {} };
  const code = ts.transpileModule(fs.readFileSync(`lib/${name}.ts`, "utf8"), { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText;
  new Function("module", "exports", "require", code)(m, m.exports, (p) => load(p.replace("./", "")));
  cache.set(name, m.exports); return m.exports;
}
const { FASHION_SHOP_SPAWN, FASHION_SHOP_STOPS, FASHION_SHOP_OBSTACLES, FASHION_SELECTION } = load("fashion-shop");
const { findPath, blocked } = load("isometric-world");
for (const [id, stop] of Object.entries(FASHION_SHOP_STOPS)) {
  assert.equal(blocked(stop.x, stop.y, "shop", FASHION_SHOP_OBSTACLES), false, `${id} stop is walkable`);
  assert.ok(findPath(FASHION_SHOP_SPAWN, stop, "shop", FASHION_SHOP_OBSTACLES).length || Math.hypot(FASHION_SHOP_SPAWN.x-stop.x,FASHION_SHOP_SPAWN.y-stop.y)<0.6, `${id} reachable`);
}
for (const from of Object.values(FASHION_SHOP_STOPS))
  for (const to of Object.values(FASHION_SHOP_STOPS))
    if (from !== to) assert.ok(findPath(from, to, "shop", FASHION_SHOP_OBSTACLES).length, "all boutique stops connect");
assert.equal(FASHION_SELECTION["rack-warm"], "iso-outfit-0");
assert.equal(FASHION_SELECTION.ndeye, null);
console.log("Atelier Ndeye: five walkable targets, connected routes, and rack selections passed.");
