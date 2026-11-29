# Separate mapped cities — October 21, 2026

Two independent geographic city imports were added alongside the original Dakar city.

| Source | Editor | Walk/overview preview | Saved scene |
| --- | --- | --- | --- |
| topoexport-9FF156 | /dev/map/topo | /game/topo | public/maps/topoexport-city.json |
| topoexport-0E170D | /dev/map/topo-0e170d | /game/topo-0e170d | public/maps/topoexport-0e170d-city.json |

Each profile has its own local browser draft, imported reset layout, API city identity and saved project file. Unknown identities and cross-city saves are rejected. The original public/maps/dakar-editor.json remains independent.

First city: 997 buildings, 1,772 in-frame trees, 232 clipped road pieces, 61 authored lamps/poles. Second city: 663 buildings, 1,810 trees, 174 road pieces, 62 authored lamps/poles. Both retain all 40 branch business identities, assigned artistically to mapped buildings; the source does not provide real business names or interiors.

Both use centered metre coordinates, source terrain elevations, preserved geographic footprints and courtyard holes, mapped water and green areas. Architecture uses existing textured Dakar PBR materials, softened edges, windows, cornices, awnings and signs. Most source building heights are estimates. Data licensing and source hashes are preserved in each city's artifact directory and public/maps license files.

The editor retains asset transforms, colors, replacement/import, roads, duplication, extensions, undo, and Codex proposals. New asset placement follows local terrain. Static display batching merges building surfaces by material and spatial cell; foliage uses spatial instancing. Editable sources remain separate, and native imported GLBs retain their materials. Street previews support WASD/arrows, Shift movement, drag look, terrain grounding, building collision, coastline boundaries, nearby shadows and distance fog. They are city inspection previews; the original game's full venue/economy/character systems remain on the original game route.

Verification in progress: importer isolation/regeneration tests, original editor/Codex regressions and batching ownership tests have passed. Production/browser evidence will be appended after verification.

Browser baseline before the distance-detail pass: both cities loaded all assets with zero texture failures and zero page exceptions; real W movement changed position; all three profile API reads returned the correct city; cross-city writes and unknown city keys returned 400. The full overview initially rendered 6.39M / 6.15M triangles and 1,261 / 1,126 draw calls. Street median frame samples were 100 / 83.3 ms on this Chrome session, so performance was not accepted as final.

Follow-up changes: 96m display cells with detailed nearby geometry and simplified distant footprint/canopy LODs; immutable foliage geometry shared across editable instances; large-map roads display in shared material batches while their original groups remain individually pickable; parks clipped to terrain triangles; adaptive camera near plane prevents distant pavement/park z-fighting. Added meaningful regression tests for shared foliage ownership, LOD batch ownership, source road picking and park clearance. Final optimized build/browser rerun pending.

Final verification passed October 21, 2026:
- Production next build, TypeScript and all routes pass.
- Import tests for both cities pass: deterministic regeneration, protected existing saves, all 40 business identities, actual GLB foliage names, object-to-terrain alignment and full-map duplication.
- Road conformance, source picking, grass clearance, material ownership, foliage geometry sharing, LOD ownership, original editor/Codex and original route-layout regressions pass.
- Browser editor: second-city move/undo and duplicate/undo pass; three-way city switching yields 2535 / 2830 / 485 objects with no draft mixing or page exceptions. Codex panel opens.
- Final browser previews load all 2830 / 2535 assets with no texture failures or page exceptions. W input moves 6.34 / 6.31 metres in 1.4 seconds. All three API reads return matching city identities; mismatched and unknown city writes/keys return 400.
- Chrome renderer: Intel UHD Graphics, ANGLE Direct3D11. At 1440x900, first/second overview: 360041 / 369520 triangles, 318 / 397 calls, versus baseline 6.39M / 6.15M triangles. Street: 493310 / 363306 triangles, 95 / 84 calls. Final 45-frame samples: median33.1ms /16.7ms, p90 33.6ms /33.5ms; adaptive pixel ratio .8 /1 at the sampled street positions. These samples are local observations, not an all-map or all-device frame-rate guarantee.
- Mapped grass uses its own procedural fine-grain texture; the source gradient no longer repeats as stripes. Existing original-city materials and source export files were retained.

Latest captures: output/playwright/topoexport-overview.png, topoexport-street.png, topoexport-building.png, topoexport-0e170d-overview.png, topoexport-0e170d-street.png, topoexport-0e170d-building.png; editor captures topo-first-editor.png and topo-second-editor.png. Raw reports: topo-preview-qa.log and topo-editor-qa.log in the same ignored output directory.

Scope: separate geographic city imports, editable businesses/buildings/trees/infrastructure/roads, source terrain, styled exterior architecture and walking inspection previews. The source contains no interiors; the original full game continues on its original route. Nothing was pushed or committed in this task.
