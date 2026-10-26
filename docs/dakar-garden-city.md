# Original Dakar garden-city redesign

Local changes only; the pre-redesign checkpoint is GitHub commit 68e588c.

- 22 garden homes north of the river, warm brick walks, pastel facades, original coastal trees and open compound gates.
- 51 business instances south of the river, with original business identities retained. Retail/services, offices/workshops, dining, recreation and eastern arts venues remain distinct uses.
- Wider sidewalks, two river bridges, river walks, shaded seating, market kiosks and planted plazas.
- Three original 512px surface textures and eight original procedural prop types; existing CC0 textures reused. See public/materials/dakar-neighborhoods/ORIGINAL-ART.md.
- Migration is scoped to Original Dakar and runs once. Later saved edits are preserved.

Validation: garden-city, district and river test suites pass; all 74 destination entrances reachable. Editor visual QA loads 337 objects without texture failures. Editor overview measured 267 draw calls, 1.41M triangles, approximately 32ms/frame in the QA browser. This is an observed desktop result, not a mobile performance guarantee; legacy building geometry remains the largest optimization concern.

Screenshots: artifacts/dakar-garden-city/editor-overview.png and suburban-home.png.
`npm run build` passed. Building-footprint audit found zero overlaps. Original texture source is scripts/create-neighborhood-textures.py (Python/Pillow).
Production gameplay verification passed: residential-to-bookstore travel, enter and return to street, and overview rendering; zero page errors and zero missing textures. Street view measured about 330k-367k triangles and 265-284 calls. Full game overview measured 1.59M triangles and 1,428 calls (about 141ms/frame in this QA session), so full-map runtime batching still needs optimization. No mobile performance claim is made.
