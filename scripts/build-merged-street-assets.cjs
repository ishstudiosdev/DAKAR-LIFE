/* NODE_PATH can point to @gltf-transform/cli/node_modules for an offline asset build. Uses @gltf-transform/{core,extensions,functions} v4, meshoptimizer and sharp. */
const fs = require('node:fs/promises');
const path = require('node:path');
const { pathToFileURL } = require('node:url');
const { NodeIO, Logger, getBounds } = require('@gltf-transform/core');
const { ALL_EXTENSIONS } = require('@gltf-transform/extensions');
const { simplify, weld, quantize, meshopt, textureCompress } = require('@gltf-transform/functions');
const sharp = require('sharp');

async function main() {
  const { MeshoptDecoder, MeshoptEncoder, MeshoptSimplifier } = await import(pathToFileURL(require.resolve('meshoptimizer')).href);
  await Promise.all([MeshoptDecoder.ready, MeshoptEncoder.ready, MeshoptSimplifier.ready]);
  const io = new NodeIO().registerExtensions(ALL_EXTENSIONS).registerDependencies({
    'meshopt.decoder': MeshoptDecoder, 'meshopt.encoder': MeshoptEncoder,
  }).setLogger(new Logger(Logger.Verbosity.WARN));
  const map = JSON.parse(await fs.readFile('public/maps/merged-editor.json', 'utf8'));
  const originals = [...new Set(map.objects.filter(o => !o.hidden).map(o => o.assetUrl))].filter(url => /^\/models\/dakar-city\/[\w-]+\.glb$/.test(url)).sort();
  const meshoptSafe = url => map.objects.filter(o => o.assetUrl === url)
    .every(o => o.sourceId.startsWith('merged:') || o.sourceId.startsWith('village:'));
  const destination = 'public/models/merged-street';
  await fs.mkdir(destination, { recursive: true });
  const variants = {};
  for (const url of originals) {
    const doc = await io.read('public' + url);
    const root = doc.getRoot();
    if (root.listSkins().length || root.listAnimations().length) continue;
    const scene = root.listScenes()[0];
    const before = getBounds(scene);
    const originalSize = (await fs.stat('public' + url)).size;
    const triangles = () => root.listMeshes().flatMap(mesh => mesh.listPrimitives())
      .reduce((sum, prim) => sum + (prim.getIndices() ?? prim.getAttribute('POSITION')).getCount() / 3, 0);
    const originalTris = triangles();
    if (originalTris < 20000 && originalSize < 4 * 1024 * 1024) continue;
    await doc.transform(weld(), simplify({ simplifier: MeshoptSimplifier, ratio: 0.22, error: 0.0025 }),
      textureCompress({ encoder: sharp, targetFormat: 'webp', resize: [1024, 1024], quality: 90 }));
    // The merged model loader bundles the decoder. The base city's loader needs plain geometry.
    if (meshoptSafe(url)) await doc.transform(meshopt({encoder: MeshoptEncoder, level: 'medium'}));
    else {
      for (const ext of root.listExtensionsUsed()) if (ext.extensionName === 'EXT_meshopt_compression') ext.dispose();
      await doc.transform(quantize());
    }
    const after = getBounds(scene);
    const span = Math.max(...before.max.map((v, i) => v - before.min[i]));
    for (const side of ['min', 'max']) for (let axis = 0; axis < 3; axis++) {
      if (Math.abs(after[side][axis] - before[side][axis]) > span * 0.015)
        throw Error('Building bounds changed: ' + url);
    }
    const file = path.basename(url);
    const encoded = await io.writeBinary(doc);
    if (encoded.byteLength >= originalSize) continue;
    await fs.writeFile(path.join(destination, file), encoded);
    variants[url] = '/models/merged-street/' + file;
    console.log(file, Math.round(originalTris), '->', Math.round(triangles()), 'triangles');
  }
  await fs.writeFile('lib/merged-street-assets.json', JSON.stringify(variants, null, 2) + '\n');
}
main().catch(error => { console.error(error); process.exitCode = 1; });
