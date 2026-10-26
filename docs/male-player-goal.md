# Male player customization — five-stage goal

Scope: the supplied Meshy male becomes a selectable, customizable player. The
approved female source and partner's city work remain intact. NPC redesign is
separate; this does not mark the pending male NPC roster as finished.

## Delivered implementation

1. **Working mesh and shading.** Independent Blender working file, preserved
   immutable Meshy inputs, UV-seam normal cleanup, nonmetallic/nonemissive skin
   and fabric. The original 23-joint skeleton and skin weights are retained.
2. **Five skin tones.** Ebony, dark brown, brown, light brown and light. Skin
   atlas masks exclude clothing, eyes and eyebrows. Face, neck, forearm and hand
   UV samples are checked against the selected swatches. Scalp uses the same
   linear-light colour as the atlas. Runtime textures are 2048px WebP.
3. **Five presets in each facial group.** Original/narrow/wide/rounded/defined
   nose; original/thin/full/wide/narrow mouth; original/small/large/almond/round
   eyes; round/oval/square/heart/long face. Exported Blender shape keys drive the
   actual skinned meshes. Presets compose and reset without accumulating edits.
4. **Independent wardrobe slots.** Original cornrows, fitted textured short crop
   and bald scalp; original/indigo fitted T-shirt; yellow/slate tapered joggers;
   original/cream sneakers. Each garment slot hides its original when the
   alternative is selected. They reuse the native weights. A UV cloth mask
   preserves neckline pixels across mixed skin/cloth triangles.
5. **Creation and world integration.** Femme/Homme selection in the 3D creator,
   per-selection in-session drafts, existing saved appearance fields, shared
   street/home/venue avatar factory. Multiplayer appearance uses the existing
   outfit field's male prefix, without a database migration. Native Meshy
   walking/running; existing interaction clips retargeted through a corrected
   T-pose reference. Existing exact five-second walk/run timer remains intact.
   Male torso support points calibrate the sleeping body against the mattress.

## Files and reproducible build

- Master: `art/characters/male-player-working-v2.blend`
- Runtime: `public/avatars/male/male-player-v2.glb` (about 7.6 MB; original input
  is 22.2 MB). Five runtime skin textures total about 2.3 MB.
- Runtime deformation/selection: `lib/male-customization.ts`
- Creation controls: `components/character-creation-v2.tsx`,
  `components/male-wardrobe-controls.tsx`
- Animation provider: `lib/world-3d-avatar-animator.ts` supports a separate male
  clip loader; the female loader remains the default.

Run these in order, from the repository root:

1. Blender background / factory startup / Python exit code 1:
   `scripts/blender-build-male-player.py`
2. `python scripts/optimize-male-player.py`
3. `node scripts/build-male-animation-clips.cjs`
4. `node scripts/test-male-player.cjs`
5. Blender background / factory startup / Python exit code 1:
   `scripts/blender-review-male-runtime.py`
6. `python scripts/review-male-player.py`

The optimizer changes only the new runtime derivative and its tone textures.
`art/characters/male-source` and the Downloads originals are never overwritten.
PNG versions remain available for Blender review; the game requests WebP.

## Evidence

`art/characters/male-build-review/` contains the measured build, runtime audit,
skin consistency audit, actual Three.js-evaluated pose snapshots and rendered
facial/animation review sheets. The animation test checks all 37 clips against
the exported skeleton, including over 100,000 skinned vertex probes. Mattress
contact is checked at five sleep times. All 20 feature choices differ from the
other choices in their group by more than 1mm on the actual mesh.

Regression checks include the approved female skin/head/ear/glasses system,
female facial forms, NPC catalog, original source hashes, bed contact and the
five-second movement timer. Production build and TypeScript checks are required.

## Practical limits

- This is the first customizable male player, not a newly sculpted high-end
  character or complete replacement topology. Generated source texture/mesh
  detail remains visible at extreme close range.
- The supplied skeleton has **no independent finger joints**. Hands follow the
  existing hand bones; no finger articulation or facial expression rig is claimed.
- Garments are fitted covered surfaces. An unclothed body underneath, underwear
  mode and arbitrary external clothing are not implemented.
- Creator drafts for switching male/female are retained during the current
  session; saving persists the currently selected character, as before.
- Live partner multiplayer and physical-phone GPU performance still require a
  device/account test; local appearance encoding is implemented.
- Review the new short crop and wardrobe as starter assets. These are new male
  designs, not previously approved NPC/female assets.

## Completed browser verification

- A combined male selection (dark brown skin, square face, large eyes, wide
  nose, full lips, short crop, indigo shirt, slate joggers, cream sneakers) was
  saved and reloaded. All nine appearance selections remained active.
- The existing city tab switched to the new rig through appearance storage
  synchronization. The former rig is disposed and replaced, keeping one player.
- A nap in the actual furnished room put the male on the mattress, recovered
  energy, and allowed an explicit stand-up. See `browser-male-bed.png`.
- Original female brown skin, original hair, no glasses, original facial
  presets and original clothing were restored through the creator afterwards.
- The deliverable tab shows an unsaved male draft, so reviewing it does not
  silently replace the restored player. See `browser-male-customization.png`.
- No errors were reported by the final customization page. Production build,
  TypeScript, male runtime/bed/appearance synchronization tests and the female
  customization regression checks pass.

Two integration defects found during verification were fixed: pale UV gutters
on dark skin/indigo clothing (texture padding plus atlas filtering), and an older
open game tab reverting the saved appearance (appearance-only storage listener).
Economy and progression fields are excluded from that synchronization patch.
