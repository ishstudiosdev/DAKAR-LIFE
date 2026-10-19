const assert = require('node:assert/strict');
const load = require('./load-ts.cjs');
const { BEACH_SECTIONS, DISTRICTS } = load('lib/isometric-world.ts');
const { world3DAmbienceAt } = load('lib/world-3d-ambience.ts');

for (const beach of BEACH_SECTIONS) {
  const centre = { x: beach.x + beach.w / 2, y: beach.y + beach.d / 2 };
  assert.equal(world3DAmbienceAt(centre), 'shore', `${beach.id} has local surf`);
}
for (const district of DISTRICTS) {
  const centre = { x: district.bounds.x + district.bounds.w / 2, y: district.bounds.y + district.bounds.d / 2 };
  assert.notEqual(world3DAmbienceAt(centre), 'shore', `${district.id} centre has no distant surf`);
}
assert.equal(world3DAmbienceAt({ x: 22, y: 20 }), 'coastal-city', 'Almadies inland has calm ambience');
console.log('3D surf is local to all three beaches; district centres stay calm.');
