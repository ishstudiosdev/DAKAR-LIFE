# Expanded developer editor and Codex — verification

Completed October 21, 2026. `/dev/map` is a separate authoring view. The persisted baseline has 485 editable objects, 14 roads and one original area. Existing scenery is serialized, so deletions suppress the old fixed rendering rather than leaving ghosts. Legacy 51-object scenes migrate once; the environment marker preserves subsequent deletions.

Implemented and checked:
- Live Codex CLI integration with the existing ChatGPT sign-in. Two direct model checks produced exact selected-cafe movement/color proposals. Browser check verified prompt -> live proposal -> stale protection -> apply -> single-step undo. Map/road/area edits are validated structured data. The model runs read-only in an ephemeral scratch directory with shell, apps, web search and multi-agent tools disabled; it does not write project files.
- Browser workflow passed: existing tree move/delete/reload, electrical pole rotation, full current-map duplication (484 objects after the test deletion -> 968; roads14 ->28), Undo, adjacent blank area, road drawing via actual canvas clicks, numeric road shaping/width changes, persistent GLB import, project save, and original-map restoration.
- Physical road-node drag passed: node moved from (0,54) to (2.5,53.5); Undo restored it.
- Expanded game preview passed with a 432x144m world, new road, new house and imported model. Runtime reached ready with51 buildings, all40 original businesses and no texture failures. Baseline restored afterwards.
- Production build/type checks passed with all new API/routes. Final build includes area-union collision/ground fixes for L-shaped expansions.
- Unit/regression checks passed: test-codex-map.cjs, test-dakar-editor.cjs, test-dakar-city-layout.cjs and test-editor-batching.cjs. They cover invalid/hallucinated map operations, immutable inputs, road/map actions, ID stability, migration, duplicate/blank bounds, route/collision refresh, seam traversal, non-land gaps, original50 entrances, natural foliage shader preservation and native imported mesh preservation.

Captures inspected: output/editor-duplicated-map.png, output/editor-codex-applied.png, output/editor-road-handles.png, output/editor-expanded-game.png. Existing loader/shader warnings remain; no stable FPS claim is made. Desktop authoring was tested; mobile authoring was not playtested. Imported assets support self-contained uncompressed GLB up to32MB. Building details stay grouped; indoor layout editing remains separate. The QA GLB was removed after the baseline was restored.

Codex integration references: https://developers.openai.com/codex/noninteractive/ and https://developers.openai.com/codex/auth/ . User controls and save/import details: docs/map-editor.md.
