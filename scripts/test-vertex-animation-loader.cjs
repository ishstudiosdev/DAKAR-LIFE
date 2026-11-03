const assert = require('node:assert/strict');
const fs = require('node:fs');
const THREE = require('three');
const load = require('./load-ts.cjs');

const requests = new Map();
global.fetch = async url => {
  const id = new URL(url, 'http://localhost').searchParams.get('asset');
  requests.set(id, (requests.get(id) || 0) + 1);
  if (id === 'run' && requests.get(id) === 1) return {ok: false};
  return {ok: true, json: async () => JSON.parse(fs.readFileSync(`.local-data/vertex-pack/${id}.json`, 'utf8'))};
};

(async () => {
  const {loadVertexAnimation, loadFatouAnimation} = load('lib/vertex-npc-animation.ts');
  const idle = await loadVertexAnimation('idle');
  const walk = await loadFatouAnimation('walk');
  assert(idle instanceof THREE.AnimationClip && idle.tracks.length);
  assert(walk instanceof THREE.AnimationClip && walk.tracks.length);
  assert.strictEqual(await loadFatouAnimation('idle'), idle);
  assert.strictEqual(await loadFatouAnimation('walk'), walk);
  assert.equal(requests.get('idle'), 1);
  assert.equal(requests.get('fatouWalk'), 1);
  await assert.rejects(loadVertexAnimation('run'));
  assert((await loadVertexAnimation('run')) instanceof THREE.AnimationClip);
  assert.equal(requests.get('run'), 2);
  console.log('PASS: NPC animation clips parse, cache, and retry after failure');
})().catch(error => { console.error(error); process.exitCode = 1; });
