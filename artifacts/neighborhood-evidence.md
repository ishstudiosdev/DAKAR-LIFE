# Neighborhood blockout evidence

## Current revision - 2026-10-20

Local production demo: http://127.0.0.1:3000/game/neighborhood. The existing /game city links to this opt-in prototype; City returns to it. Character creation, appearance, saves and venue systems are reused.

- Fictional 192 x 160 m coastal neighborhood: eight blocks, 44 plots and 15 homes. Residential terraces share actual footprint boundaries, with street-facing doors and corner shops.
- Continuous sidewalk-facing market and balcony shopfronts. Music and community pedestrian plazas each contain four garden beds and a statue, with collision around planted beds and statue bases.
- Five enterable destinations reuse home, cafe, market, clothing and recording-studio activities, furnishings, IDs and economy rules.
- Existing female FBX avatar at 1.8 m; door references 1.2 x 2.3 m and storeys 3.2 m. Camera-relative WASD/arrows, touch movement, click routes, drag orbit, wheel zoom and E/button interaction remain.
- Data-driven map/inspector validates overlaps, bounds, every doorway and routes. Collision uses a 0.3 m radius and movement substeps. Roads stay crossable in this traffic-free prototype.
- Camera rays now pull before buildings; initial yaw faces away from home; coastal edits accept the authored x=20 row; north/west window glass protrusion is fixed. The mobile destination picker uses top-40 / sm:top-28 to clear navigation. Opening the map clears an old route; returning to player view retains the map-selected route.

## Local Blender sculpture

The user authorized this local asset this turn, overriding the initial no-new-assets constraint only for the original bronze baobab. No external generation or generation cost was used. Existing runtime stone plinths remain.

- Generator: scripts/create-plaza-sculpture.py.
- Editable source: artifacts/blender/plaza-baobab.blend.
- Runtime asset: public/models/neighborhood/plaza-baobab.glb.
- Rendered and visually inspected preview: output/plaza-baobab-preview.png.
- Metrics: artifacts/blender/plaza-baobab.json.
- Measured properties: 5,999 triangles, one authored mesh, three materials, zero textures, 137,444-byte GLB. Y-up bounds: minimum (-0.62436, 0, -0.63512), maximum (0.62436, 2, 0.63512).
- Async integration uses addWorldAssets once per scene, checks readiness/disposal, retains fallback markers and disposes on teardown. The sculpture is visibly loaded on the existing plinth in the final production-browser plaza captures.

## Final verification

These checks passed earlier in this revision:

- node scripts/test-neighborhood-layout.cjs: 44 plots, attached rows, continuous frontage, garden plazas, entrance connectivity and radius-safe editable routes.
- node node_modules/typescript/bin/tsc --noEmit.
- node scripts/test-world-3d-player-asset.cjs: original humanoid rig and 1.8 m normalization.
- node scripts/test-world-3d-venues.cjs: 37 interiors with bounded furnishings and reachable hosts/exits.

After the final mobile picker/map-route fixes, npm run build passed. The latest neighborhood geometry/navigation suite and diff check also passed. The earlier avatar and 37-interior checks cover their unchanged code. Browser verification used the rebuilt local production server and an isolated QA character created through the actual UI.

- Home entry and exit passed. Keyboard walking moved the player a measured 3.2967 m.
- A coastal-home height edit was accepted, exercising the corrected x=20 editor boundary.
- The final map-to-plaza route reached target (84,111): actual position (83.9853,110.8824).
- Desktop 1280x720 and mobile 390x844 captures were visually inspected. Mobile had no page overflow; a bounding-box assertion confirmed navigation and destination picker do not overlap.
- The Blender sculpture loaded and is visible on the existing runtime plinth.
- Current browser console: zero errors, three warnings: PCFSoft shadow fallback to PCF, unsupported FBX ShininessExponent, and trimming more than four skinning weights. These are legacy renderer/asset warnings; no new fatal error was observed.

Final captures: output/playwright/neighborhood-plaza.png and output/playwright/neighborhood-mobile-plaza.png. Earlier output/playwright/neighborhood-street.png, neighborhood-map.png and neighborhood-home.png predate only the final two UI fixes and document unchanged surfaces. output/playwright/neighborhood-mobile.png is an older overlap diagnostic, superseded by the final mobile plaza capture.

Limits: the other four venue browser transitions were not exercised; all five destination routes and 37 interiors passed data tests. No FPS, GPU frame time or runtime GPU resource budget was measured. This remains a simple playable blockout, not a premium-art pass.

## Historical evidence - initial 21-plot blockout

The initial version passed its production build, HTTP 200 and original geometry/navigation checks. output/neighborhood-layout.svg, output/neighborhood-layout.png, output/neighborhood-blockout-overview.png, output/neighborhood-character-scale.png and output/neighborhood-geometry.json were produced with node scripts/render-neighborhood-review.cjs and inspected for that version. Its 161 static boxes/two instanced batches are historical geometry counts, not current performance measurements.

Those files are offline diagnostics, not current WebGL screenshots. The old character-scale image uses the FBX bind pose with placeholder texture decoding. Earlier browser discovery failed; the current successful production-browser walkthrough and final captures supersede that connection limitation. Current verification limits are listed above.

## Source and scope

lib/neighborhood-layout.ts owns typed records, entrances, collision and grid routes. lib/neighborhood-blockout.ts owns presentation/cleanup. components/neighborhood-world.tsx owns movement, camera, venue transitions, async art, map and inspector. app/game/neighborhood/page.tsx exposes the separate route.

Applied guidance includes the Three.js game director, gameplay systems, game UI, QA/release, graphics and browser skills. Scope remains a layout test with simple building masses, existing gameplay and the one locally authored Blender sculpture authorized this turn.
