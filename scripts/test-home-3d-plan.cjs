const fs = require("node:fs");
const assert = require("node:assert/strict");
const ts = require("typescript");
function load(name) {
  const module = { exports: {} };
  const code = ts.transpileModule(fs.readFileSync(`lib/${name}.ts`, "utf8"), { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText;
  new Function("module", "exports", "require", code)(module, module.exports, p => load(p.replace("./", "")));
  return module.exports;
}
const { home3DPlan, home3DBuiltIns, home3DDoors, home3DWallSegments, home3DBlocked, home3DCanMove, home3DPath, home3DFurnitureApproach } = load("home-3d-plan");
const entry = { x: 5, y: 8 };
const tiers = ["Chambre de bonne", "Chambre en colocation", "Studio", "Appartement", "Villa", "Manoir"];
for (const tier of tiers) {
  const rooms = home3DPlan(tier, tier === "Manoir" ? 3 : 0);
  assert.equal(rooms.length, 4, `${tier}: all four single-floor sections`);
  assert.equal(rooms.reduce((area, r) => area + r.w * r.d, 0), 100, "compact original 10x10 floor");
  assert.ok(rooms.every(r => r.x >= 0 && r.y >= 0 && r.x + r.w <= 10 && r.y + r.d <= 10));
  const kitchen = rooms.find(r => r.name === "Cuisine à aménager");
  assert.ok(kitchen);
  assert.ok(home3DBuiltIns(rooms).every(i => !(i.x >= kitchen.x && i.y < kitchen.y + kitchen.d)), "future kitchen stays unfurnished");
  assert.equal(home3DBuiltIns(rooms), home3DBuiltIns(rooms), "stable built-in references");
  assert.equal(home3DWallSegments(rooms), home3DWallSegments(rooms), "stable wall references");
  assert.equal(home3DBlocked(2, 2, rooms), true, "fixed bed stays solid");
  assert.equal(home3DBlocked(1, 8, rooms), true, "fixed shower stays solid");
  assert.equal(home3DBlocked(8, 2, rooms), false, "legacy fridge space is empty");
  const destinations = [{ x: 3, y: 2 }, { x: 3, y: 8 }, { x: 6, y: 2 }, { x: 7, y: 6 }, { x: 6, y: 8 }];
  for (const destination of destinations) {
    const path = home3DPath(entry, destination, rooms);
    assert.deepEqual(path.at(-1), destination, `${tier}: action/room ${JSON.stringify(destination)} reachable`);
    let previous = entry;
    for (const point of path) {
      assert.ok(home3DCanMove(previous, point, rooms), "each BFS edge clears full walls with 0.3m actor radius");
      previous = point;
    }
    assert.deepEqual(home3DPath(destination, entry, rooms).at(-1), entry, "can return to entry");
  }
  assert.equal(home3DCanMove({ x: 4, y: 4 }, { x: 5, y: 4 }, rooms), false, "thin wall blocks swept movement despite clear endpoints");
  assert.equal(home3DCanMove({ x: 3, y: 5 }, { x: 3, y: 6 }, rooms), false, "bedroom/bathroom privacy wall is physical");
  assert.equal(home3DCanMove({ x: 6, y: 5 }, { x: 6, y: 6 }, rooms), true, "living/kitchen opening passes actor");
  assert.equal(home3DCanMove({ x: 4, y: 2 }, { x: 5, y: 2 }, rooms), true, "bedroom doorway passes actor");
  assert.equal(home3DCanMove({ x: 4, y: 8 }, { x: 5, y: 8 }, rooms), true, "bathroom doorway passes actor");
  for (const door of home3DDoors(rooms).filter(d => d.id !== "entry-door")) {
    assert.equal(home3DBlocked(door.x + door.w / 2, door.y + door.d / 2, rooms), false, "door centres are clear");
  }
  assert.equal(home3DBlocked(4.5, 3, rooms), true, "wall remains blocked between openings");
  assert.equal(home3DBlocked(6, 5.2, rooms), false, "door has headroom in plan");
  assert.equal(home3DBlocked(6.7, 5.5, rooms), true, "actor shoulder cannot clip doorway jamb");
  assert.equal(home3DBlocked(10, 8, rooms), true, "outside blocked");
  assert.equal(home3DBlocked(0.1, 5, rooms), true, "actor radius stays inside outer wall");
}
const rooms = home3DPlan("Studio");
assert.equal(home3DCanMove(entry, { x: NaN, y: 8 }, rooms), false, "invalid movement coordinates cannot bypass collision");
const fractionalStart = { x: 5.15, y: 8.1 };
assert.deepEqual(home3DPath(fractionalStart, { x: 3, y: 2 }, rooms)[0], entry, "fractional starts first reach their safe snapped node before turning");
const obstruction = { x: 4.5, y: 7, w: 1, d: 2 };
assert.equal(home3DPath(entry, { x: 3, y: 8 }, rooms, [obstruction]).length, 0, "furniture closing the only bathroom doorway prevents routing through it");
for (const item of home3DBuiltIns(rooms).filter(i => i.kind !== "vanity")) {
  const approach = home3DFurnitureApproach(entry, item, rooms, []);
  assert.ok(approach, "salon furniture has a reachable standing side");
  assert.equal(home3DBlocked(approach.stand.x, approach.stand.y, rooms), false);
}
const { home3DPlacementError, home3DSavedLayout } = load("home-3d-furnishing");
const plant = { id: "iso-plant", x: 3, y: 4, rotation: 0 };
assert.equal(home3DPlacementError([], plant, rooms), null, "small original placement is retained");
assert.ok(home3DPlacementError([], { ...plant, x: 7, y: 2 }, rooms), "kitchen stays empty");
assert.ok(home3DPlacementError([], { id: "iso-sofa", x: 7, y: 4, rotation: 0 }, rooms), "legacy sofa crossing wall is rejected");
assert.ok(home3DPlacementError([], { ...plant, x: 4, y: 8 }, rooms), "bathroom doorway cannot be furnished");
assert.ok(home3DPlacementError([], { ...plant, x: 1, y: 1 }, rooms), "fixed bed footprint remains reserved");
const original = [plant, { id: "iso-lamp", x: 7, y: 2, rotation: 0 }, { id: "iso-sofa", x: 7, y: 4, rotation: 0 }];
const snapshot = JSON.stringify(original);
const migrated = home3DSavedLayout(original, rooms);
assert.equal(JSON.stringify(original), snapshot, "preview migration never mutates saved data");
assert.deepEqual(migrated.find(p => p.id === plant.id), plant, "valid original coordinates preserved");
assert.ok(migrated.some(p => p.id === "iso-lamp"), "small displaced kitchen piece relocated");
assert.ok(!migrated.some(p => p.id === "iso-sofa"), "oversized duplicate sofa remains in inventory reserve");
for (const item of migrated) assert.equal(home3DPlacementError(migrated, item, rooms), null, "all migrated items obey new plan and preserve action paths");
console.log("Passed: compact four-room plans in every tier, empty kitchen, physical partitions, actor clearance, doorway reachability, furniture approaches and nonmutating layout migration.");
