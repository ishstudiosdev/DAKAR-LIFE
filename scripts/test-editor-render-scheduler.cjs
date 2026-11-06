const assert = require('node:assert/strict');
const load = require('./load-ts.cjs');
const { createEditorRenderScheduler } = load('lib/editor-render-scheduler.ts');
const queue = new Map(); let serial = 0, draws = 0;
const scheduler = createEditorRenderScheduler(() => draws++, callback => { queue.set(++serial, callback); return serial; }, id => queue.delete(id));
function flush() { const callbacks = [...queue.values()]; queue.clear(); callbacks.forEach(callback => callback(0)); }
for (let i=0;i<100;i++) scheduler.invalidate();
assert.equal(queue.size, 1, 'bursts coalesce into a single frame');
flush(); assert.equal(draws, 1); assert.equal(queue.size, 0, 'idle scene schedules no frames');
scheduler.invalidate(); scheduler.pause(true); flush(); assert.equal(draws, 1);
scheduler.invalidate(); assert.equal(queue.size, 0, 'hidden/suspended scenes stay asleep');
scheduler.pause(false); flush(); assert.equal(draws, 2, 'resuming redraws the latest state');
scheduler.invalidate(); scheduler.dispose(); flush(); scheduler.invalidate();
assert.equal(draws, 2); assert.equal(queue.size, 0, 'disposal cancels work and prevents new frames');
console.log('Render scheduling: coalescing, idle sleep, pause/resume and disposal pass.');
