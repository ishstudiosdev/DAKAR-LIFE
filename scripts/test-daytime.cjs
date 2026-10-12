const fs = require("node:fs"),
  ts = require("typescript"),
  assert = require("node:assert/strict");
const mod = { exports: {} };
const code = ts.transpileModule(fs.readFileSync("lib/daytime.ts", "utf8"), {
  compilerOptions: { module: ts.ModuleKind.CommonJS },
}).outputText;
new Function("module", "exports", code)(mod, mod.exports);
const { dayPhase, lighting } = mod.exports;

for (const [h, phase] of [
  [6, "morning"],
  [11.99, "morning"],
  [12, "afternoon"],
  [17.99, "afternoon"],
  [18, "evening"],
  [20.99, "evening"],
  [21, "night"],
  [3, "night"],
  [5.99, "night"],
])
  assert.equal(dayPhase(h), phase, `${h}h is ${phase}`);

assert.equal(lighting(13).tintAlpha < 0.05, true, "afternoon is bright, almost untinted");
assert.equal(lighting(14).lights, 0, "no street lights by day");
assert.equal(lighting(23).lights, 1, "street lights on at night");
assert.ok(lighting(2).tintAlpha > 0.4, "night is dark");
const rgb = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const [r, g, b] = rgb(lighting(19.5).tint);
assert.ok(r > g && g > b, "evening glow is orange");
const [nr, , nb] = rgb(lighting(1).tint);
assert.ok(nb > nr, "night tint is blue");
const [mr, mg, mb] = rgb(lighting(8).tint);
assert.ok(mr >= mg && mg > mb, "morning light is warm yellow");
// Light changes gradually: no jump between consecutive minutes.
for (let m = 0; m < 24 * 60; m++) {
  const a = lighting(m / 60),
    c = lighting((m + 1) / 60);
  assert.ok(Math.abs(a.tintAlpha - c.tintAlpha) < 0.02, `smooth tint at ${m} min`);
  assert.ok(Math.abs(a.lights - c.lights) < 0.05, `smooth lights at ${m} min`);
}
console.log("Passed: day phases, bright afternoon, warm morning, orange evening, blue night with lights, smooth transitions.");
