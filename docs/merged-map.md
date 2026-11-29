# Merged Map

Merged Map is the only open editor workspace: `/dev/map/merged`, with a walking preview at `/game/merged`. Previous map editor and preview URLs redirect to it. Original Dakar, Dakar 2, and Partner Dakar files remain archived in place, with an additional pre-merge checkpoint under `.local-data/checkpoints/merged-map-20261111/before`.

The merge uses Partner Dakar's shared draft revision `e7473341-e5b5-4403-b36f-9ea761b633c0` and GitHub branch `origin/codex/partner-city-active` at `b937ac9bc9030dc827138f0d73994a120e4a00e2`, fetched on November 11, 2026. The upstream city placements include procedural migrations in the branch's neighborhood modules; copying the JSON alone would omit those updates.

The saved result contains 514 objects, 35 roads, and 21 land areas. All 156 village objects are retained. It includes updated Yoff boats and coastline, Colobane assets, and Masalikul Jinaan. Three-way comparison found no conflicts. The village's custom land polygons, road surfaces, district, and local deletions are preserved. Overlapping upstream village ground is omitted in favor of the local polygons.

Saved map: `public/maps/merged-editor.json`. Reset checkpoint: `public/maps/merged-editor.default.json`. Shared draft: `.local-data/editor-sync/merged.json`. Import provenance and the itemized merge report: `public/maps/merged-source.json`. The GitHub rendering dependencies are isolated under `lib/merged-map-snapshot` so archived map artwork is preserved.

Validation: `node scripts/test-merged-map.cjs` checks village preservation, expected GitHub landmarks, unique IDs, model availability, imported asset hashes, and unchanged source map saves. The normal editor and shared draft tests also apply. No GitHub push is part of this operation.
