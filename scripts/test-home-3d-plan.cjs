const fs = require("node:fs");
const assert = require("node:assert/strict");
const ts = require("typescript");

function load(name) {
  const module = { exports: {} };
  const code = ts.transpileModule(fs.readFileSync(`lib/${name}.ts`, "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS },
  }).outputText;
  new Function("module", "exports", "require", code)(module, module.exports, (p) => load(p.replace("./", "")));
  return module.exports;
}

const { home3DPlan, home3DBuiltIns, home3DBlocked, home3DPath, home3DFurnitureApproach } = load("home-3d-plan");
const tiers = ["Chambre de bonne", "Chambre en colocation", "Studio", "Appartement", "Villa"];
const expectedRooms = [1, 2, 3, 4, 5];
tiers.forEach((tier, index) => {
  const rooms = home3DPlan(tier);
  assert.equal(rooms.length, expectedRooms[index], `${tier} has the intended room count`);
  const builtIns = home3DBuiltIns(rooms);
  assert.equal(builtIns.length, index, `${tier} furnishes each unlocked wing`);
  assert.equal(home3DBuiltIns(rooms), builtIns, "built-in footprints are cached for movement checks");
  for (const item of builtIns) {
    assert.ok(rooms.slice(1).some((room) => item.x >= room.x && item.y >= room.y && item.x + item.w <= room.x + room.w && item.y + item.d <= room.y + room.d), `${tier} built-in fits its wing`);
    assert.equal(home3DBlocked(item.x, item.y, rooms), true, `${tier} built-in blocks walking through it`);
  }
  assert.equal(home3DBlocked(2, 2, rooms), true, "fixed bed stays blocked");
  assert.equal(home3DBlocked(5, 8, rooms), false, "core stays walkable");
  assert.deepEqual(home3DPath({ x: 5, y: 8 }, { x: 6, y: 2 }, rooms).at(-1), { x: 6, y: 2 }, "fixed action remains reachable");
  for (const room of rooms.slice(1)) {
    const destination = { x: room.x + Math.floor(room.w / 2), y: room.y + Math.floor(room.d / 2) };
    assert.ok(home3DPath({ x: 5, y: 8 }, destination, rooms).length, `${tier} reaches ${room.name}`);
    assert.ok(home3DPath(destination, { x: 5, y: 8 }, rooms).length, `${tier} can return from ${room.name}`);
  }
});
const villa = home3DPlan("Villa");
assert.equal(home3DBlocked(15, 14, villa), true, "outside is blocked");
assert.equal(home3DBlocked(7, 5, villa, [{ x: 7, y: 5, w: 2, d: 1 }]), true, "saved furniture remains solid");
assert.equal(home3DPlan("Chambre de bonne", 2).length, 5, "mansion unlocks full plan");
const sofa = { x: 7, y: 4, w: 2, d: 3 };
const blockedRight = { x: 9, y: 4, w: 1, d: 3 };
const approach = home3DFurnitureApproach({ x: 5, y: 8 }, sofa, villa, [sofa, blockedRight]);
assert.ok(approach, "placed furniture remains usable when one side is blocked");
assert.notEqual(approach.stand.x, 9, "chooses another side instead of the blocked right edge");
assert.deepEqual(approach.path.at(-1), approach.stand, "route reaches the chosen furniture side");
console.log("Passed: tiered 3D home plans, wing reachability, core action access, bounds and furniture collision.");
