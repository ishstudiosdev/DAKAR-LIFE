const assert = require('node:assert/strict');
const THREE = require('three');
const {createDakarMaterials} = require('./load-ts.cjs')('lib/dakar-materials.ts');

async function run() {
  const requests = [];
  const load = THREE.TextureLoader.prototype.load;
  const oldDocument = global.document;
  global.document = {createElement: () => ({getContext: () => ({fillRect() {}})})};
  THREE.TextureLoader.prototype.load = (url, complete, _progress, fail) => {
    const texture = new THREE.Texture();
    requests.push({url, texture, complete: () => complete(texture), fail});
    return texture;
  };
  try {
    const streamed = createDakarMaterials({streamTextures: true, surfaces: [], grass: false});
    const failed = requests.find(r => r.url.endsWith('wood-normal.png'));
    assert.ok(failed.texture.image, 'slow optional material has a neutral texture');
    for (const request of requests.splice(0)) request === failed ? request.fail() : request.complete();
    await streamed.ready;
    assert.deepEqual(streamed.failures, [failed.url]);
    streamed.dispose();

    const strict = createDakarMaterials({surfaces: [], grass: false});
    for (const request of requests.splice(0)) request.fail();
    await assert.rejects(strict.ready, /Texture failed/);
    strict.dispose();

    const closed = createDakarMaterials({surfaces: [], grass: false});
    closed.dispose();
    await closed.ready;
    for (const request of requests) request.complete();
    console.log('Street fallback, strict texture errors and disposal during loading pass.');
  } finally {
    THREE.TextureLoader.prototype.load = load;
    if (oldDocument === undefined) delete global.document; else global.document = oldDocument;
  }
}
run().catch(e => { console.error(e); process.exitCode = 1; });
