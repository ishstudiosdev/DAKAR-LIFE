/**
 * Batch-optimize GLBs under public/models (and the browser player avatar).
 * Backs up originals to artifacts/models-original/ and writes a manifest.
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { spawnSync } from 'node:child_process';
import { fileURLToPath } from 'node:url';

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const MODELS = path.join(ROOT, 'public', 'models');
const BACKUP = path.join(ROOT, 'artifacts', 'models-original');
const MANIFEST = path.join(ROOT, 'artifacts', 'dakar-city', 'model-compression.json');
const EXTRA = [path.join(ROOT, 'public', 'avatars', 'dakar-player-browser.glb')];

function listGlbs(dir, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, entry.name);
    if (entry.isDirectory()) listGlbs(p, out);
    else if (entry.name.endsWith('.glb')) out.push(p);
  }
  return out;
}

function hasSkinnedMesh(glbPath) {
  const buf = fs.readFileSync(glbPath);
  const jsonLen = buf.readUInt32LE(12);
  const json = JSON.parse(buf.subarray(20, 20 + jsonLen).toString());
  const skins = json.skins?.length ?? 0;
  const anim = json.animations?.length ?? 0;
  return skins > 0 || anim > 0;
}

function rel(file) {
  return path.relative(ROOT, file).replace(/\\/g, '/');
}

function optimizeOne(input, output) {
  const skinned = hasSkinnedMesh(input);
  const args = [
    'optimize',
    input,
    output,
    '--compress',
    'meshopt',
    '--texture-compress',
    'webp',
    '--texture-size',
    '1024',
    '--flatten',
    'true',
    '--join',
    skinned ? 'false' : 'true',
    '--instance',
    skinned ? 'false' : 'true',
    '--simplify',
    'false',
  ];
  const cli = path.join(ROOT, 'node_modules', '@gltf-transform', 'cli', 'bin', 'cli.js');
  const run = spawnSync(process.execPath, [cli, ...args], {
    cwd: ROOT,
    stdio: 'pipe',
    encoding: 'utf8',
  });
  if (run.status !== 0) {
    throw new Error(run.stderr || run.stdout || 'gltf-transform failed');
  }
}

const files = [...listGlbs(MODELS), ...EXTRA.filter((p) => fs.existsSync(p))];
const report = { generated: new Date().toISOString(), files: [], totalBefore: 0, totalAfter: 0 };

for (const file of files) {
  const before = fs.statSync(file).size;
  report.totalBefore += before;
  const backup = path.join(BACKUP, rel(file));
  fs.mkdirSync(path.dirname(backup), { recursive: true });
  if (!fs.existsSync(backup)) fs.copyFileSync(file, backup);
  const temp = path.join(os.tmpdir(), `dakar-opt-${process.pid}-${path.basename(file)}`);
  try {
    optimizeOne(file, temp);
    if (!fs.existsSync(temp)) throw new Error('gltf-transform produced no output');
    const after = fs.statSync(temp).size;
    fs.copyFileSync(temp, file);
    fs.unlinkSync(temp);
    report.totalAfter += after;
    report.files.push({
      path: rel(file),
      before,
      after,
      ratio: +(after / before).toFixed(4),
    });
    console.log(`${rel(file)}: ${(before / 1048576).toFixed(2)} MB → ${(after / 1048576).toFixed(2)} MB`);
  } catch (error) {
    if (fs.existsSync(temp)) fs.unlinkSync(temp);
    report.files.push({
      path: rel(file),
      before,
      error: error instanceof Error ? error.message : String(error),
    });
    report.totalAfter += before;
    console.warn('SKIP', rel(file), error instanceof Error ? error.message : error);
  }
}

report.bytesSaved = report.totalBefore - report.totalAfter;
report.pctSaved = report.totalBefore ? report.bytesSaved / report.totalBefore : 0;
fs.mkdirSync(path.dirname(MANIFEST), { recursive: true });
fs.writeFileSync(MANIFEST, JSON.stringify(report, null, 2) + '\n');
console.log(
  `Done. ${(report.totalBefore / 1048576).toFixed(1)} MB → ${(report.totalAfter / 1048576).toFixed(1)} MB (${(report.pctSaved * 100).toFixed(1)}% saved)`,
);
