# Neighborhood blockout progress

This document records the earlier neighborhood study. Current full-city implementation and release status are in [dakar-city/release-notes.md](dakar-city/release-notes.md).

## Current revision - 2026-10-20

The opt-in /game/neighborhood implements the revised fictional eight-block neighborhood: 44 plots, 15 homes, genuine shared-wall residential rows with street-facing doors and corner shops, continuous market/balcony shopfronts, and pedestrian music/community plazas with four garden beds and a statue each. Five existing destinations remain home, cafe, market, clothing and music studio.

Intent: test a short walk from home via the market shortcut, commercial street or coastal promenade using the existing 1.8 m avatar. The 192 x 160 m layout uses typed data for geometry, collision, routing, the debug map and inspector. Existing city saves, coordinates, interiors, controls and venue economy remain authoritative. No combat, failure timer or new rewards are introduced. Roads remain crossable in this traffic-free prototype; the inspector validates overlaps, bounds and every entrance route, with JSON export for session edits.

Current fixes: camera rays pull before buildings; initial yaw faces away from home; coastal plot-edit bounds accept the authored x=20 row; north/west window glass protrusion is fixed. The mobile destination picker sits below navigation (top-40, sm:top-28). Opening the layout map clears the old route; returning to player view retains the selected route.

The user authorized one local Blender asset this turn, overriding the initial no-new-assets constraint only for this original bronze baobab sculpture. Editable .blend, GLB, generator, rendered preview and metrics exist. The model is 2 m high, 1.249 x 1.270 m across, grounded at Y=0: 5,999 triangles, three materials, zero textures, 137,444-byte GLB. Async addWorldAssets integration loads once per scene with cleanup and fallback markers. Existing stone plinths remain. No external generation, map import or generation cost was used.

Final production build, latest layout/navigation suite and diff check passed. Earlier avatar rig/scale and 37-interior checks also passed. A UI-created isolated QA character completed production-browser home entry/exit, a measured 3.2967 m keyboard walk, an accepted coastal-home height edit, and a map-selected route to the community plaza (target 84,111; actual 83.9853,110.8824). Final desktop 1280x720 and mobile 390x844 screenshots were inspected; the mobile layout has no overflow and navigation/picker bounds do not overlap. The Blender sculpture is visible on the existing plinth.

Local production demo: http://127.0.0.1:3000/game/neighborhood. Latest captures: output/playwright/neighborhood-plaza.png and output/playwright/neighborhood-mobile-plaza.png. Earlier street/map/home captures predate only the final two UI fixes; neighborhood-mobile.png is a superseded overlap diagnostic. Console: zero errors and three legacy renderer/FBX warnings. The scene remains a simple blockout; no FPS/GPU measurements or premium-art claim. The other four venue browser transitions were not exercised, although all five destination routes and 37 interiors pass data tests.

## Historical evidence - initial blockout only

The previous 21-plot version passed its production build, HTTP 200 and original geometry/navigation checks. Offline SVG/PNG/geometry renders and the 161-box/two-batch count describe that version, not the current revision. Earlier browser discovery failed; the current CLI connection supersedes that limitation without supplying the still-pending walkthrough evidence.
