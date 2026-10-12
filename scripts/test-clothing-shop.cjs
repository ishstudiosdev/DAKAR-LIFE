const fs = require('node:fs');
const ts = require('typescript');
const assert = require('node:assert/strict');
const mod = { exports: {} };
new Function('exports', 'module', ts.transpileModule(fs.readFileSync('lib/clothing-shop.ts', 'utf8'), {compilerOptions: {module: ts.ModuleKind.CommonJS}}).outputText)(mod.exports, mod);
const { CLOTHING, clothingQuote } = mod.exports;
assert.equal(new Set(CLOTHING.map(p => p.id)).size, CLOTHING.length);
for (const item of CLOTHING) {
  assert.equal(clothingQuote(item.id, [], item.price - 1).ok, false);
  const purchase = clothingQuote(item.id, [], item.price);
  assert.equal(purchase.ok, true);
  assert.equal(purchase.cost, item.price);
  const owned = clothingQuote(item.id, [item.id], 0);
  assert.equal(owned.ok, true);
  assert.equal(owned.cost, 0);
  assert.equal(owned.owned, true);
  assert.equal(clothingQuote(item.id, [], NaN).ok, false);
}
assert.equal(clothingQuote('unknown', [], 100000).ok, false);
// Legacy purchases remain valid, with no second charge.
for (let i = 0; i < 3; i++) assert.equal(clothingQuote(`iso-outfit-${i}`, [`iso-outfit-${i}`], 0).cost, 0);
console.log('Clothing shop: catalogue, affordability, ownership, and legacy purchases passed.');
