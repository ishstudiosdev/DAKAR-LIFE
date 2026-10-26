# Female facial customization — four sets of five

The supplied references guide the variations; they are not measured geometry. The approved imported face remains the neutral basis. It is restored exactly by Original nose/mouth/eyes + Oval face, or the reset button.

## Options and comparison sheet order (left to right)

- Nose: original, narrow, wide, rounded, defined.
- Mouth: original, thin, full, wide, narrow.
- Eyes: original, small, large, almond, round.
- Face: round, oval (approved basis), square, heart, long.

`*-front-sheet.png`, `*-threequarter-sheet.png`, and `*-profile-sheet.png` compare each category with identical framing. `combination-*.png` review five mixed faces with bald/original/cornrow hair and glasses on/off; see visual-combinations.json for their exact choices. These are Blender authoring renders, not browser screenshots. Runtime skin lighting differs from this atlas-lit authoring scene.

## Implementation

- A continuous, local neutral-space cage drives Blender shape keys and equivalent runtime vertex morphs. Changes affect actual geometry, not face texture swaps or a second pasted-on head.
- Same map coordinates globe/lids/lashes and fits head, repaired scalp, ears, original hair, cornrows and glasses together. Neck/shoulders/hands are protected. Weights, topology, clothes, shoes and the original FBX are unchanged.
- All 16 non-basis variants are authored as shape keys in `art/characters/facial-forms-working.blend`. It is a separate copy; the user's open Blender file was not overwritten.
- Runtime updates are cached by feature key, not run per frame. No new triangles, bones, textures or facial draw calls; desktop selection update measured around 100 ms, not a mobile-device benchmark.
- Four independent 44px-minimum touch-button groups, face close-up framing, explicit character save, and approved-face reset. Profile/shop/salon/world rendering receives the same saved features.
- Optional `facialFeatures` persists in normal local player/creation saves. Multiplayer encodes it into the existing text `eye_shape` column (`face-v1:` prefix), with legacy fallback to the approved face; no remote schema mutation required. Appearance-only sync does not write economy/needs fields. Remote peers now use the imported 3D player renderer too.

## Verification

See runtime-audit.json and authoring-audit.json. Tests check five choices per set, pairwise distinct actual geometry, 625 distinct combined cage fingerprints, 43,750 positive-Jacobian probes, 120 Blender/runtime parity samples, five shared skin tones, preserved hands/body, rig/topology invariance, exact position/normal reset, actual world synchronization, local/row serialization, and morphed scalp seams through sampled walk/run/sit/sleep clips. Renders caught and corrected an eye-bridge discontinuity, cheek bulging and an overly diamond-like round face.

Production build/type checking and existing customization, clothing, footwear and locomotion regressions pass. Original Ch03_nonPBR.fbx SHA256: FEB32E38FC1F264AB9B452FF99BB02064425B48EB19CBEDE5CCBD4266B587198.

Unverified: interactive browser/mobile input and a live two-account multiplayer session (local browser use is disabled in Work settings). Grid checks and selected renders are not a proof of collision freedom for every animation frame and combination. No live account/database writes were performed during verification.
