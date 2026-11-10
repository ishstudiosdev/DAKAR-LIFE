const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.resolve(__dirname, '..');
const spawn = { x: -17.5, z: -17 };
const NEAR = 88;

function size(file) {
  try {
    return fs.statSync(path.join(ROOT, file.replace(/^\//, 'public/'))).size;
  } catch {
    return 0;
  }
}

function sumGlbs(dir) {
  let total = 0;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const p = path.join(dir, entry.name);
    if (entry.isDirectory()) total += sumGlbs(p);
    else if (entry.name.endsWith('.glb')) total += fs.statSync(p).size;
  }
  return total;
}

const readJson = (file) =>
  JSON.parse(fs.readFileSync(file, 'utf8').replace(/^\uFEFF/, ''));
const manifest = readJson(path.join(ROOT, 'artifacts/dakar-city/model-compression.json'));
const baseline = readJson(path.join(ROOT, 'artifacts/dakar-city/load-baseline.json'));

let doc;
try {
  doc = JSON.parse(fs.readFileSync(path.join(ROOT, 'public/maps/dakar-editor.json'), 'utf8'));
} catch {
  doc = { objects: [] };
}

const urls = new Set([
  '/models/foliage/outdoor-browser.glb',
  '/avatars/dakar-player-browser.glb',
]);
for (const item of doc.objects || []) {
  if (item.hidden) continue;
  const d = Math.hypot(item.position[0] - spawn.x, item.position[2] - spawn.z);
  const url = item.assetUrl || {
    'prop:monument': '/models/dakar-city/monument.glb',
    'prop:rapide': '/models/city-study/vehicles/dakar-car-rapide.glb',
    'prop:yoff-mosque': '/models/dakar-city/yoff-mosque.glb',
  }[item.sourceId];
  if (!url) continue;
  if (d <= NEAR) urls.add(url);
}

const interactiveBytes = [...urls].reduce((sum, u) => sum + size(u), 0);

const report = {
  measured: new Date().toISOString(),
  glbTotalMb: {
    before: +(baseline.bytesBefore / 1048576).toFixed(2),
    after: +(manifest.totalAfter / 1048576).toFixed(2),
    savedPct: +((manifest.pctSaved || 0) * 100).toFixed(1),
  },
  interactiveNearSpawnMb: +(interactiveBytes / 1048576).toFixed(2),
  nearEditorUrls: [...urls].sort(),
  notes: {
    timeToInteractive: 'Browser: __THREE_GAME_DIAGNOSTICS__.state.interactiveMs with ?inspect=1',
    gpuMemory: 'Chrome DevTools → Memory → GPU section after load; compare geometries/textures in diagnostics.render',
    fullWorld: 'worldCompleteMs in diagnostics after readyDeferred',
  },
};

fs.writeFileSync(
  path.join(ROOT, 'artifacts/dakar-city/load-report.json'),
  JSON.stringify(report, null, 2) + '\n',
);
console.log(JSON.stringify(report, null, 2));
