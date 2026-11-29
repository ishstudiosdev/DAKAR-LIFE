# NPC cast upgrade

Goal is incomplete. The separate male source was supplied on 25 October 2026; its adaptation/customization and review of female prototypes remain. Preserve player, Marième, Fatou and the partner’s map.

## Scope

- Every existing indoor host (37) and outdoor activity host (3).
- The existing deterministic resident name pool (40), without adding crowds.
- Gran Badu: planned guide design only; onboarding/voiceover/map-pin gameplay is not implemented by this visual pass.
- Central stable IDs, separate character geometry/materials and a single-avatar review gallery.
- Role-specific silhouettes, varied faces and headwear; recolours alone are not the final art gate.
- Reachable venue placements and working idle/head attachments.

## Asset gates

- Female base: original Ch03 FBX; existing approved face cage and wardrobe rig.
- Male base: Meshy sources received. Keep NPC status `male-integration-pending` until role-specific assets and animation integration are actually ready; do not replace them with the female mesh or mass-clone the uncustomized male source as a finished cast.
- Marième: approved; preserve her exact preset and exclusive bun.
- Fatou: preserve her existing fitted dress/headwrap.
- Other cast: prototype until each role wardrobe and actual render/pose review passes. A profile entry is not a completed asset.

## Verification before completion

1. Every place and resident name maps to exactly one stable profile.
2. All supplied source assets remain unchanged; approved appearances match regression tests.
3. Every profile marked ready has actual matching rig/wardrobe assets and a rendered review.
4. Host placement avoids fixtures and retains interaction proximity and reachable paths.
5. Preview identifies missing assets honestly and only runs one live 3D viewer at a time.
6. Male mesh integration, all remaining role silhouettes, outdoor hosts and city resident rendering must pass before claiming the complete cast is finished.

## Current evidence (22 October 2026)

- Catalog covers 40 hosts, 40 resident identities and the planned guide. Existing crowd counts/routes are retained.
- 40 female previews loaded and were reviewed in five contact sheets under `art/characters/npc-cast-review/`; 38 new variants plus preserved Marième/Fatou.
- Seven new weighted workwear bundles are generated; the six currently used female wardrobe families pass idle/walk/run/talk numerical skinning checks at three points per clip. This is not a substitute for all-angle motion/clipping approval.
- All 37 indoor anchors pass obstacle clearance and route tests. Three outdoor anchors pass walkability tests across six home maps. Only the female outdoor host currently has a detailed asset.
- Detailed female residents load on approach rather than all at startup; the full male cast remains on the existing proxies.
- Live world and Fatou's shop load without console errors; Fatou's conversation opens without a transaction. New role wardrobes still need final in-world visual approval.
- Original female FBX unchanged; Marième/Fatou isolation regressions, facial customization, avatar animation and venue tests pass. Production build passes.
- The gallery now offers idle, movement and talking review controls, without adding gameplay emotes. A live side-view check found trouser-derived knee weights in the apron; the apron and its pocket now share a continuous pelvis/thigh blend. Static-weight and sampled animation regressions pass after rebuilding.
- Named NPCs retain walking poses on their existing fixed-speed routes. Player locomotion still transitions to running at five seconds; both policies are regression-tested. Awa's corrected walking and talking side views load without console errors. Running poses remain outside this apron's approved motion envelope.
- Live side-view walking captures now exist for all six used role families (`motion-*.png`). The first review exposed apron/thigh overlap; thigh-following was increased with a continuous center blend and no knee influences. The revised service side view was rechecked in-browser. This is sampled review, not certification of every frame or cloth collision.

### Remaining gates

- Adapt the received male base for the 20 male hosts, 20 male resident identities and Gran Badu. Source intake resolves the missing-file dependency, not the full production/customization gate.
- Review prototype role outfits in motion from side/back views and approve/refine the looks; headwear and garments are not yet signed off for every combined pose.
- Verify representative new hosts and near-distance resident upgrades in the running world, plus mobile device performance. Gran Badu's route remains intentionally outside this visual pass.

## Male-base intake / checked alternatives

25 October update: all three supplied originals are preserved in `art/characters/male-source/`. The rigged model has 30,805 triangles, 23 joints, Walking/Running clips, 4K textures, no finger bones and no face morphs. `art/characters/male-meshy-intake-v1.blend` holds isolated source collections with packed images. `/male-preview` tests native clips and corrects self-lit/metal material defaults at runtime only; no player or NPC substitution is enabled. Geometry still needs cleanup: virtual seam-weld audit reports residual non-manifold edges, and hair/clothes remain fused. See `male-intake-review/audit.json` and `runtime-audit.json`.

- Parsed the supplied `Male Sitting Pose.fbx` and `Talking On A Cell Phone.fbx`: both contain one animation clip and zero mesh objects. They cannot supply the missing body.
- A replacement needs an actual adult male mesh, a neutral T/A pose, a humanoid armature and diffuse/PBR textures (embedded or supplied alongside it). FBX or GLB is preferred. Animation compatibility and appearance are inspected after import, not assumed from a “Mixamo compatible” label.
- Keep the agreed stylized proportions; request separate hair/clothing/material slots if available. These make future customization easier but are not proof that interchangeable parts already exist.
- Adobe's official Mixamo FAQ says an Adobe ID is sufficient, no Creative Cloud subscription is required, and characters/animations may be used royalty-free in games: https://helpx.adobe.com/creative-cloud/faq/mixamo-faq.html . A specific male design still needs the user's choice; none has been downloaded or substituted.
- Checked the Fab “Stylized Player Character (Free)” listing (85039275-7fcd-4cb5-b567-8bfe3a2e172b). It lists Unity only and its accessible license field is empty, so it is not an approved drop-in FBX/GLB source for this Three.js project. No asset was acquired.
