const assert = require('node:assert/strict');
const fs = require('node:fs');
const ts = require('typescript');

// Local loader keeps this regression independent of the application's browser runtime.
require.extensions['.ts'] = (module, file) => {
  const result = ts.transpileModule(fs.readFileSync(file, 'utf8'), {
    compilerOptions: {module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, esModuleInterop: true, resolveJsonModule: true},
    reportDiagnostics: true,
  });
  const errors = (result.diagnostics || []).filter(d => d.category === ts.DiagnosticCategory.Error);
  assert.equal(errors.length, 0, `TypeScript syntax errors in ${file}: ${errors.map(d => ts.flattenDiagnosticMessageText(d.messageText, '\n')).join('; ')}`);
  module._compile(result.outputText, file);
};
const {conformTopoRoad} = require('../lib/topo-road-surface.ts');
const {topoGroundHeight, topoCityData} = require('../lib/topo-city-terrain.ts');

const flat = [0, .115, 0, 0, .115, 10, 10, .115, 0];
assert.deepEqual(conformTopoRoad(flat, {areas: [], objects: []}, .115), flat, 'Ordinary flat cities retain their original geometry');

let checkedTriangles = 0;
for (const cityId of ['topoexport-9ff156', 'topoexport-0e170d']) {
  for (const offset of [0, 1250]) {
    const data = topoCityData(cityId), bounds = data.bounds;
    const area = {kind: 'topo', minX: bounds.minX + offset, maxX: bounds.maxX + offset, minZ: bounds.minZ, maxZ: bounds.maxZ};
    const doc = {cityId, areas: [area], objects: []};
    const height = (x, z) => topoGroundHeight(x - offset, z, cityId);
    let maxError = 0, maxAreaError = 0;
    for (let sample = 0; sample < 30; sample++) {
      const x = bounds.minX + offset + (bounds.maxX - bounds.minX) * sample / 30;
      const z = bounds.minZ + (bounds.maxZ - bounds.minZ) * ((sample * 7) % 30) / 30;
      // Includes triangles crossing source-area boundaries and several heightfield cells.
      const points = [[x - 13, z - 9], [x - 13, z + 67], [x + 11, z - 9]];
      const input = points.flatMap(([px, pz]) => [px, height(px, pz) + .115, pz]);
      const output = conformTopoRoad(input, doc, .115);
      assert.equal(output.length % 9, 0, 'Output contains complete triangles');
      assert(output.every(Number.isFinite), 'Road coordinates remain finite');
      let areaSum = 0;
      for (let i = 0; i < output.length; i += 9) {
        const a = output.slice(i, i + 3), b = output.slice(i + 3, i + 6), c = output.slice(i + 6, i + 9);
        const cross = (b[0] - a[0]) * (c[2] - a[2]) - (b[2] - a[2]) * (c[0] - a[0]);
        assert(cross < 0, 'Every generated triangle faces upward');
        areaSum += Math.abs(cross) / 2;
        // Interior probes detect triangles spanning a terrain fold despite exact vertices.
        for (const weights of [[1/3, 1/3, 1/3], [.6, .2, .2], [.2, .6, .2], [.2, .2, .6]]) {
          const px = a[0] * weights[0] + b[0] * weights[1] + c[0] * weights[2];
          const pz = a[2] * weights[0] + b[2] * weights[1] + c[2] * weights[2];
          if (px < area.minX || px > area.maxX || pz < area.minZ || pz > area.maxZ) continue;
          const py = a[1] * weights[0] + b[1] * weights[1] + c[1] * weights[2];
          maxError = Math.max(maxError, Math.abs(py - height(px, pz) - .115));
        }
        checkedTriangles++;
      }
      maxAreaError = Math.max(maxAreaError, Math.abs(areaSum - 24 * 76 / 2));
    }
    // Export frame edges are rounded relative to elevation-grid edges; allow 0.1 mm.
    assert(maxError < .0001, `${cityId} at offset ${offset}: road clearance error ${maxError} m`);
    assert(maxAreaError < .00001, `${cityId} at offset ${offset}: road footprint changed by ${maxAreaError} square metres`);
    console.log(`${cityId}, offset ${offset}: clearance error ${(maxError * 1000).toFixed(4)} mm; footprint preserved`);
  }
}
console.log(`Topographic road surfaces passed: ${checkedTriangles} triangles, both cities, copied terrain, boundaries, winding and flat ground.`);
