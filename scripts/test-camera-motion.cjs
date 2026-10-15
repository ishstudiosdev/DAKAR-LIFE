const assert = require('node:assert/strict');
const load = require('./load-ts.cjs');
const { damping, wheelZoom } = load('lib/camera-motion.ts');
function settle(fps) { let position=0; for(let n=0;n<fps;n++) position+=(100-position)*damping(7,1/fps); return position; }
assert.ok(Math.abs(settle(30)-settle(120))<1e-9, 'Camera settling must not depend on frame rate');
assert.equal(wheelZoom(1, 3, 1), wheelZoom(1, 48, 0), 'Line and pixel wheel units agree');
assert.equal(wheelZoom(.72, 100, 0), .72);
assert.equal(wheelZoom(2, -100, 0), 2);
assert.equal(damping(7,0),0);
console.log('Camera: consistent settling, normalized wheel units, zoom limits passed.');
