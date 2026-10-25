# Browser rendering

Production measurements before and after this change:

| Scenario | Before mean frame | After mean frame | Before home draw calls | After home draw calls |
| --- | ---: | ---: | ---: | ---: |
| Desktop home | 21.39 ms | 17.75 ms | 473 | 155 |
| Mobile viewport home | 16.86 ms | 16.76 ms | 473 | 155 |
| City street | 51.69 ms | 52.83 ms | — | — |

The home uses 67% fewer draw calls in the sampled frame. Desktop home mean frame time improved about 17%; the mobile viewport remains near the display refresh limit. The city street sample shows no measured speed improvement. These are three-second samples in one headless browser, not hardware-wide guarantees.

Use **Balanced** for normal play or **Battery saver** on slower laptops and phones. **High detail** keeps the longer street view, higher resolution, full-rate home shadows and optional ambient occlusion. The graphics choice is saved in this browser.

Home furniture and fixed architecture are batched by compatible PBR finish and interaction identity. Authored colours are stored in vertex attributes; triangle geometry, UVs and click surfaces are preserved. Moving cutaway walls and animated characters remain independent. The base home has a checked budget of 120 estimated static material draws and 60,000 triangles. The batching test measures 97 draws and 52,524 triangles for that fixture.

Balanced home rendering caps pixel ratio at 1, uses a 1024px shadow map, and caches shadows. Moving characters refresh shadows more often than idle rooms; wall changes and newly loaded characters refresh them immediately. High detail retains the 2048px map and updates shadows each frame. Hidden homes stop rendering, release held movement input and reset the movement clock before resuming. Teardown releases cloned avatar textures while borrowed furniture maps remain owned by their material library.

Street camera clipping matches its fog range: 180m for Balanced and 110m for Battery saver. High detail retains 330m. Overview mode uses a 600m camera range so the complete map remains available. High-detail post-processing is imported and allocated only when selected on desktop, then disposed when a lower preset is selected.

Measurements use production builds, a fixed city spawn, Balanced graphics, a 1440×1000 desktop viewport and a 390×844 mobile viewport in the same headless browser. The mobile result is viewport emulation, not a measurement on a physical phone. Actual frame rates depend on the browser, GPU, map and display. Raw measurements and captures are in `artifacts/browser-performance`.

Verification includes geometry and tint-safe batching, click identity, independent walls, resource ownership, navigation through all rooms, nap/stand actions, quality switching, overview range, background pause/resume and the high-DPI rendering budget. Run `node scripts/test-home-render-batching.cjs`, `node scripts/test-home-3d-plan.cjs` and `node scripts/test-home-room-art.cjs` for the focused geometry/navigation checks.
