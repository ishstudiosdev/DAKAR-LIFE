# Browser rendering budget

Dakar Life remains a standard browser game using the existing WebGL renderer.
Its city and business landmarks are retained vector geometry, without external
model downloads or animations that rebuild buildings every frame.

- Render at up to 45 FPS with a fine pointer and 30 FPS on touch devices.
- Cap canvas resolution at 1.5 device pixels per CSS pixel. A DPR 2 or 3 screen
  no longer requires a full 2× backing buffer for this detailed city.
- Stop the renderer when the document is hidden and restart it on return.
  Passive needs decay already suspends while hidden.
- Cache scene serialization until inventory, layout, lighting, home or furniture
  inputs actually change, instead of serializing the same data every frame.
- Retain online character rigs by player ID. Update visible rigs in place,
  hide offscreen peers and destroy a rig only when its peer leaves or the scene
  rebuilds. Click handlers read the latest peer record.
- Keep character animation at 20 Hz with a retained time remainder; keep the
  existing static-scene culling and lazily loaded game renderer.
- Cache each static building and its landmark as a 1× texture, so ordinary
  frames draw a single building image instead of traversing all its vector
  parts. Rebuild these caches only with scene/camera changes. Keep animated
  characters, water and light overlays separate, and avoid a full-map texture.

The browser check uses isolated synthetic saves at desktop DPR 2 and mobile
DPR 3. It verifies backing-buffer resolution, observed render frequency,
hidden-tab pause/resume, camera interaction and the absence of production debug
hooks. Its observations describe the test browser, not a hardware benchmark.

Run a production build/server, then open an isolated Playwright CLI session and
run `scripts/check-browser-budget.js` with `run-code --filename=...`.
New interiors, textures and lighting should fit these same rendering budgets.

Business interiors use a single cached static shell and small cached furniture
groups at resolution 1. Their material color shader is baked into the shell,
with no animated or full-screen filters. Only the active room is constructed;
room caches and the shader are disposed on exit or camera rebuild. Material
patterns are generated locally, requiring no texture downloads or dependencies.

City life adds twelve retained road-traffic objects and simple silhouette
overlays. Cars freeze indoors and only visible cars redraw at 20 Hz; hidden
actors do not allocate a full second character rig. Hover transforms cached
signs at resolution 1.5. Action sound timers stop when muted/hidden and are
removed on completion. Scene teardown releases cached textures and renderer
global pools. No new game dependencies or downloaded animation/audio assets.
