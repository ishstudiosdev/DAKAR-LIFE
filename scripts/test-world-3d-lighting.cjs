const assert = require("node:assert/strict");
const load = require("./load-ts.cjs");
const { world3DLighting, world3DClockLabel } = load("lib/world-3d-lighting.ts");

const noon = world3DLighting(14);
const evening = world3DLighting(20);
const night = world3DLighting(23);
assert.ok(noon.sunIntensity > evening.sunIntensity && evening.sunIntensity > night.sunIntensity);
assert.ok(noon.hemisphereIntensity > night.hemisphereIntensity);
assert.ok(night.lampIntensity > noon.lampIntensity);
const brightness = (color) => color.r + color.g + color.b;
assert.ok(brightness(noon.background) > brightness(night.background));
assert.equal(world3DClockLabel(14.5), "🌞 Après-midi 14:30");
assert.equal(world3DClockLabel(25), "🌙 Nuit 01:00");
console.log("3D daylight follows the shared clock");
