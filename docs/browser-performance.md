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

The restored car and boubou collections follow the same budget:

- Retain unchanged head, hair and shadow paths; rebuild when appearance,
  direction or blinking changes. Long hair still animates. Settled idle bodies
  breathe through transforms. The regression case for an idle afro avatar drops
  from 416 drawing calls on construction to one on the next unchanged update.
- Project each sculpted car body/paint/camera/heading once, retain its geometry
  while driving, and cache moving cars as small textures. All nine models can
  appear in traffic; the street scale keeps the complete body on asphalt.
- Render dealership previews only when the model, paint or camera changes,
  without a second continuous render loop. Clothing previews run at 20 FPS and
  stop in hidden tabs. Both previews cap resolution at 1.5.
- Reuse precomputed furniture bounds for interior fading. Update the React
  clock once per second when idle and four times per second during activities;
  suspend those clock updates while the tab is hidden.

Production browser checks observed approximately 28 FPS at 1440×900 / DPR 2
and 30 FPS at 390×844 / DPR 3. These are single test-browser observations, not
hardware performance guarantees. Resolution caps, hidden pause/resume and
camera rotation passed without JavaScript errors.

`scripts/check-collections.js` exercises legacy save migration, vehicle and
boubou checkout, captured edition speed/fuel, rotating/walking previews,
starting-outfit restoration and hidden preview pause. Checkout responses are
simulated in an isolated browser context so testing does not consume finite
stock. Real local stock persistence/concurrency uses temporary-directory
regression tests; local API availability is checked separately. Production
checkout retains the existing fail-closed behavior documented in the collection
notes.
