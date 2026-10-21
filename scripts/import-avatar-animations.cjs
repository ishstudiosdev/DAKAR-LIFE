/** Mechanical FBX-to-AnimationClip conversion. Run after updating supplied source files. */
const fs = require('node:fs');
const path = require('node:path');
const ts = require('typescript');

const sourcePath = path.resolve('lib/world-3d-animation-catalog.ts');
const code = ts.transpileModule(fs.readFileSync(sourcePath, 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020 },
}).outputText;
const mod = { exports: {} };
new Function('module', 'exports', code)(mod, mod.exports);

(async () => {
  const THREE = await import('three');
  const { FBXLoader } = await import('three/addons/loaders/FBXLoader.js');
  // Embedded textures are irrelevant when extracting animation keyframes.
  THREE.TextureLoader.prototype.load = () => new THREE.Texture();
  const outDir = path.resolve('public/avatars/animations');
  fs.mkdirSync(outDir, { recursive: true });
  let total = 0;
  for (const [id, name] of Object.entries(mod.exports.AVATAR_ANIMATIONS)) {
    const file = path.resolve('C:/Users/ISH/Downloads', name);
    const bytes = fs.readFileSync(file);
    const source = new FBXLoader().parse(bytes.buffer.slice(bytes.byteOffset, bytes.byteOffset + bytes.byteLength), '');
    const original = source.animations.find((clip) => clip.duration > 0 && clip.tracks.length > 0);
    if (!original) throw new Error(`${name} contains no usable animation`);
    const tracks = original.tracks.map((track) => {
      if (track.name !== 'mixamorigHips.position') return track;
      if (id === 'walk' || id === 'run') return null;
      const values = Float32Array.from(track.values);
      for (let i = 0; i < values.length; i += 3) { values[i] = 0; values[i + 2] = 0; }
      return new THREE.VectorKeyframeTrack(track.name, track.times, values);
    }).filter(Boolean);
    const clip = new THREE.AnimationClip(id, original.duration, tracks);
    const output = path.join(outDir, `${id}.json`);
    fs.writeFileSync(output, JSON.stringify(clip.toJSON()));
    total += fs.statSync(output).size;
    console.log(`${id}: ${clip.duration.toFixed(2)}s, ${tracks.length} tracks`);
  }
  console.log(`Imported ${Object.keys(mod.exports.AVATAR_ANIMATIONS).length} clips (${(total / 1024 / 1024).toFixed(1)} MiB).`);
})().catch((error) => { console.error(error); process.exitCode = 1; });
