# First interchangeable top

The original top remains the default. `indigo-tank` is a separate skinned mesh
with waist-length panels and raised contrasting piping. It reuses the original
player skeleton and bind matrix. This is one fitted garment, not a full wardrobe
or an unclothed base-body reconstruction.

## Authoring and runtime

- Builder: `scripts/blender-build-modular-top.py`, starting from the separate
  `art/characters/head-reference-candidate.blend` working copy.
- Editable output: `art/characters/modular-top-working.blend`.
- Runtime asset: `public/avatars/customization/indigo-top.json`.
- Garment: 2,572 triangles including piping, at most four normalized influences.
- Original covered panels: 1,724 triangles, reversibly hidden only when equipped.
- Selection persists through the existing `outfit` player field. No purchases,
  inventory debits, new database columns, or server migrations are involved.
- The preview's explicit equip button updates only `outfit`; skin/hair/accessory
  experiments stay in the sandbox. The user's saved outfit was not changed during QA.

## Verified

- `npm run build`: pass.
- `node scripts/test-modular-top.cjs`: pass. Default/indigo/default switching,
  real world-avatar synchronization, all five skin tones, unchanged source
  geometry, normalized weights, 20 sampled frames across walk/run/sit/sleep.
- Maximum sampled panel-to-source fit distance: 4.28 mm; see `fit-audit.json`.
- Regression tests: player customization, 37 animation clips, timed walk/run, female walk.
- Blender: front/side/back/top fit views and front/back actual game animation
  deformations (`walk-*`, `run-*`, `sit-*`, `sleep-*`). These renders were inspected.
- Live browser: default and indigo switch correctly; the original top restores.
- Original FBX SHA256 remains
  `FEB32E38FC1F264AB9B452FF99BB02064425B48EB19CBEDE5CCBD4266B587198`.

These are sampled deformation checks, not an exhaustive collision guarantee for
every animation. Physical-phone testing and additional wardrobe items remain
separate work. The user's open, unsaved Blender scene was not overwritten.
