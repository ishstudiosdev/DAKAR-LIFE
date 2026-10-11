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
  SHOP_SPAWN,
  SHOP_STOPS,
  SHOP_OBSTACLES,
  SHOP_DISPLAYS,
  furnitureQuote,
} = load("furniture-shop");
const {
  findPath,
  blocked,
  project,
  unproject,
  entrance,
  findPlace,
  homePlace,
  outdoorObstacles,
} = load("isometric-world");
const { DECOR, savedLayout } = load("home-layout");
for (const [id, stand] of Object.entries(SHOP_STOPS)) {
  assert.equal(
    blocked(stand.x, stand.y, "shop", SHOP_OBSTACLES),
    false,
    `${id} approach is walkable`,
  );
  const route = findPath(SHOP_SPAWN, stand, "shop", SHOP_OBSTACLES);
  assert.ok(route.length, `${id} reachable from entrance`);
  for (const p of route)
    assert.equal(blocked(p.x, p.y, "shop", SHOP_OBSTACLES), false);
  for (const other of Object.values(SHOP_STOPS)) {
    if (other === stand) continue;
    assert.ok(
      findPath(stand, other, "shop", SHOP_OBSTACLES).length,
      "every display connects to every other display and exit",
    );
  }
  for (let angle = 0; angle < 4; angle++)
    assert.deepEqual(unproject(project(stand, angle), angle), stand);
}
assert.equal(blocked(-1, 5, "shop", SHOP_OBSTACLES), true);
assert.equal(blocked(10, 5, "shop", SHOP_OBSTACLES), true);
assert.equal(
  blocked(5, 1, "shop", SHOP_OBSTACLES),
  true,
  "counter blocks walking",
);
for (const item of SHOP_DISPLAYS)
  assert.equal(blocked(item.x, item.y, "shop", SHOP_OBSTACLES), true);
{
  const { place, hood } = findPlace("furniture");
  assert.ok(
    findPath(
      entrance(place),
      entrance(homePlace(hood)),
      false,
      outdoorObstacles(hood, hood),
    ).length,
    "storefront reconnects to a home in the same neighborhood",
  );
}
for (const item of DECOR) {
  const quote = furnitureQuote(item.id, [], item.price);
  assert.equal(quote.ok, true);
  assert.equal(quote.balanceAfter, 0);
  assert.equal(
    furnitureQuote(item.id, [], item.price - 1).ok,
    false,
    "insufficient balance rejected",
  );
  assert.equal(
    furnitureQuote(item.id, [item.id], 100000).ok,
    false,
    "duplicate rejected",
  );
  assert.equal(furnitureQuote(item.id, [], NaN).ok, false);
  const saved = JSON.parse(
    JSON.stringify({
      inventory: [item.id],
      homeLayout: [],
      balance: quote.balanceAfter,
    }),
  );
  assert.deepEqual(
    savedLayout(saved.homeLayout, saved.inventory),
    [],
    "purchase stays in reserve",
  );
}
assert.equal(furnitureQuote("unknown", [], 100000).ok, false);
console.log(
  "Passed: showroom collisions, all display/counter/exit routes, four camera projections, return-home route, quotes, duplicates, insufficient funds and stored purchases.",
);
