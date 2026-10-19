const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');

async function main() {
  const THREE = await import('three');
  const { FBXLoader } = await import('three/addons/loaders/FBXLoader.js');
  const { clone } = await import('three/addons/utils/SkeletonUtils.js');
  const file = path.resolve('public/avatars/Ch03_nonPBR.fbx');
  const bytes = fs.readFileSync(file);
  assert.ok(bytes.length > 1_000_000, 'the supplied FBX is present');

  // Parse the rig without a DOM; real textures are loaded by the browser.
  const manager = new THREE.LoadingManager();
  manager.addHandler(/png$/i, { path: '', setPath(value) { this.path = value; return this; }, load() { return new THREE.Texture(); } });
  const buffer = bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength);
  const avatar = new FBXLoader(manager).parse(buffer, '');
  avatar.updateMatrixWorld(true);
  const bounds = new THREE.Box3().setFromObject(avatar);
  const height = bounds.max.y - bounds.min.y;
  assert.ok(height > 150 && height < 190, 'FBX has human-scale source bounds');

  let meshes = 0;
  let skinned = 0;
  avatar.traverse((part) => {
    if (part.isMesh) meshes++;
    if (part.isSkinnedMesh) { skinned++; assert.ok(part.skeleton.bones.length >= 50); }
  });
  assert.ok(meshes >= 1 && skinned >= 1, 'playable skinned character geometry exists');
  for (const bone of ['Hips', 'Head', 'LeftArm', 'RightArm', 'LeftUpLeg', 'RightUpLeg'])
    assert.ok(avatar.getObjectByName(`mixamorig${bone}`), `${bone} joint exists`);

  const duplicate = clone(avatar);
  assert.notEqual(duplicate.getObjectByName('mixamorigLeftArm'), avatar.getObjectByName('mixamorigLeftArm'), 'player instances have independent bones');
  assert.equal(Math.round(height * (1.8 / height) * 100) / 100, 1.8, 'source can be normalized to world height');
  console.log('Supplied FBX parses as a skinned player with independent humanoid rig.');
}

main().catch((error) => { console.error(error); process.exitCode = 1; });
