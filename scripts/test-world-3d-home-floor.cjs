const assert = require('node:assert/strict');
const load = require('./load-ts.cjs');
const { homeFloorVisual } = load('lib/world-3d-home-floor.ts');

assert.equal(homeFloorVisual(false, 0).furniture, 'bed');
assert.equal(homeFloorVisual(true, 0).furniture, 'lounge');
assert.equal(homeFloorVisual(true, 1).furniture, 'bed');
assert.equal(homeFloorVisual(true, 2).furniture, 'rooftop');
assert.ok(homeFloorVisual(true, 2).wallHeight < homeFloorVisual(true, 1).wallHeight);
assert.equal(new Set([0, 1, 2].map((floor) => homeFloorVisual(true, floor).name)).size, 3);
console.log('3D mansion floors keep distinct reception, suite, and rooftop art.');
