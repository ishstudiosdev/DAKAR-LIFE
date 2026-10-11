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
const {
  spawnResidents,
  lookFor,
  rng,
  SKIN_TONES,
  HAIR_STYLES,
  OUTFITS,
} = load("residents");
const { NEIGHBORHOODS, WORLD_SIZE, blocked, outdoorObstacles } =
  load("isometric-world");

for (const hood of NEIGHBORHOODS) {
  const blockers = outdoorObstacles(hood.id, hood.id);
  const walkable = [];
  for (let x = 1; x < WORLD_SIZE - 1; x++)
    for (let y = 1; y < WORLD_SIZE - 1; y++)
      if (!blocked(x, y, false, blockers)) walkable.push({ x, y });
  for (let seed = 1; seed <= 50; seed++) {
    const crowd = spawnResidents(walkable, rng(seed));
    assert.ok(crowd.length >= 3 && crowd.length <= 5, "3 to 5 residents");
    assert.equal(
      new Set(crowd.map((r) => r.name)).size,
      crowd.length,
      "names are unique",
    );
    for (const r of crowd) {
      assert.equal(
        blocked(r.position.x, r.position.y, false, blockers),
        false,
        `${hood.id}: ${r.name} spawns on open ground`,
      );
      assert.ok(SKIN_TONES.includes(r.look.skinTone));
      assert.ok(HAIR_STYLES.includes(r.look.hairStyle));
      assert.ok(OUTFITS.includes(r.look.outfit));
    }
  }
}
assert.deepEqual(lookFor("Moussa"), lookFor("Moussa"), "shopkeepers keep their look");
assert.notDeepEqual(lookFor("Awa"), lookFor("Mbaye"), "shopkeepers differ");
console.log(
  "Passed: 3–5 residents per neighborhood, unique names, open-ground spawns, creation palettes, stable shopkeeper looks.",
);
