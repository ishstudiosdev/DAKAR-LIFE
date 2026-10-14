const fs = require('node:fs');
const ts = require('typescript');
const assert = require('node:assert/strict');
const { CLOTHING, clothingQuote } = require('./load-ts.cjs')('lib/clothing-shop.ts');
assert.ok(CLOTHING.length >= 32);
assert.ok(CLOTHING.some(item => item.price >= 100000));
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
const limited = CLOTHING.filter(p => p.editionSize);
assert.equal(limited.length, 18);
assert.equal(limited.reduce((n, p) => n + p.editionSize, 0), 1050);
for (const design of new Set(limited.map(p => p.design))) {
  const colors = limited.filter(p => p.design === design);
  assert.equal(colors.length, 3);
  assert.equal(new Set(colors.map(p => p.outfitColor)).size, 3);
  const white = colors.find(p => p.id.endsWith('-white'));
  assert.ok(colors.every(p => p.id === white.id || p.price < white.price));
}
for (const item of limited) {
  const stock = {[item.id]: {remaining: 0, editionSize: item.editionSize}};
  assert.equal(clothingQuote(item.id, [], 999999, stock).ok, false);
  assert.equal(clothingQuote(item.id, [item.id], 0, stock).cost, 0);
}
console.log('Passed: 18 editions, three distinct colors per design, white highest price, sold-out ownership.');
const {beginClothingPurchase, finishClothingPurchase, refundClothingPurchase} = require('./load-ts.cjs')('lib/clothing-purchase.ts');
const item = limited[0];
const player = {balance: 50000, inventory: [], outfit: 'streetwear', outfitColor: '#ca744a'};
const pending = beginClothingPurchase(player, item);
assert.equal(pending.balance, 35000);
assert.equal(beginClothingPurchase(pending, item).balance, 35000, 'retry never debits twice');
const restored = JSON.parse(JSON.stringify(pending));
const complete = finishClothingPurchase({...restored, balance: restored.balance + 1000}, item, 7);
assert.equal(complete.balance, 36000, 'other earnings preserved during purchase');
assert.equal(complete.inventory.filter(id => id === item.id).length, 1);
assert.equal(complete.clothingSerials[item.id], 7);
assert.equal(finishClothingPurchase(complete, item, 7).inventory.length, 1);
assert.equal(refundClothingPurchase(pending, item.id).balance, 50000);
assert.equal(refundClothingPurchase(refundClothingPurchase(pending, item.id), item.id).balance, 50000, 'refund once');
assert.throws(() => beginClothingPurchase({...player, balance: 0}, item));
assert.throws(() => beginClothingPurchase(pending, limited[1]));
assert.throws(() => finishClothingPurchase(player, item, 7));
assert.throws(() => finishClothingPurchase(pending, item, 999));
console.log('Passed: debit once, reload/retry recovery, serial ownership, balance preservation, refund once.');
