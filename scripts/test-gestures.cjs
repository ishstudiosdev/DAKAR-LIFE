const fs = require("node:fs");
const ts = require("typescript");
const assert = require("node:assert/strict");
// Minimal Pixi stand-ins, as in test-character-art.cjs.
const vector = () => ({ x: 0, y: 0, set(x, y = x) { assert.ok(Number.isFinite(x) && Number.isFinite(y)); this.x = x; this.y = y; } });
class Container {
  position = vector(); scale = vector(); pivot = vector(); children = []; rotation = 0;
  addChild(...children) { this.children.push(...children); }
}
class Text extends Container { anchor = vector(); }
class Graphics extends Container {}
for (const method of ["clear", "poly", "moveTo", "lineTo", "quadraticCurveTo", "closePath", "ellipse", "circle", "roundRect", "fill", "stroke"])
  Graphics.prototype[method] = function (...args) {
    for (const v of args.flat(Infinity)) if (typeof v === "number") assert.ok(Number.isFinite(v), method);
    return this;
  };
const cache = new Map();
function load(path) {
  if (cache.has(path)) return cache.get(path);
  const mod = { exports: {} };
  const code = ts.transpileModule(fs.readFileSync(path, "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
  }).outputText;
  new Function("module", "exports", "require", code)(mod, mod.exports, (name) => {
    if (name === "pixi.js") return { Container, Graphics, Text };
    return load(name.replace("@/", "").replace(/^\.\//, "lib/") + ".ts");
  });
  cache.set(path, mod.exports);
  return mod.exports;
}

// The shared body: a wave raises a hand beside the head; the phone brings
// both hands to the chest, drawn after (in front of) the torso.
const { characterBody } = load("lib/character-body.ts");
const points = (shapes) =>
  shapes.flatMap((s) => s.commands.filter((c) => c[0] !== "Z").map((c) => ({ x: c.at(-2), y: c.at(-1) })));
const base = { skin: "#9b5e3c", cloth: "#2d6a4f" };
const idle = points(characterBody(base));
const wave = points(characterBody({ ...base, gesture: "wave", gestureAmount: 1, wavePhase: 1 }));
assert.ok(Math.min(...idle.map((p) => p.y)) > 55, "at rest, no hand above the shoulders");
assert.ok(wave.some((p) => p.y < 50 && p.x > 65), "waving hand is up beside the head");
const phoneShapes = characterBody({ ...base, gesture: "phone", gestureAmount: 1 });
const lastTwo = points(phoneShapes.slice(-6));
assert.ok(lastTwo.some((p) => p.x > 40 && p.x < 60 && p.y > 88 && p.y < 104), "hands meet in front of the chest");
assert.deepEqual(characterBody(base), characterBody({ ...base, gesture: "none" }), "no gesture leaves the portrait unchanged");

// The rig: gestures ease in and out over frames and never break geometry.
const { CharacterRig } = load("components/isometric/character-rig.ts");
for (const gesture of ["wave", "phone"]) {
  for (const pose of ["idle", "walk", "sit"]) {
    const rig = new CharacterRig();
    const retained = [rig.figure, rig.body, rig.shadow, rig.caption];
    let time = 0;
    for (let i = 0; i < 40; i++) {
      time += 0.05;
      rig.update({ x: 2, y: 3 }, i % 4, { outfit: "boubou" }, "Test", time, pose, false, { x: 0, y: 1 }, gesture);
    }
    const blend = gesture === "wave" ? rig.waveBlend : rig.phoneBlend;
    assert.ok(blend > 0.95, `${gesture} eases in while ${pose}`);
    if (gesture === "phone") assert.ok(rig.headInk.position.y > rig.headInk.pivot.y, "head dips to look at the phone");
    for (let i = 0; i < 40; i++) {
      time += 0.05;
      rig.update({ x: 2, y: 3 }, 0, { outfit: "boubou" }, "Test", time, pose, false, { x: 0, y: 1 }, "none");
    }
    assert.ok((gesture === "wave" ? rig.waveBlend : rig.phoneBlend) < 0.01, `${gesture} settles away`);
    assert.deepEqual([rig.figure, rig.body, rig.shadow, rig.caption], retained, "gestures retain the scaled figure, body, shadow and caption");
    assert.deepEqual(rig.children, [rig.figure, rig.caption], "caption stays outside the scaled figure");
    assert.deepEqual(rig.figure.children, [rig.shadow, rig.luxuryInk, rig.body, rig.companionInk], "shadow, retained luxury layers and body share the world scale");
  }
}
// Sleeping characters never wave or check their phone.
const sleeper = new CharacterRig();
for (let i = 0, time = 0; i < 30; i++) {
  time += 0.05;
  sleeper.update({ x: 1, y: 1 }, 0, {}, "Zz", time, "sleep", false, { x: 0, y: 1 }, "phone");
}
assert.ok(sleeper.phoneBlend < 0.01, "no phone while asleep");
console.log("Passed: wave raises a hand, phone held at the chest with head dipped, gestures ease in/out on every pose, none while asleep.");
