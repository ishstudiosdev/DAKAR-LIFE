const fs = require('node:fs');
const ts = require('typescript');
const assert = require('node:assert/strict');
const vector = () => ({set(...args) { assert.ok(args.every(Number.isFinite)); }});
class Container {
  position = vector(); scale = vector(); pivot = vector(); children = [];
  addChild(...children) { this.children.push(...children); }
}
class Text extends Container { anchor = vector(); }
class Graphics extends Container {}
let calls = 0;
for (const method of ['clear','poly','moveTo','lineTo','quadraticCurveTo','closePath','ellipse','circle','roundRect','fill','stroke']) {
  Graphics.prototype[method] = function (...args) {
    for (const value of args.flat(Infinity)) {
      if (typeof value === 'number') assert.ok(Number.isFinite(value), method);
    }
    calls++;
    return this;
  };
}
const cache = new Map();
function load(path) {
  if (cache.has(path)) return cache.get(path);
  const mod = {exports:{}};
  const code = ts.transpileModule(fs.readFileSync(path, 'utf8'), {compilerOptions:{module:ts.ModuleKind.CommonJS, target:ts.ScriptTarget.ES2020}}).outputText;
  new Function('module','exports','require', code)(mod, mod.exports, name => {
    if (name === 'pixi.js') return {Container, Graphics, Text};
    return load(name.replace('@/', '').replace(/^\.\//, 'lib/') + '.ts');
  });
  cache.set(path, mod.exports);
  return mod.exports;
}
const {CharacterRig} = load('components/isometric/character-rig.ts');
let cases = 0;
for (const hairStyle of ['short','afro','braids','dreads','bald'])
  for (const outfit of ['streetwear','boubou','business','sport'])
    for (let angle = 0; angle < 4; angle++)
      for (const pose of ['idle','walk','sleep','eat','wash','sit','dine']) {
        const rig = new CharacterRig();
        for (const facing of [{x:0,y:1},{x:0,y:-1},{x:1,y:0},{x:-1,y:0}])
          rig.update({x:2,y:3}, angle, {hairStyle, outfit, accessory:'glasses'}, 'Test', 1.2, pose, true, facing);
        assert.equal(rig.children.length, 3, 'retained rig containers');
        cases++;
      }
console.log(`Passed: ${cases} character combinations, four facing directions each, finite art geometry (${calls} calls).`);
// Reuse a rig over many frames: one-shot geometry checks miss transition bugs.
for (const accessory of ['none','glasses','chain','cap','earrings']) {
  const rig = new CharacterRig();
  let time = 0;
  for (const pose of ['idle','walk','idle','sit','dine','walk','sleep','idle']) {
    for (let frame = 0; frame < 60; frame++) {
      time += 1 / 60;
      rig.update({x:2,y:3}, Math.floor(time) % 4, {accessory, outfit:'business'}, 'Test', time, pose, true, {x:1,y:0});
      assert.ok(rig.walkingBlend >= 0 && rig.walkingBlend <= 1);
      assert.ok(rig.seatedBlend >= 0 && rig.seatedBlend <= 1);
    }
  }
  assert.ok(rig.walkingBlend < 0.001, 'walking settles after stopping');
  assert.ok(rig.seatedBlend < 0.001, 'seated pose settles after standing');
}
console.log('Passed: continuous pose transitions and all five accessories.');
