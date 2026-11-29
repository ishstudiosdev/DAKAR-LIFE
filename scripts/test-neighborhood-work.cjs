const assert = require('node:assert/strict');
const { counterOffers, counterAction, relationship, currentStep, SHIFT_BREAK_MS } =
  require('./load-ts.cjs')('lib/neighborhood-work.ts');
const market = 'sandaga-market', cafe = 'cafe';
let player = { balance: 10000, xp: 0, energy: 90, hunger: 90, hygiene: 90, fun: 90, social: 50 };
let now = 1000;
const serial = () => player.neighborhoodWork?.serial ?? 0;
function apply(at, action) {
  const patch = counterAction(player, at, action, now);
  player = JSON.parse(JSON.stringify({ ...player, ...patch }));
  return patch;
}
const accept = (at, job) => apply(at, { type: 'accept', job, serial: serial() });
const answer = (at, step, choice) => apply(at, { type: 'answer', step, choice, serial: serial() });

assert.equal(relationship(player, market).trust, 0);
assert.deepEqual(counterOffers(player, cafe), ['coffee']);
apply(market, { type: 'ask' });
assert.deepEqual(apply(market, { type: 'ask' }), {});
assert.equal(relationship(player, market).trust, 0);
player.firstDay = { sandaga: { phase: 'done' } };
player.starterTrip = { stage: 'paid' };
assert.equal(relationship(player, market).trust, 1);
assert.equal(relationship(player, cafe).trust, 1);
assert.deepEqual(accept(cafe, 'catering'), {});
assert.deepEqual(counterAction({ ...player, energy: 1 }, market, { type: 'accept', serial: serial(), job: 'lunch' }, now), {});
accept(market, 'lunch');
apply(market, { type: 'cancel', serial: serial() });
assert.equal(currentStep(player), undefined);
assert.equal(player.balance, 10000);
const oldSerial = serial();
accept(market, 'lunch');
assert.deepEqual(apply(market, { type: 'accept', serial: oldSerial, job: 'lunch' }), {});
assert.deepEqual(accept(cafe, 'coffee'), {});
assert.deepEqual(answer(market, 0, 'Millet'), {});
assert.deepEqual(answer(cafe, 0, 'Onions'), {});
answer(market, 0, 'Onions');
assert.deepEqual(answer(market, 0, 'Onions'), {});
answer(market, 1, '2 kg');
assert.deepEqual(answer(market, 1, '2 kg'), {});
assert.deepEqual(counterOffers(player, market), ['drinks', 'bulk']);
assert.deepEqual(accept(market, 'bulk'), {});
assert.deepEqual(accept(cafe, 'catering'), {});
accept(cafe, 'coffee');
answer(cafe, 0, 'Unsweetened coffee');
answer(cafe, 1, 'Table three');
assert.deepEqual(counterOffers(player, cafe), ['takeaway', 'terrace', 'catering']);
assert.deepEqual(accept(cafe, 'catering'), {});
now += SHIFT_BREAK_MS;
accept(cafe, 'catering');
assert.equal(currentStep(player).at, market);
assert.deepEqual(answer(cafe, 0, 'Crate marked Café Teranga'), {});
answer(market, 0, 'Crate marked Café Teranga');
assert.equal(currentStep(player).at, cafe);
assert.equal(player.balance, 11650);
answer(cafe, 1, 'Twelve portions');
assert.deepEqual(answer(cafe, 1, 'Twelve portions'), {});
assert.equal(player.balance, 14850);
assert.equal(player.xp, 91);
for (const at of [market, cafe]) {
  assert.equal(relationship(player, at).trust, 3);
  assert.equal(relationship(player, at).last, 'catering');
}
assert.equal(relationship(player, market).asked, true);
console.log('Neighborhood work passed: legacy saves, rotation, trust, handoffs, cooldowns and single payouts.');
