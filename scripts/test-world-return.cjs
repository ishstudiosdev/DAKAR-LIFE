const assert = require('node:assert/strict');
const load = require('./load-ts.cjs');
const { worldReturnHref, isWorld3DReturn } = load('lib/world-return.ts');

assert.equal(worldReturnHref('/game', true), '/world-3d');
assert.equal(worldReturnHref('/game?challenge=mbalax', true), '/world-3d?challenge=mbalax');
assert.equal(worldReturnHref('/shop', true), '/shop?world=3d');
assert.equal(worldReturnHref('/shop?filter=tech', true), '/shop?filter=tech&world=3d');
assert.equal(worldReturnHref('/game', false), '/game');
assert.equal(worldReturnHref('/shop', false), '/shop');
assert.equal(isWorld3DReturn('?world=3d'), true);
assert.equal(isWorld3DReturn('?world=2d'), false);
console.log('Phone navigation preserves the 3D return path.');
