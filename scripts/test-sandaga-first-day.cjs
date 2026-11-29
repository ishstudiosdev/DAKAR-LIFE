const assert = require('node:assert/strict');
const load = require('./load-ts.cjs');
const { newFirstDay } = load('lib/first-day.ts');
const { progressSandaga, sandagaPhase, ORDER_PAY } = load('lib/sandaga-first-day.ts');
const { furnitureQuote } = load('lib/furniture-shop.ts');
const { venue, venueForPlace, venuePath } = load('lib/venues.ts');

const market = venue(venueForPlace('sandaga-market'));
assert.equal(market.sellerName, 'Fatou');
const counter = market.stops[market.sellerTarget];
assert.deepEqual(venuePath(market, market.spawn, counter).at(-1), counter);

for (const choice of ['iso-plant', 'iso-lamp', 'save']) {
  let player = { firstDay: newFirstDay(), balance: 0, inventory: [] };
  // Round-trip the same player payload that the game provider saves after each action.
  function act(type, item) {
    player = JSON.parse(JSON.stringify({ ...player, ...progressSandaga(player, { type, item }) }));
  }
  assert.equal(sandagaPhase(player.firstDay), 'home');
  act('leave');
  assert.equal(sandagaPhase(player.firstDay), 'market');
  act('accept');
  act('pack', 'rice');
  act('deliver');
  assert.equal(player.balance, 0);
  assert.deepEqual(player.firstDay.sandaga.basket, ['rice']);
  act('pack', 'onions');
  act('pack', 'mangoes');
  act('deliver');
  assert.equal(player.balance, 0);
  act('pack', 'mangoes');
  act('deliver');
  act('deliver');
  assert.equal(player.balance, ORDER_PAY);
  assert.equal(player.firstDay.earned, ORDER_PAY);
  act('arrive');
  assert.equal(sandagaPhase(player.firstDay), 'purchase');
  if (choice !== 'save') {
    for (const invalid of [{ balance: 0 }, { inventory: [choice] }])
      assert.deepEqual(progressSandaga({ ...player, ...invalid }, { type: 'choose', item: choice }), {});
  }
  const remaining = choice === 'save' ? ORDER_PAY : furnitureQuote(choice, [], ORDER_PAY).balanceAfter;
  act('choose', choice);
  act('choose', choice);
  assert.equal(sandagaPhase(player.firstDay), 'return');
  assert.equal(player.balance, remaining);
  assert.deepEqual(player.inventory, choice === 'save' ? [] : [choice]);
  act('arrive');
  act('leave');
  assert.equal(player.firstDay.finished, true);
  assert.equal(sandagaPhase(player.firstDay), 'done');
  assert.equal(player.firstDay.sandaga.choice, choice);
}
for (const day of [undefined, { ...newFirstDay(), introSeen: true }, { ...newFirstDay(), finished: true }])
  assert.equal(sandagaPhase(day), undefined);
console.log('Sandaga counter, order, payout, purchases, save round-trips and legacy saves passed.');
