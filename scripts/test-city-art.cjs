const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const ts = require("typescript");

const artDir = path.join(__dirname, "..", "public", "art");
const families = [
  "sandaga-market", "plateau-office", "almadies-villa", "centre-cafe",
  "yoff-fish-market", "grand-theatre", "sandaga-home",
  "plateau-residence", "yoff-compound", "almadies-home",
  "centre-townhouse", "theatre-residence",
  "sandaga-secondary", "plateau-secondary", "yoff-secondary",
  "almadies-secondary", "centre-secondary", "theatre-secondary",
  "centre-balcony", "centre-courtyard", "sandaga-terrace", "sandaga-brick",
  "plateau-glass", "plateau-bureau", "almadies-terrace", "almadies-courtyard",
  "yoff-courtyard", "yoff-lodge", "theatre-arcade", "theatre-brise",
  "wave", "salon", "fashion", "palais", "furniture", "arene-yoff", "dibiterie",
];
let totalBytes = 0;
for (const family of families) {
  for (const suffix of ["v1", "angle1", "angle2", "angle3"]) {
    const file = path.join(artDir, `${family}-${suffix}.webp`);
    assert.ok(fs.existsSync(file), `missing ${family} ${suffix}`);
    const bytes = fs.readFileSync(file);
    assert.ok(bytes.length > 10_000, `suspiciously small ${file}`);
    assert.equal(bytes.toString("ascii", 0, 4), "RIFF", `${file} RIFF`);
    assert.equal(bytes.toString("ascii", 8, 12), "WEBP", `${file} WebP`);
    totalBytes += bytes.length;
  }
}
const streetFiles = ["palm", "baobab", "shade", "mango-table", "fabric-table", "produce-table", "spice-table", "street-kiosk"];
for (const name of streetFiles) {
  const file = path.join(artDir, `${name}-v1.webp`);
  assert.ok(fs.existsSync(file), `missing street art: ${name}`);
  totalBytes += fs.statSync(file).size;
}
assert.ok(totalBytes < 13_000_000, `city art exceeds 13 MB: ${totalBytes}`);
const originals = fs.readdirSync(artDir).filter((name) => name.endsWith(".webp"));
let mobileBytes = 0;
for (const name of originals) {
  const file = path.join(artDir, "mobile", name);
  assert.ok(fs.existsSync(file), `missing mobile art: ${name}`);
  const bytes = fs.readFileSync(file);
  assert.equal(bytes.toString("ascii", 0, 4), "RIFF", `${file} RIFF`);
  assert.equal(bytes.toString("ascii", 8, 12), "WEBP", `${file} WebP`);
  mobileBytes += bytes.length;
}
assert.ok(mobileBytes < 4_000_000, `mobile city art exceeds 4 MB: ${mobileBytes}`);

function loadTs(file, dependencies = {}) {
  const source = fs.readFileSync(path.join(__dirname, "..", file), "utf8");
  const compiled = ts.transpileModule(source, {
    compilerOptions: { module: ts.ModuleKind.CommonJS },
  }).outputText;
  const module = { exports: {} };
  new Function("module", "exports", "require", compiled)(
    module, module.exports,
    (id) => dependencies[id] ?? require(id),
  );
  return module.exports;
}
const world = loadTs("lib/isometric-world.ts");
const plan = loadTs("lib/city-art-plan.ts", { "./isometric-world": world });
for (const district of world.DISTRICTS) {
  for (const item of [...district.props.filter(p => p.kind === "block" || p.kind === "tower"), ...district.places.filter(p => p.kind !== "activity")]) {
    const flooded = [];
    for(let x=item.x;x<item.x+item.w;x++) for(let y=item.y;y<item.y+item.d;y++) {
      if(world.isWater(x,y)) flooded.push(`${x},${y}`);
    }
    assert.equal(flooded.length, 0,
      `${district.id} ${item.id ?? item.kind} ${item.x},${item.y} crosses the coastline: ${flooded.join(" ")}`);
  }
}
let expectedInfill = 0;
for (const district of world.DISTRICTS) {
  const blocks = district.props.filter((p) => p.kind === "block");
  const primary = blocks.filter((p) => p.w >= 4 && p.d >= 4)
    .sort((a,b) => Math.hypot(a.x-district.spawn.x,a.y-district.spawn.y) -
                   Math.hypot(b.x-district.spawn.x,b.y-district.spawn.y))[0];
  assert.ok(primary, `${district.id} primary art lot`);
  assert.ok(blocks.some((p) => plan.footprintKey(p) === plan.SECONDARY_ART_LOTS[district.id]),
    `${district.id} secondary art lot`);
  for (const prop of district.props.filter((p) => p.kind === "block" || p.kind === "tower")) {
    const key = plan.footprintKey(prop);
    if (key === plan.footprintKey(primary) || key === plan.SECONDARY_ART_LOTS[district.id]) continue;
    expectedInfill++;
    assert.ok(plan.INFILL_ART_LOTS.has(key), `missing art assignment for ${district.id} ${key}`);
    assert.ok(plan.INFILL_FAMILIES[district.id].includes(plan.INFILL_ART_LOTS.get(key)),
      `wrong art family for ${district.id} ${key}`);
  }
}
assert.equal(plan.INFILL_ART_LOTS.size, expectedInfill, "one assignment per remaining building");
console.log(`Passed: ${families.length} four-angle building families, ${families.length * 4} valid WebP assets, ${(totalBytes / 1_000_000).toFixed(2)} MB total.`);
console.log(`Passed: ${originals.length} mobile variants, ${(mobileBytes / 1_000_000).toFixed(2)} MB total.`);
console.log(`Passed: ${expectedInfill} remaining block/tower lots have district-specific art assignments.`);
