const fs = require("node:fs");
const ts = require("typescript");
const assert = require("node:assert/strict");
let primitives = 0;
class Graphics {
  constructor() {
    this.zIndex = 0;
  }
}
for (const method of [
  "poly",
  "moveTo",
  "lineTo",
  "ellipse",
  "circle",
  "roundRect",
  "fill",
  "stroke",
]) {
  Graphics.prototype[method] = function (...args) {
    for (const value of args.flat(Infinity)) {
      if (typeof value === "number")
        assert.ok(
          Number.isFinite(value),
          `${method} requires finite coordinates`,
        );
    }
    primitives++;
    return this;
  };
}
const cache = new Map();
function load(path) {
  if (cache.has(path)) return cache.get(path);
  const module = { exports: {} };
  const code = ts.transpileModule(fs.readFileSync(path, "utf8"), {
    compilerOptions: { module: ts.ModuleKind.CommonJS },
  }).outputText;
  new Function("module", "exports", "require", code)(
    module,
    module.exports,
    (name) => {
      if (name === "pixi.js") return { Graphics };
      return load(
        name.startsWith("@/lib/")
          ? name.replace("@/", "") + ".ts"
          : "lib/" + name.replace("./", "") + ".ts",
      );
    },
  );
  cache.set(path, module.exports);
  return module.exports;
}
const art = load("components/isometric/home-art.ts");
const { HOME_THEMES, SHOWROOM_THEME } = load("lib/home-theme.ts");
const { homes } = load("lib/data.ts");
for (const h of homes)
  assert.ok(HOME_THEMES[h.name], `${h.name} has an interior theme`);
const themes = [...Object.values(HOME_THEMES), SHOWROOM_THEME];
const view = {
  sky: ["#a2c9c3", "#cfe3dc"],
  sea: true,
  buildings: ["#dc906e", "#4fa9d8", "#e6bc80"],
  ground: "#e5d2af",
  palms: true,
};
for (let angle = 0; angle < 4; angle++) {
  const layer = {
    children: [],
    addChild(child) {
      this.children.push(child);
      return child;
    },
  };
  for (const theme of themes) {
    art.roomFloorArt(layer, angle, theme);
    for (const wall of [
      { x: 0, y: 0, w: 10, d: 0.15 },
      { x: 0, y: 0, w: 0.15, d: 10 },
      { x: 0, y: 9.85, w: 10, d: 0.15 },
      { x: 9.85, y: 0, w: 0.15, d: 10 },
    ])
      art.wallArt(layer, angle, wall, theme, view);
    for (const front of [true, false]) {
      const door = art.doorArt(layer, angle, theme, front);
      assert.equal(door.alpha, front ? 0.55 : 1, "a cut-away door is faded");
    }
  }
  art.bedLinen(layer, angle);
  const linen = layer.children.at(-1);
  const {project} = load("lib/isometric-world.ts");
  for(const p of [{x:1.4,y:2},{x:1.4,y:2.4},{x:1.4,y:.61}])
    assert.ok(linen.zIndex > project(p,angle).y,"linen clears mattress and headboard sort centers in every view");
  for (let rotation = 0; rotation < 4; rotation++) {
    art.sofaTextiles(layer, angle, { id: "iso-sofa", x: 7, y: 4, rotation });
    art.tableFinish(layer, angle, { id: "iso-table", x: 7, y: 7, rotation });
  }
  art.contactShadow(layer, angle, { x: 7, y: 4, w: 2, d: 3 });
  assert.ok(layer.children.length > 10, "art is retained in containers");
  assert.ok(layer.children.every((child) => Number.isFinite(child.zIndex)));
}
// Per room build (one theme), not the sum over every theme tested here.
assert.ok(primitives / themes.length < 20000, "bounded static geometry budget");
console.log(
  `Passed: home art geometry across four camera angles and furniture rotations (${primitives} drawing calls, no non-finite coordinates).`,
);
