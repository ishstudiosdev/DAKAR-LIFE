# DakarLife 2D Bitmoji-Style World Rewrite — Design

Status: Approved by user 2026-10-10. Ready for implementation planning.

## 1. Goal

Replace the entire 3D Three.js visual layer (built in the preceding
madbox-world-rebuild project) with a 2D, SVG-illustrated world in a
Bitmoji/Lagos-Life visual style: layered SVG characters, a flat illustrated
map of 6 zones connected by roads, and CSS-driven animation throughout. All
game logic (economy, needs, elections, cultural events, daily bonus, Wave,
Supabase, LiveKit) is explicitly out of scope and must not change — this is
a rendering-layer swap only.

## 2. What gets removed

- `components/world/` in its entirety: `world-6.tsx`, `platform-base.tsx`,
  `simple-character.tsx`, `npc-wanderer.tsx`, `locked-district-marker.tsx`,
  `character-preview.tsx`, `platforms/centre-ville.tsx`,
  `platforms/plateau.tsx`, `platforms/sandaga.tsx`, `platforms/almadies.tsx`,
  `platforms/yoff.tsx`, `platforms/grand-theatre.tsx`.
- `lib/world-data.ts`.
- npm dependencies: `three`, `@react-three/fiber`, `@react-three/drei`,
  `@types/three`.
- No other files are deleted. `game-world-3d.tsx` is not deleted but
  renamed (see §6).

## 3. What stays untouched

`components/game-provider.tsx` (needs decay, job salary wiring via
`lib/job-salary.ts`, economy, daily login, multiplayer sync), `lib/data.ts`,
`lib/events.ts`, `lib/needs-decay.ts`, `lib/job-salary.ts`,
`lib/multiplayer.ts`, `lib/supabase.ts`, `lib/supabase-admin.ts`,
`components/daily-bonus.tsx`, `components/cultural-events.tsx`,
`components/voice-room.tsx` (consumed as-is), `components/shell.tsx`,
`components/ui.tsx`, all of `app/*` routes except `app/game/page.tsx`'s one
import-path update, `supabase/schema.sql`, the Wave API routes, the LiveKit
API route. No game-logic file is modified by this project.

## 4. Avatar SVG system

- New `components/avatar/avatar.tsx` exports:
  ```ts
  type AvatarAppearance = {
    skinTone: string;
    outfitColor: string;
    hairStyle: "afro" | "braids" | "short" | "dreads" | "bald";
    hairColor: string;
    eyeShape: "round" | "almond";
    accessory: "none" | "glasses" | "chain" | "cap" | "earrings";
  };
  function Avatar({
    appearance: AvatarAppearance,
    size?: number; // rendered square size in px, default 40
    animation?: "idle" | "walk" | "talk"; // default "idle"
  }): JSX.Element
  ```
- Visual proportions follow the user's reference exactly: head ~45% of
  total height, egg-shaped and slightly wider than tall (per the user's
  reference verbatim — this doc previously said the opposite, "taller/
  narrower," which was this doc's own transcription error, corrected
  during the post-review fix pass; the implemented code always matched
  the user's actual wording, not this doc's mistaken paraphrase of it),
  stubby short arms/legs, no visible neck, overall character taller than
  wide. Eyes are two large ovals (white
  base + colored iris dot) spaced wide in the upper half of the face;
  eyebrows are two short thick curved lines colored by hair color; nose
  is a single subtle dot/curve; mouth is a simple smile arc; cheeks are
  two small soft pink circles.
- Hair geometry per style: afro = large circle behind/above the head,
  slightly bigger than the head itself; braids = 4–6 thin hanging
  rectangles; short = a thin cap shape hugging the head's top; dreads =
  3–4 thick rounded hanging rectangles; bald = no hair layer.
- Accessory is an optional extra layer drawn after hair: glasses (two
  small rings + bridge over the eyes), chain (a thin curve at the collar),
  cap (a simple brim+crown shape layered over/instead of visible hair),
  earrings (two small dots at ear height). `"none"` renders nothing.
- The whole thing is one `<svg viewBox="0 0 100 160">` (or similar fixed
  aspect) scaled via the `size` prop — same markup renders crisply from
  40px (on-map) to 200px (creation preview) since SVG is resolution
  independent.
- `animation="idle"` applies a CSS `@keyframes avatar-idle-bounce` (slight
  translateY oscillation) to the root `<g>`. `animation="walk"` applies
  `@keyframes avatar-walk-tilt` (alternating slight rotate/skew) instead.
  Both keyframes live in `app/globals.css`, referenced by class name.
- `Avatar` is the single rendering path used by: the map (player + NPCs +
  other online players), the character-creation preview, the top HUD's
  player badge, the profile panel, and chat message author icons. Voice
  room participant bubbles (`components/voice-room.tsx`) are explicitly
  left as their existing 2-letter-initial circles — out of scope, not
  named in the user's "same avatar everywhere" list.

## 5. Map and zone system

- New `lib/map-data.ts` replaces `lib/world-data.ts` with the same shape
  of information adapted to 2D:
  ```ts
  type ZoneId = "centre-ville" | "plateau" | "sandaga" | "almadies" | "yoff" | "grand-theatre";
  type Zone = {
    id: ZoneId;
    name: string;
    position: [number, number]; // SVG viewBox units
    radius: number;             // soft blob / clamp radius
    color: string;
    accent: string;
    description: string;
  };
  ```
  Same 6 zones, same names/colors/descriptions as the 3D version's
  platforms (direct carry-over, since none of that was 3D-specific
  content). `LOCKED_DISTRICTS` is rebuilt the same way as before (derived
  from `lib/data.ts`'s `locations`, excluding the 4 active base names:
  Sandaga, Plateau, Almadies, Yoff — 15 entries, positioned in a ring
  around the active zones). `platformByName`/`getPlatform`-equivalent
  helpers (renamed `zoneByName`/`getZone`) keep the same signatures and
  behavior, including the alias fix: `"Sandaga"` (the character-creation
  wizard's neighborhood option) resolves to the `"sandaga"` zone id
  (`"Sandaga Market"`), not to a missing lookup that falls back to the hub.
- `travelPath`/`clampToZone` are the direct 2D ports of the 3D versions'
  math (same star-topology-via-hub waypoint logic, same clamp-to-radius
  local-movement bounds), just dropping the unused third (`y`) coordinate.
- `components/map/map-2d.tsx` renders one `<svg>` canvas containing: a
  `<g>` per zone (from `components/map/zones/*.tsx`, one file per zone,
  each drawing that zone's illustrated ground shape + decorative props as
  flat-color SVG shapes — market stalls for Sandaga, office towers for
  Plateau, palms/beach for Almadies, boats/houses for Yoff, fountain/trees
  for Centre Ville Park, theatre building + colored lights for Grand
  Théâtre, mirroring the prop lists from the original madbox brief),
  `<path>` roads connecting the hub to each zone (and bonus: faint paths
  out to the locked markers, for the "visible on the horizon" curiosity
  effect), slowly-animated car rectangles along the main roads (CSS
  `offset-path` or a `<animateMotion>` SMIL loop — implementer's choice,
  whichever renders more reliably across mobile Safari/Chrome), the player
  `<Avatar>`, other online players' `<Avatar>`s, and locked-zone markers
  (grey blob + lock icon + "Bientôt" label — this time a plain SVG
  `<text>` element, not a DOM portal, so the Html-portal crash class of
  bug from the 3D build cannot recur here by construction).
- Viewport: the map's visible area pans (via an SVG `viewBox` animated
  with `requestAnimationFrame`/CSS transition) to keep the player
  centered, standing in for the 3D version's camera-follow. No isometric
  projection, so no camera-relative input rotation is needed — joystick/
  arrow-key directions map straight onto 2D axes.
- Mobile pinch-zoom and desktop wheel-zoom adjust a clamped scale factor
  applied to the map's outer wrapping transform (roughly 0.6×–2×),
  independent of the pan-to-follow logic.

## 6. Orchestrator (`game-world.tsx`, renamed from `game-world-3d.tsx`)

- Same component name `GameWorld3D`? **No** — renamed to `GameWorld` to
  match the file rename, since nothing 3D remains. `app/game/page.tsx`
  updates its one import accordingly (file path `./game-world` and import
  name `GameWorld`).
- The travel/position/action-panel state machine carries over near-verbatim
  from the 3D version (position, direction, pathQueue, arrivedAt, action,
  travel-to logic, needs HUD, minimap, map modal, action panel contents
  including the already-fixed job-based "Travailler" pay and the Boutique/
  Chat buttons) — only the rendered scene component changes, from the R3F
  `<Canvas>`-based `World6` to the SVG-based `Map2D`.
- Four logic fixes carried forward from the 3D build's final review, folded
  into this rewrite since the file is being rewritten anyway (not treated
  as new scope, but also not silently reverted):
  1. `travelTo` ignores new platform-click requests while `pathQueue` is
     already active (prevents retargeting mid-trip from producing a path
     that crosses open space from a stale origin).
  2. The waypoint-advance logic does not call `setPathQueue` from inside
     `setPosition`'s functional updater; it's split into two effects (one
     moves toward the current waypoint, a second — keyed off the resulting
     position — advances the queue when close enough), avoiding the
     StrictMode double-invoke skip risk.
  3. The needs-warning toast (fires once when a need first crosses below
     20%) is checked after every player-initiated action and after travel
     energy cost, not only inside the 60-second decay tick — via a shared
     `warnIfCrossed(before, after)` helper using the existing
     `needsThatCrossedWarning` from `lib/needs-decay.ts` (unchanged).
  4. A persistent small button reappears once the action panel is closed
     (and the player isn't mid-travel), reopening it for the current zone
     — so closing the panel is never a dead end.
- Each zone's defined player-spawn point (used as the final travel
  waypoint) is deliberately placed clear of that zone's decorative props
  in its `zones/*.tsx` file — e.g. not centered exactly on Grand Théâtre's
  building or Centre Ville Park's fountain — carrying forward the *intent*
  of the 3D review's "player spawns inside the building" finding without
  carrying forward 3D-specific code, since the zone art is being drawn
  fresh.

## 7. Character creation wizard

`character-creation-v2.tsx` keeps its existing step-shell/animation
infrastructure (the `motion.div` step transitions, `OptionGroup`
component, etc.) but its step order and content change to:

name → gender → skin tone → hair style → hair color → eye shape →
accessory → outfit → outfit color → job → background → neighborhood

- Face shape, body build, and height steps are removed entirely (no
  wizard step, no stored visual effect — matches the already-settled
  precedent from the 3D build that these don't visually render).
- Accessory becomes a real wizard step with a real SVG layer (previously
  it existed as a field but had no visual effect in either the detailed
  3D model or the simplified one).
- Job selection is re-added as its own step (it existed in the original,
  pre-3D-rebuild wizard; keeping it here is a continuity fix, not new
  scope — removing it would have silently regressed a working mechanic).
- The 3D rotating-preview canvas is replaced by `<Avatar size={200}
  animation="idle" />` wrapped in a CSS animation that gives a "rotating"
  impression appropriate to a flat SVG (a slow alternating horizontal
  scale/skew wobble — not a literal 3D spin, since the character has no
  back side to show).

## 8. Animation inventory (new `app/globals.css` keyframes)

- `avatar-idle-bounce` — subtle vertical oscillation, used whenever an
  Avatar's `animation` prop is `"idle"`.
- `avatar-walk-tilt` — alternating slight rotation/skew, used when
  `animation="walk"`.
- `avatar-preview-wobble` — the creation-preview's pseudo-rotation.
- `window-flicker` — subtle opacity pulse on building window shapes
  (Plateau towers, Grand Théâtre).
- `car-drive` — the loop driving each car rectangle along its road path.
- `stall-flutter` — a tiny rotation wobble on Sandaga's market-stall
  awning shapes.
- Smoke-from-chimney (mentioned in the user's animation list) is scoped to
  whichever zone has a chimney-bearing building in its illustrated props
  (likely Yoff's houses or Plateau); implementer's call on exact
  placement, using a simple rising-and-fading small circle loop.

## 9. Out of scope for this project

- Any change to game economy, needs, elections, cultural events, daily
  bonus logic, Wave/Supabase/LiveKit wiring.
- Voice room participant bubble styling (stays initials-based).
- Turning on real Supabase/Wave/LiveKit credentials (unrelated,
  configuration-only, already flagged in the original codebase audit).
- Server-side anti-cheat.
- The 12/15 locked-district count discrepancy between the user's original
  brief and the actual computed count — already resolved in the 3D
  project and carried forward unchanged (15, computed, not hardcoded).

## 10. Build verification

- Run `npm run build` after each major component is wired in (avatar
  system, each zone, the map composition, the orchestrator rewrite, the
  wizard rewrite), per the same discipline used in the 3D project.
- Build order: avatar system first (needed by everything else), then
  `lib/map-data.ts`, then the 6 zone components, then `map-2d.tsx`, then
  the orchestrator rewrite, then the character-creation wizard rewrite,
  then dependency removal + dead-file deletion, then a final full build
  and mobile-width manual playthrough (same checklist as the 3D project's
  Task 17, adapted: no joystick-rotation check needed since 2D movement
  has no camera-relative rotation to get wrong; add a pinch-zoom check).
