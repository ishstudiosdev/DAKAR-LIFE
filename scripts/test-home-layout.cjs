const fs = require("node:fs"),
  ts = require("typescript"),
  assert = require("node:assert/strict");
function load(name) {
  const module = { exports: {} };
  const code = ts.transpileModule(fs.readFileSync(`lib/${name}.ts`, "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS },
  }).outputText;
  new Function("module", "exports", "require", code)(
    module,
    module.exports,
    (p) => load(p.replace("./", "")),
  );
  return module.exports;
}
const { placementError, footprint, savedLayout, furnitureApproach } =
  load("home-layout");
const sofa = { id: "iso-sofa", x: 7, y: 4, rotation: 0 };
assert.equal(placementError([], sofa), null);
assert.deepEqual(footprint({ ...sofa, rotation: 1 }), {
  x: 7,
  y: 4,
  w: 3,
  d: 2,
});
assert.ok(placementError([], { ...sofa, x: 9 }), "outside rejected");
assert.ok(
  placementError([], { ...sofa, x: 0, y: 0 }),
  "bed collision rejected",
);
assert.ok(
  placementError([], { ...sofa, x: 5, y: 6 }),
  "player collision rejected",
);
assert.ok(placementError([], { ...sofa, x: 3, y: 1 }), "bed access protected");
assert.ok(
  placementError([sofa], { id: "iso-plant", x: 7, y: 5, rotation: 0 }),
  "overlap rejected",
);
assert.equal(
  placementError([sofa], { ...sofa, rotation: 1 }),
  null,
  "moving item ignores its old footprint",
);
assert.deepEqual(
  savedLayout(undefined, ["iso-sofa"]),
  [sofa],
  "old sofa migrates",
);
assert.deepEqual(savedLayout([], ["iso-sofa"]), [], "stored sofa stays stored");
assert.deepEqual(savedLayout([sofa], []), [], "unowned furniture ignored");
assert.deepEqual(
  savedLayout(
    [sofa, sofa, { id: "bogus", x: 1, y: 1, rotation: 0 }],
    ["iso-sofa", "bogus"],
  ),
  [sofa],
);
assert.deepEqual(
  savedLayout(JSON.parse(JSON.stringify([sofa])), ["iso-sofa"]),
  [sofa],
  "save round trip",
);
const { findPath } = load("isometric-world");
const path = findPath({ x: 5, y: 6 }, { x: 9, y: 8 }, true, [footprint(sofa)]);
assert.ok(path.length);
assert.ok(path.every((p) => !(p.x >= 7 && p.x < 9 && p.y >= 4 && p.y < 7)));
console.log(
  "Passed: furniture rotation, collisions, access protection, save round trip, legacy migration, ownership, dynamic walking.",
);
for (let rotation = 0; rotation < 4; rotation++) {
  const item = { ...sofa, rotation };
  const route = furnitureApproach([item], item, { x: 5, y: 6 });
  assert.ok(route, "rotated sofa has reachable approach");
  assert.ok(route.path.length);
  assert.deepEqual(route.path.at(-1), route.stand);
  const rect = footprint(item);
  assert.ok(
    route.path.every(
      (p) =>
        !(
          p.x >= rect.x &&
          p.x < rect.x + rect.w &&
          p.y >= rect.y &&
          p.y < rect.y + rect.d
        ),
    ),
  );
  assert.equal(
    furnitureApproach([item], item, route.stand).path.length,
    0,
    "already at furniture starts immediately",
  );
}
const enclosed = { id: "iso-lamp", x: 8, y: 1, rotation: 0 };
assert.equal(
  furnitureApproach([enclosed], enclosed, { x: 5, y: 6 }),
  null,
  "inaccessible fixture returns no route",
);
for (const id of ["iso-table", "iso-lamp"]) {
  const item = { id, x: 7, y: 7, rotation: 0 };
  assert.ok(
    furnitureApproach([sofa, item], item, { x: 5, y: 6 }),
    "table and lamp routes around sofa",
  );
}
console.log(
  "Passed: furniture approaches, all sofa rotations, no walking through furniture, already-arrived actions, inaccessible furniture.",
);
