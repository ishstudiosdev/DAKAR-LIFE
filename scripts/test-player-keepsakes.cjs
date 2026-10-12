const fs = require('node:fs'), ts = require('typescript'), assert = require('node:assert/strict');
const cache = new Map();
function load(name) {
  if (cache.has(name)) return cache.get(name);
  const m = {exports:{}};
  new Function('module','exports','require',ts.transpileModule(fs.readFileSync(`lib/${name}.ts`,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS}}).outputText)(m,m.exports,p=>load(p.replace('./','')));
  cache.set(name,m.exports); return m.exports;
}
const {playerKeepsakes} = load('player-keepsakes');
const creation = {location:'Centre Ville Park', outfit:'sport', outfitColor:'#123456'};
const first = playerKeepsakes({location:'Sandaga',outfit:'boubou'},creation);
assert.equal(first.neighborhood,'centre-ville');
assert.deepEqual(first.startingOutfit,{outfit:'sport',outfitColor:'#123456'});
assert.deepEqual(playerKeepsakes({...first,location:'Almadies'},creation),first);
assert.equal(playerKeepsakes({neighborhood:'sandaga'},creation).neighborhood,'sandaga');
assert.equal(playerKeepsakes({location:'Sandaga'},{}).neighborhood,'centre-ville');
console.log('Home migration and starting outfit persistence passed.');
