# Original Dakar: district redesign evidence

Local work only. No commits or GitHub pushes. Separate imported cities retain their saved map data and default renderer behavior.

## Design and delivered behavior

The north is Teranga Residential: sixteen homes, warmer sand, brick paving, muted olive gardens and earth-toned facades. The southern duplicate is a distinct downtown containing all forty original business identities, divided into Les Saveurs Dining, Sandaga Avenue Retail, Plateau Offices/Civic and Les Arts Culture/Leisure. Forty copied businesses were removed rather than treated as extra homes. The map has ten connected streets, eight editable ground areas and three lawn gardens.

Residential sidewalks are four metres wide; downtown sidewalks are five. Buildings stand at least 0.75m beyond the complete sidewalk envelope, and lamps occupy the curb furnishing strip. The protected walking strip is at least 2.8m north and 3.8m south. Every existing home/business entrance remains reachable from the spawn.

Full curb blocks, including their corners, are clipped at street junctions and bends. The rotated-block intersection fixture initially exposed eight overlapping curb pairs and now reports zero. Zero-length road segments are handled.

The editor has explicit 45-degree camera rotation, top and angled views, surface presets, color tint, PNG upload and tile size in metres. Edits use the existing Undo, browser-draft and Save to project flow. Original Dakar streets are split geometrically at area boundaries so a district's texture does not spill into a neighboring district. Grass lawns have independent editable surfaces. Camera controls and surface panels are scoped to Original Dakar.

The game shows authored neighborhood names while walking. Both the editor and city overview frame the two connected halves. Original building batches remain visible at overview distances, while trees retain their lightweight distance models. The larger game overview uses a farther fog range and a higher near clip plane to keep the north readable and reduce distant road depth artifacts.

## Assets and persistence

Five real CC0 Poly Haven albedos are included: sand, warm brick paving, cool concrete paving, grass and asphalt. All are 512x512 JPEG, totaling 224,757 bytes. License, source URLs, hashes and API credit are in public/materials/dakar-neighborhoods/manifest.json and LICENSE.md. Contact sheet: materials.jpg. Importer: scripts/source-neighborhood-materials.py.

The saved map is public/maps/dakar-editor.json. Original two-area browser drafts migrate once through applyDakarDistrictDesign; designVersion:1 preserves subsequent edits. The migration also marks regenerated scenery environmentVersion:1 so legacy props do not reappear in new walking corridors. Imported cities do not migrate. The original map backup is output/map-backups/dakar-before-districts.json. The source map contained no custom uploaded models or textures.

## Verification

- Production Next build and type checking passed; final overview adjustment is checked in the rebuilt preview.
- node scripts/design-dakar-districts.cjs: forty businesses south, sixteen homes north, no building overlap, clear entrances/sidewalks, one connected road graph, pure/idempotent migration.
- node scripts/test-dakar-districts.cjs: full curb endpoints avoid crossing asphalt, finishes stop at district edges, UVs use physical metres, borrowed materials survive disposal, original buildings remain visible at overview distances, all fifty-six destinations have walkable routes.
- node scripts/test-road-curb-joins.cjs: zero overlapping curb rectangles across right-angle/diagonal junctions and bends.
- node scripts/test-editor-city-batch.cjs: existing batch transforms, instances, picking sources and resource ownership retain their behavior.
- Browser UI: camera rotation, top/angled views, surface preset, tiling, real PNG upload, undo and sidewalk width edits passed. Mobile viewport 390x844 has no document-width overflow.
- Production browser: full map/editor load, camera rotation, actual walk from residential spawn to Cafe Teranga, Dining district label, cafe entry and return outside passed, with no JavaScript errors or material load failures. Street orbit was exercised with a real mouse drag. Raw gameplay diagnostics: gameplay.json.

## Captures and rendering observations

editor-overview.png contains the complete map with buildings visible. editor-mobile.png is a viewport-emulation check, not a physical-phone performance test. game-residential.png, game-overview.png, game-downtown.png, game-downtown-rotated.png, cafe-interior.png and game-mobile.png document the gameplay path.

Final production editor overview at 1600x1000: 213 draw calls, 996,298 triangles and 90 textures. This whole-city editing view retains all fifty-six detailed buildings, so its triangle/texture counts exceed the usual active-street budgets. Stable downtown street sample at 1440x1000: 317 draw calls and 206,814 triangles; a rotated street view reaches 543 calls/497,462 triangles. These are single-browser observations, not frame-rate guarantees. The initial residential snapshot occurred during avatar loading and is not a valid timing benchmark. An earlier 96-call editor run was discarded because it hid distant buildings.

## Controls

Editor: View arrow buttons rotate; Top view and Angled view switch framing. Right-drag orbits; wheel zooms; middle-drag pans. Neighborhood surfaces in the inspector selects an area, surface, tint, texture and tile size. Select a road to change Sidewalk width. Save to project persists the authored map. Game: WASD/click to walk, drag to rotate, E to enter, City view for the full map.

Final rebuilt-preview check passed: complete city overview uses a1008m far range with scaled fog and a2m near clip; street returns to180m. Updated overview/residential captures have loaded characters and no material failures.

