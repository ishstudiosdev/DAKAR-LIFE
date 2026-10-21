const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const THREE = require('three');
const load = require('./load-ts.cjs');
const { inPlaceWalkClip } = load('lib/world-3d-avatar.ts');

(async () => {
  const { FBXLoader } = await import('three/addons/loaders/FBXLoader.js');
  const file = path.resolve('public/avatars/Walking.fbx');
  const bytes = fs.readFileSync(file);
  const source = new FBXLoader().parse(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength), '');
  assert.equal(source.animations.length, 1, 'walk asset contains one animation');
  const clip = inPlaceWalkClip(source.animations[0]);
  assert.ok(clip.duration > 0.9 && clip.duration < 1.1, 'walk loops in about one second');
  assert.ok(!clip.tracks.some(track => track.name === 'mixamorigHips.position'), 'baked translation cannot move the avatar off its path');
  assert.ok(clip.tracks.some(track => track.name === 'mixamorigLeftUpLeg.quaternion'), 'left leg is animated');
  assert.ok(clip.tracks.some(track => track.name === 'mixamorigRightUpLeg.quaternion'), 'right leg is animated');

  const root = new THREE.Group();
  const bones = new Map();
  for (const track of clip.tracks) {
    const name = track.name.split('.')[0];
    if (bones.has(name)) continue;
    const bone = new THREE.Bone(); bone.name = name; root.add(bone); bones.set(name, bone);
  }
  const leg = bones.get('mixamorigLeftUpLeg');
  const mixer = new THREE.AnimationMixer(root);
  mixer.clipAction(clip).play();
  mixer.update(0.2);
  const first = leg.quaternion.clone();
  mixer.update(0.2);
  assert.ok(first.angleTo(leg.quaternion) > 0.01, 'the supplied clip changes the character pose');
  console.log('Female FBX walk loads, loops, animates compatible bones, and stays in place.');
})().catch(error => { console.error(error); process.exitCode = 1; });
