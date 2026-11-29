# Casamance pilot — 26 October 2026

Open `/casamance-preview`. This independent route does not replace saved players, the character creator, NPCs, or map data.

## Delivered

- Male and female textured GLBs, with source UV orientation correction baked into UV coordinates.
- Reduced hierarchy: 232 joints per character (144 weighted names), from 565. Four normalized influences per vertex.
- Rest-space retargeted idle and in-place walking, 53 matched body/finger bones each. Movement is a preview only.
- Five tone choices including original, two facial silhouettes (original / broader jaw), and female long / shorter hair morph.
- Full-body and face framing, orbit / zoom, studio and actual Original Dakar scenery modes.
- Attribution and original license in the public asset directory.

## Verification

Production build passed with 32 generated pages. `node scripts/test-casamance-pilot.cjs` passed 109,056 male and 128,304 female posed-vertex probes over idle/walk. All positions finite, bounded body extents, normalized four-weight skinning, and hundreds of vertices changed by the facial preset.

Browser review during implementation confirmed both textured models, idle, male walking in Dakar, face framing, tone selection, female hair selection and facial morph. Initial shadow banding and color-threshold face speckling were corrected. The jaw preset was reduced from 24% to 12% local widening and the short hairstyle was lowered after visual review. Browser control became disabled before the final repeat review; these final refinements still need user visual approval.

## Deliberate pilot limits

Male now has an optional separate short-hair mesh fitted from his authored scalp, with interpolated source weights and a tapered edge. The original painted crop remains beneath it; this is not yet a bald base or a full hairstyle library. Female short hair is a reshaped source hairstyle, not an entirely new authored groom. Skin recoloring uses atlas masks and preserves photographic shading; it is a prototype, not final hand-painted skin authoring. Clothing is still combined with body geometry. Only idle and walk have been transferred, not the full game interaction library. These models are not yet the default playable characters.

## Skin and hair pass — 27 October 2026

Added an independently toggleable male short crop, derived from the existing scalp surface with its UVs and weights. Reviewed front/side/back Blender renders; replaced the initial flat-color cap appearance with the supplied textured surface. Female long/short options retained. Added explicit garment exclusions and continuous arm/hand masks to the shared recoloring module. Tests cover five distinct skin outputs, protected eye/teeth atlas regions, garment rows, and exposed-arm coverage. Updated deformation check includes the new hair mesh: 201,456 male and 128,304 female vertex probes. Browser interaction remained unavailable in Work settings, so final engine appearance of this pass needs user review. No default-player replacement or Git push.

## Reproduce

1. Run `scripts/blender-build-casamance-pilot.py` in background Blender 5.2.
2. Run `node scripts/build-casamance-clips.cjs`.
3. Run `node scripts/test-casamance-pilot.cjs` and the project production build.

Source FBX and original game models are preserved. No Git push performed.

## Posture pass — 27 October 2026
Aligned spine, pelvis and upper/lower leg rest directions during retargeting, in addition to the existing arm correction. Reduced idle world-rotation deltas for torso, neck/head and legs to 30% to avoid the exaggerated inherited lean. Walking retains full motion. Original meshes, textures, weights and current playable characters are unchanged.
Before/after sampled posed meshes are reviewed in posture-before.png and posture-after.png (male idle/walk, female idle/walk). These are clay geometry reviews, not browser screenshots. 329,760 posed vertex probes across both clips passed finite/extent checks; skin protection tests passed. Browser interaction was not verified. Original clip copies and generator are retained in this folder for reversal.

