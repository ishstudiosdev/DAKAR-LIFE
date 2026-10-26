const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const THREE = require('three');
const load = require('./load-ts.cjs');
const { nextMoveTime, avatarLocomotion } = load('lib/world-3d-avatar-animator.ts');
const { AVATAR_ANIMATIONS, AVATAR_EMOTES } = load('lib/world-3d-animation-catalog.ts');

let moveTime = 0;
moveTime = nextMoveTime(moveTime, true, 4.99);
assert.equal(avatarLocomotion(moveTime, true), 'walk');
moveTime = nextMoveTime(moveTime, true, 0.01);
assert.equal(avatarLocomotion(moveTime, true), 'run', 'run begins at exactly five seconds');
moveTime = nextMoveTime(moveTime, false, 0.01);
assert.equal(moveTime, 0, 'stopping resets the timer');
assert.equal(avatarLocomotion(nextMoveTime(moveTime, true, 0.01), true), 'walk', 'next move starts walking');
assert.equal(avatarLocomotion(60,true,true),'walk','fixed-speed NPC routes retain walking poses');
assert.equal(avatarLocomotion(60,true),'run','player timed running remains unchanged');
assert.equal(AVATAR_EMOTES.length, 10);

for (const id of Object.keys(AVATAR_ANIMATIONS)) {
  const file = path.resolve('public/avatars/animations', `${id}.json`);
  const clip = THREE.AnimationClip.parse(JSON.parse(fs.readFileSync(file, 'utf8')));
  assert.ok(clip.duration > 0 && clip.tracks.length >= 50, `${id} is playable`);
  if (id === 'walk' || id === 'run')
    assert.ok(!clip.tracks.some((track) => track.name === 'mixamorigHips.position'), `${id} has no baked root translation`);
}
console.log(`${Object.keys(AVATAR_ANIMATIONS).length} animation clips and five-second walk-to-run transition verified.`);
