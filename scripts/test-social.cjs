const fs = require("node:fs"),
  ts = require("typescript"),
  assert = require("node:assert/strict");
const mod = { exports: {} };
const code = ts.transpileModule(fs.readFileSync("lib/social.ts", "utf8"), {
  compilerOptions: { module: ts.ModuleKind.CommonJS },
}).outputText;
new Function("module", "exports", code)(mod, mod.exports);
const { idleGesture, pickGreeting, coinCount, GREET_COOLDOWN } = mod.exports;

// Phone: out after 10 s still, away after 30 more, then the cycle repeats.
assert.equal(idleGesture(0), "none");
assert.equal(idleGesture(9.9), "none");
assert.equal(idleGesture(10), "phone");
assert.equal(idleGesture(39.9), "phone");
assert.equal(idleGesture(40), "none", "puts the phone away after 30 s");
assert.equal(idleGesture(50), "phone", "and picks it up again later");

// Greetings: nearest character within 3 tiles, not someone greeted recently.
const me = { x: 10, y: 10 };
const others = [
  { id: "far", position: { x: 14, y: 10 } },
  { id: "near", position: { x: 11, y: 11 } },
  { id: "nearer", position: { x: 10, y: 11 } },
];
const greeted = new Map();
assert.equal(pickGreeting(me, others, greeted, 100), "nearer");
greeted.set("nearer", 100);
assert.equal(pickGreeting(me, others, greeted, 101), "near", "skips who was just greeted");
greeted.set("near", 101);
assert.equal(pickGreeting(me, others, greeted, 102), null, "nobody else in reach");
assert.equal(
  pickGreeting(me, others, greeted, 100 + GREET_COOLDOWN),
  "nearer",
  "can greet again after the cooldown",
);
assert.equal(pickGreeting(me, [{ id: "edge", position: { x: 13, y: 10 } }], new Map(), 0), "edge", "3 tiles is in reach");

// Coins scale gently with the amount.
assert.equal(coinCount(0), 0);
assert.ok(coinCount(500) < coinCount(50000));
assert.ok(coinCount(1e12) <= 9);

console.log("Passed: phone after 10 s idle for 30 s, greetings within 3 tiles with cooldown, coin bursts scale with the amount.");
