/**
 * Copy outfit-beige-bodyweights-test.glb from .local-data into public for CDN caching,
 * then Meshopt/WebP optimize into public/models/player/dakar-dress-study.glb
 */
const fs = require('node:fs');
const path = require('node:path');
const { spawnSync } = require('node:child_process');

const ROOT = path.resolve(__dirname, '..');
const sources = [
  path.join(ROOT, '.local-data/vertex-pack/outfit-beige-bodyweights-test.glb'),
  path.join(ROOT, '.local-data/vertex-pack/outfit-beige-small.glb'),
];
const outDir = path.join(ROOT, 'public/models/player');
const output = path.join(outDir, 'dakar-dress-study.glb');
const source = sources.find((p) => fs.existsSync(p));
if (!source) {
  console.error('No dress study found. Export to .local-data/vertex-pack/outfit-beige-bodyweights-test.glb first.');
  process.exit(1);
}
fs.mkdirSync(outDir, { recursive: true });
const temp = path.join(outDir, 'dakar-dress-study.src.glb');
fs.copyFileSync(source, temp);
const cli = path.join(ROOT, 'node_modules', '@gltf-transform', 'cli', 'bin', 'cli.js');
const run = spawnSync(
  process.execPath,
  [cli, 'optimize', temp, output, '--compress', 'meshopt', '--texture-compress', 'webp', '--texture-size', '1024', '--join', 'false', '--instance', 'false', '--simplify', 'false'],
  { cwd: ROOT, stdio: 'inherit' },
);
fs.unlinkSync(temp);
process.exit(run.status ?? 1);
