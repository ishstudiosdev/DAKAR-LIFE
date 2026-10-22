const assert = require('node:assert/strict');
const base = 'http://127.0.0.1:3100/api/dev/map/codex';
async function json(url, options) {
  const response = await fetch(url, options);
  const result = await response.json();
  if (!response.ok) throw Error(result.error || `HTTP ${response.status}`);
  return result;
}
(async () => {
  const status = await json(base);
  assert.equal(status.authenticated, true, status.message);
  const object = {id:'connection-check',sourceId:'prop:bench',position:[0,0,0],rotation:[0,0,0],scale:[1,1,1]};
  const started = await json(base, {method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({prompt:'Move the selected bench exactly 2 metres east. Keep everything else unchanged.',document:{version:1,objects:[object]},selectedId:object.id,history:[]})});
  console.log('Signed in. Testing a proposal without applying or saving it.');
  try {
    const deadline = Date.now() + 180000;
    while (Date.now() < deadline) {
      const job = await json(`${base}?id=${started.id}`);
      if (job.state === 'complete') {
        assert.deepEqual(job.proposal.document.objects[0].position, [2,0,0]);
        assert.equal(job.proposal.changes.length, 1);
        console.log('PASS: live editor endpoint returned the expected map proposal. No map changes were applied.');
        return;
      }
      if (job.state !== 'running') throw Error(job.error || job.message);
      await new Promise(resolve => setTimeout(resolve, 1500));
    }
    throw Error('Editor proposal timed out.');
  } finally {
    await fetch(`${base}?id=${started.id}`, {method:'DELETE'});
  }
})().catch(error => { console.error(error.message); process.exitCode = 1; });
