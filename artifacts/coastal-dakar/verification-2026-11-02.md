# Coastal Dakar verification — November 2, 2026

Scope: the existing coastal Original Dakar build in `C:/Users/mabaj/DAKAR-LIFE`. Other map documents were not edited. All work remains local; no commit or push.

## Automated checks

- `node scripts/test-coastal-dakar.cjs`: passes deterministic generation, saved-map agreement, polygon land bounds, collision-free building footprints and continuous Plateau–Ngor/Almadies routes; 271 objects, 51 roads, 250 plots.
- `node scripts/test-coastal-landmarks.cjs`: passes landmark dimensions, silhouettes, triangle budgets and rotated collision.
- `node scripts/test-editor-city-tools.cjs`: passes polygons, coast collision, district/plot serialization and roundabout joins.
- `node scripts/test-editor-prefabs.cjs`: passes group placement, rotation, identities and materials.
- `node scripts/test-dakar-editor.cjs`: passes schema, transforms, collision updates, route invalidation and map seams.
- `node output/coastal-routes.cjs`: all 250 building entrances clear and reachable from `(368,416)`. Detailed results: `route-verification.json`.
- Initial TypeScript and production build passed. A later typecheck overlapped the rebuild and encountered transient missing generated `.next/types` files. The final production rebuild and sequential `tsc --noEmit` both passed after the coastline fix, as did the coastal map/landmark tests and source whitespace check.

## Production browser checks

Used an isolated Playwright Chrome session against the local production preview. Chrome DevTools MCP is configured locally but its tools were not exposed in this session; the in-app browser reported no available connections.

Editor: all 271 objects loaded, zero pending assets, no texture failures. Load project, camera rotation/top view, object duplication/undo, road sidewalk edit/undo passed. The complete document after undo matched the saved project exactly. A 30-second action timeout occurred during a slow undo; the follow-up check confirmed successful restoration. Mobile viewport 390×844 had no horizontal overflow. Project map files were not saved by browser tests.

Gameplay: real W input moved the player 5.24 metres; C switched to third-person; the city overview opened; route following reached Café Teranga; E entered its interior and Return to street exited. No page errors or texture failures were recorded in this interaction run. Mobile viewport 390×844 had no horizontal overflow. This viewport emulation is not a physical-phone test.

Screenshot review found a genuine defect: gameplay rendered polygon land as bounding rectangles even though the editor and collision used the coastline. `lib/dakar-city-art.ts` now triangulates authored land polygons and suppresses the old fixed beach strip for polygon maps. Legacy rectangular areas keep their existing geometry.

## Performance and remaining limitations

- Initial desktop street samples: approximately 32–38 ms/frame (26–31 FPS), 464 draw calls, about 575k submitted triangles at 1440×900, Balanced quality. Adaptive resolution later reduced DPR to 0.7; a mobile cafe sample was about 24 ms/frame. These are local diagnostic samples, not a controlled benchmark or physical-device certification.
- Full-map editor samples: approximately 132–142 ms/frame (7–8 FPS), 1,557–1,596 calls and about 4.83M submitted triangles. Whole-map editing remains slow on this machine.
- Final gameplay overview sample was 287 ms/frame during the camera transition, 2,416 calls and 5.16M submitted triangles. The default overview clips the southern tip at 1440×900. Full-map viewing needs performance/framing work; street-level results do not establish a smooth overview.
- Mobile cafe interaction prompt overlaps part of the directional pad. Width checks pass, but touch ergonomics need a separate fix and input retest.
- First reload after rebuilding timed out while loading `/materials/dakar/plaster-roughness.jpg`, leaving gameplay readiness false. Direct verification returned HTTP 200 and the expected 12,564 bytes. The existing material loader imposes a 30-second startup deadline; a fresh-tab retry is recorded below. Cold-start reliability under load remains a concern even if the retry passes.
- The initial editor request logged a missing `/favicon.ico`; gameplay logged existing FBX skin-weight/material and shader precision warnings. No failed environment textures were reported.
- This remains an editable coastal blockout, with generalized geography and placeholder landmarks. Ngor island has no completed ferry mechanic. Personal driving remains disabled by the existing project setting.
- Screenshot evidence is used for this verification; no new baseline-diff harness was introduced. Scripted movement/venue checks cover the changed city flow; competitive difficulty/fail/retry metrics are not applicable to this exploration verification.

## Evidence

Screenshots and browser scripts are under `output/playwright/coastal-*`: editor desktop/top/mobile, gameplay street/third-person/overview/cafe/mobile. The initial gameplay overview exposes the rectangular-land defect; final corrected evidence must be distinguished below.

## Final coastline fix verification

Passed on the fresh-tab retry against the final production build: ready state, 250 buildings, additional real-keyboard movement, desktop/mobile capture, zero page errors, zero texture failures, and no horizontal overflow at 390×844. Final mobile street diagnostic sample: 28.2 ms/frame at DPR 0.9, 426 calls and approximately 523k submitted triangles.

Visually inspected `output/playwright/coastal-game-overview-final.png`: the authored peninsula and detached Ngor island replace the erroneous rectangular terrain. Final street/mobile captures are `coastal-game-street-final.png` and `coastal-game-mobile-final.png`. The previously tested cafe, editor and navigation behavior was unaffected by the land-mesh-only correction.

Verification is complete with the limitations above; this is not a clean performance or mobile-usability sign-off. Production preview remains at `http://127.0.0.1:3100/game/dakar?inspect=1`, and the editor at `http://127.0.0.1:3100/dev/map`.
