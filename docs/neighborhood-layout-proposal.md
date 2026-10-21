# Fictional Dakar neighborhood - revised blockout

## Current implementation status - 2026-10-20

The revised direction is implemented as the opt-in /game/neighborhood, preserving the existing city and saves. The map has eight blocks, 44 plots and 15 homes. Genuine shared-wall terraces replace detached clusters; doors face street sidewalks, corner shops sit within residential rows, and continuous market/balcony shopfronts define commercial frontage. Music and community plazas each contain four garden beds and a statue. The five existing venue systems and editable map remain.

The final production build, latest geometry/navigation suite and diff check passed. Earlier TypeScript, avatar-scale and 37-interior checks passed as well. Production-browser checks confirmed home entry/exit, keyboard movement, a coastal-home height edit, the final map-to-plaza route, sculpture visibility and responsive layouts at 1280x720 and 390x844. Local demo: http://127.0.0.1:3000/game/neighborhood.

## Design intent

Working name: Quartier des Alizes, a fictional coastal neighborhood. The 192 x 160 m envelope contains eight blocks around an east-west commercial street, a western ocean/promenade and expansion stubs. These are game design dimensions, not claims about real Dakar infrastructure.

A short walk from home offers the market shortcut, commercial street or coastal promenade. Test route legibility, character scale, courtyard access and existing venue interactions. Existing controls, interior activities, costs and rewards remain authoritative. No combat, failure timer or new economy is introduced.

| Block | Revised role |
| --- | --- |
| 1 - Coastal | Attached coastal homes, avenue shops/cafe, shared courtyard and promenade access. |
| 2 - Market | Six continuous avenue shopfronts, grocery/clothing destinations, stalls and garden plaza. |
| 3 - Courtyards | Two attached four-unit rows with street-facing doors and corner shops; shared courtyard. |
| 4 - Balconies | Six continuous avenue shopfronts, northern apartment row and garden courtyard. |
| 5 - Music | Studio/avenue frontage above a pedestrian plaza with four garden beds and a statue. |
| 6 - Community | Mosque/community buildings and a pedestrian plaza with four garden beds and a statue. |
| 7 - Homes | Two attached four-unit rows with corner shops, player home and family courtyard. |
| 8 - Football | Small-sided pitch, seating, community building and perimeter paths. |

## Circulation and scale

Coordinates use x east and z south; one unit equals one metre. The existing /avatars/Ch03_nonPBR.fbx playable character remains normalized to 1.8 m. Door references are 1.2 m wide and 2.3 m high; storeys are approximately 3.2 m. Courtyard/home-block terraces use 8 m frontages and 14 m depths.

- Ocean: x=0-12. Promenade: x=12-20.
- Main road: z=70-78, x=20-192; 4 m sidewalks at z=66-70 and z=78-82.
- Full side streets: x=58-64 and x=104-110, with 2 m sidewalks beside them. The shorter x=146-152 street ends at the main road.
- Courtyard/plaza entrances and pedestrian links preserve routes through blocks. Roads remain crossable in this traffic-free prototype.
- Entrances have explicit positions/facings, independent of the existing city's south-edge convention. Collision uses a 0.3 m radius and substeps.

## Implementation contract

Typed map records contain stable IDs, road/path reservations, block envelopes, footprints/heights, entrances, spawn, props and future placement references. The same definition drives scenery, collision, routes and the labeled editable map. Rendering stays separate from navigation data. Five destinations reuse home, cafe, market, clothing and studio; other buildings remain exterior shells.

The inspector edits positions, dimensions, height and facing, rejects overlaps/boundary violations, checks all entrance routes and prevents covering the character. JSON export retains session edits. Controls preserve camera-relative WASD/arrows, touch movement, click-to-walk, orbit, zoom and E interaction; M switches to the map.

Layout tests cover destination access, pedestrian doorway clearance, reservations and route collision. The final production browser reached the community plaza from a map-selected route (target 84,111; actual 83.9853,110.8824). Home entry/exit, a 3.2967 m keyboard walk and a coastal-home height edit passed. Final desktop/mobile plaza captures were inspected; mobile had no overflow and navigation/picker bounds did not overlap. The final picker sits below navigation (top-40 / sm:top-28); returning from the map retains its selected route.

Latest captures: output/playwright/neighborhood-plaza.png and output/playwright/neighborhood-mobile-plaza.png. Earlier street/map/home captures predate only the final two UI fixes; neighborhood-mobile.png is a superseded overlap diagnostic. The console had zero errors and three legacy renderer/FBX warnings. The other four venue browser transitions were not exercised, although all five destination routes and 37 interiors pass data tests. No FPS/GPU measurements were made; the scene remains a simple blockout.

## Local sculpture exception

The initial no-new-assets constraint is superseded this turn only for the user-authorized local Blender sculpture. The original bronze baobab has editable source, GLB, generator, rendered preview and metrics; no external generation or generation cost was used. It is 2 m high and approximately 1.249 x 1.270 m across, with 5,999 triangles, three materials, no textures and a 137,444-byte GLB. Async loading runs once per scene with fallback markers and cleanup; existing stone plinths remain. The loaded sculpture is visible in the final production-browser plaza captures.

## Historical proposal and evidence

The initial proposal and 21-plot implementation used detached courtyard clusters. The user's shared-wall rows and garden-plaza correction supersedes that arrangement. Earlier offline layout/geometry renders and the initial production-build pass describe the historical version; they are not final visual or production evidence for this revision. See artifacts/neighborhood-evidence.md for current completed checks and pending verification.
