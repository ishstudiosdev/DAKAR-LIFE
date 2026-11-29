const assert = require('node:assert/strict');
const load = require('./load-ts.cjs');
const { LUXURY, luxuryItem, prestigePrice, CREDIT_PACKS } = load('lib/luxury.ts');
const { applyProgression, newProgression, purchasePack } = load('lib/progression.ts');
const { CHALLENGES, challengeRewards, challengePrompts, challengeDuration } = load('lib/cultural-challenges.ts');
const sandaga = CHALLENGES.find(c => c.id === 'sandaga-market');
const palace = luxuryItem('mansion-almadies');
assert.equal(challengeRewards(sandaga, 2, 800).mastery, 8);
for (const item of LUXURY) {
  assert.deepEqual(prestigePrice(item, 0), { mastery: 0, credits: item.credits });
  assert.equal(prestigePrice(item, item.mastery).credits, 0);
  let previous = item.credits;
  for (let m = 1; m <= item.mastery; m++) {
    const { credits } = prestigePrice(item, m);
    assert.ok(credits <= previous && (credits > 0 || m === item.mastery));
    previous = credits;
  }
}
let now = 100000, nonce = 0;
function act(state, cmd) {
  return applyProgression(state, cmd, now, () => 'test-' + ++nonce, () => 52);
}
function work(state) {
  for (const care of ['energy', 'hunger', 'hygiene']) {
    if (state.needs[care] < 35) {
      now += 9000;
      act(state, { action: 'care', care });
    }
  }
  now += 9000;
  act(state, { action: 'start', challengeId: sandaga.id, difficulty: 2 });
  const run = state.run;
  const inputs = challengePrompts(run.seed, 2).map(p => ({ at: p.at, lane: p.lane }));
  now += challengeDuration(2);
  act(state, { action: 'finish', runId: run.id, inputs });
}
const free = newProgression(now), accelerated = newProgression(now);
let freeRuns = 0, mixedRuns = 0;
while (free.mastery < palace.mastery && freeRuns < 100) { work(free); freeRuns++; }
act(free, { action: 'buy', itemId: palace.id, method: 'mastery' });
assert.equal(free.equipped.mansion, palace.id);
assert.equal(freeRuns, 26);
const pack = CREDIT_PACKS.find(p => p.id === 'popular');
const earnedMix = newProgression(now);
let earnedMixRuns = 0;
while (prestigePrice(palace, earnedMix.mastery).credits > earnedMix.credits) {
  work(earnedMix); earnedMixRuns++;
}
act(earnedMix, { action: 'buy', itemId: palace.id, method: 'mixed', masteryToSpend: earnedMix.mastery });
assert.equal(earnedMix.equipped.mansion, palace.id);
purchasePack(accelerated, pack.credits, pack.vcfa);
while (prestigePrice(palace, accelerated.mastery).credits > accelerated.credits) {
  work(accelerated); mixedRuns++;
}
const mixed = { action: 'buy', itemId: palace.id, method: 'mixed', masteryToSpend: accelerated.mastery };
const price = prestigePrice(palace, mixed.masteryToSpend);
const before = structuredClone(accelerated);
for (const value of [undefined, -1, .5, NaN, Infinity, palace.mastery+1, accelerated.mastery+1, '1']) {
  assert.throws(() => act(accelerated, { ...mixed, masteryToSpend: value }));
}
assert.throws(() => act(accelerated, { ...mixed, masteryToSpend: 1 }));
assert.deepEqual(accelerated, before);
act(accelerated, mixed);
assert.equal(accelerated.equipped.mansion, free.equipped.mansion);
assert.equal(accelerated.credits, before.credits-price.credits);
assert.equal(accelerated.mastery, 0);
assert.equal(accelerated.masteryEarned, before.masteryEarned);
const settled = structuredClone(accelerated);
act(accelerated, mixed);
assert.deepEqual(accelerated, settled);
assert.ok(mixedRuns > 0 && mixedRuns < earnedMixRuns && earnedMixRuns < freeRuns);
console.log('Palais des Almadies at perfect Confirmé scores: '+freeRuns+' rounds with mastery alone, '+earnedMixRuns+' with both earned currencies, '+mixedRuns+' with the 600-shard pack and earned rewards. All '+LUXURY.length+' catalog prices passed.');
