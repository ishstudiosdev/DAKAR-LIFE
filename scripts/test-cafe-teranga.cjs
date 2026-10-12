const fs = require("node:fs"), ts = require("typescript"), assert = require("node:assert/strict");
const cache = new Map();
function load(name) {
  if (cache.has(name)) return cache.get(name);
  const m = { exports: {} };
  const code = ts.transpileModule(fs.readFileSync(`lib/${name}.ts`, "utf8"), { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText;
  new Function("module", "exports", "require", code)(m, m.exports, (p) => load(p.replace("./", "")));
  cache.set(name, m.exports); return m.exports;
}
const { CAFE_MENU, CAFE_SPAWN, CAFE_STOPS, CAFE_OBSTACLES, cafeNeedsAfter } = load("cafe-teranga");
const { findPath, blocked } = load("isometric-world");
assert.equal(CAFE_MENU.length, 4);
assert.equal(new Set(CAFE_MENU.map((item) => item.id)).size, CAFE_MENU.length);
for (const item of CAFE_MENU) {
  assert.ok(item.price > 0);
  assert.ok(Object.values(item.gains).some((gain) => gain > 0));
}
for (const [id, stop] of Object.entries(CAFE_STOPS)) {
  assert.equal(blocked(stop.x, stop.y, "shop", CAFE_OBSTACLES), false, `${id} stop walkable`);
  assert.ok(findPath(CAFE_SPAWN, stop, "shop", CAFE_OBSTACLES).length || id === "exit", `${id} reachable`);
}
for (const from of Object.values(CAFE_STOPS)) for (const to of Object.values(CAFE_STOPS))
  if (from !== to) assert.ok(findPath(from, to, "shop", CAFE_OBSTACLES).length, "all café targets connect");
assert.deepEqual(cafeNeedsAfter({hunger:80,energy:95,fun:4,social:0},{hunger:48,energy:18}), {hunger:100,energy:100,fun:4,social:0});
console.log("Café Teranga: menu, capped need gains, and four connected walkable targets passed.");
