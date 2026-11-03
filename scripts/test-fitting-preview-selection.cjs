const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const Module = require('node:module');
const ts = require('typescript');

const filename = path.resolve('app/api/vertex-preview/route.ts');
const compiled = ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
  compilerOptions: {module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, esModuleInterop: true},
}).outputText;
const route = new Module(filename, module);
route.filename = filename;
route.paths = module.paths;
route._compile(compiled, filename);

(async () => {
  const previous = process.cwd();
  const temporary = fs.mkdtempSync(path.join(os.tmpdir(), 'outfit-preview-'));
  try {
    process.chdir(temporary);
    const directory = path.join(temporary, '.local-data', 'vertex-pack');
    fs.mkdirSync(directory, {recursive: true});
    const original = path.join(directory, 'outfit-beige-fitting.glb');
    const reduced = path.join(directory, 'outfit-beige-small.glb');
    fs.writeFileSync(original, 'original');
    fs.writeFileSync(reduced, 'reduced');
    const earlier = new Date('2020-01-01T00:00:00Z');
    const later = new Date('2020-01-02T00:00:00Z');
    const request = () => route.exports.GET(new Request('http://localhost/api/vertex-preview?asset=beige-study'));
    fs.utimesSync(original, earlier, earlier);
    fs.utimesSync(reduced, later, later);
    assert.equal(await (await request()).text(), 'reduced');
    fs.utimesSync(original, later, later);
    fs.utimesSync(reduced, earlier, earlier);
    assert.equal(await (await request()).text(), 'original');
    fs.unlinkSync(reduced);
    assert.equal(await (await request()).text(), 'original');
    console.log('Fitting preview selects current reduced copy and falls back to newer original.');
  } finally {
    process.chdir(previous);
    fs.rmSync(temporary, {recursive: true, force: true});
  }
})().catch(error => {console.error(error); process.exitCode = 1;});
