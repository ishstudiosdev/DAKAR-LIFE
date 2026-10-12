const fs = require("node:fs"), ts = require("typescript"), assert = require("node:assert/strict");
const cache = new Map();
function load(name) {
  if (cache.has(name)) return cache.get(name);
  const module = { exports: {} };
  cache.set(name, module.exports);
  const code = ts.transpileModule(fs.readFileSync(`lib/${name}.ts`, "utf8"), { compilerOptions: { module: ts.ModuleKind.CommonJS } }).outputText;
  new Function("module", "exports", "require", code)(module, module.exports, (path) => load(path.replace("./", "")));
  cache.set(name, module.exports); return module.exports;
}
const { SOCIAL_DISTANCE, sociallyClose, socialApproachPoints } = load("player-social");
const peer = { x: 10, y: 10 };
assert.equal(sociallyClose({ x: 10, y: 11 }, peer), true);
assert.equal(sociallyClose({ x: 10, y: 10 + SOCIAL_DISTANCE + 0.1 }, peer), false);
const west = socialApproachPoints({ x: 2, y: 10 }, peer);
assert.deepEqual(west[0], { x: 9, y: 10 });
assert.equal(new Set(west.map((point) => `${point.x},${point.y}`)).size, 4);
assert.ok(west.every((point) => Math.hypot(point.x - peer.x, point.y - peer.y) === 1));
console.log("Player social: proximity range and four nearest-first approach points passed.");
