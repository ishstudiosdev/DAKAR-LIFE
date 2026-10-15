const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const artDir = path.join(__dirname, "..", "public", "art");
const families = [
  "sandaga-market", "plateau-office", "almadies-villa", "centre-cafe",
  "yoff-fish-market", "grand-theatre", "sandaga-home",
  "plateau-residence", "yoff-compound", "almadies-home",
  "centre-townhouse", "theatre-residence",
  "sandaga-secondary", "plateau-secondary", "yoff-secondary",
  "almadies-secondary", "centre-secondary", "theatre-secondary",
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
assert.ok(totalBytes < 9_000_000, `city art exceeds 9 MB: ${totalBytes}`);
console.log(`Passed: ${families.length} four-angle building families, ${families.length * 4} valid WebP assets, ${(totalBytes / 1_000_000).toFixed(2)} MB total.`);
