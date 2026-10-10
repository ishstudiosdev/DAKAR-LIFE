# DakarLife 3D World Rebuild — Madbox-Style Visual Overhaul

Status: Approved by user 2026-10-10. Ready for implementation planning.

## 1. Goal

Replace the current single-street 3D scene (`components/dakar-scene-3d.tsx`) with
a madbox.io-inspired world of 6 distinct elevated low-poly platforms connected by
bridges, a fixed isometric camera, a simplified character model, and a reworked
HUD. Close two known game-logic gaps (needs decay, job-based pay) as part of the
same pass, since both touch the files this rebuild already modifies.

## 2. Visual reference

madbox.io style: bright saturated low-poly, simple clean geometric shapes,
isometric 45° camera looking down, small cute character models, smooth
animations, each area feels like its own island. Applied with a warm
Senegalese palette (golds, deep greens, ocean blues, terracotta reds) and a
warm golden directional light from the top-right (African afternoon sun).
Soft shadows, light distance fog.

## 3. World scope

- 6 fully-built platforms: **Plateau**, **Sandaga Market**, **Almadies**,
  **Yoff**, **Centre Ville Park**, **Grand Théâtre**. These replace the
  current single street scene as the entire playable starting area.
- The other 12 existing districts (from the current `WORLD_DISTRICTS`) are
  **not deleted from data** — they render as small, dim, distant islands
  with a lock icon and a "Bientôt" (coming soon) label, visible on the
  horizon and on the minimap, to create curiosity. Clicking one shows a
  toast ("Bientôt disponible !"); the existing taxi/350 VCFA fare flow is
  preserved and re-pointed at these 12 for when they're built out later —
  it does not apply to the 6 active platforms.
- Centre Ville Park is the **social hub**: central position (all bridges
  converge there), most inviting prop density (fountain, benches, lights),
  intended as the natural gathering spot for chat/voice.
- Grand Théâtre shows **visible colorful stage/billboard lights at all
  times**, including daytime — an exception to realistic lighting, in
  service of the "entertainment and excitement" feel.

## 4. Scene architecture

- One persistent `<Canvas>` (no mount/unmount per platform). All 6
  platforms are `<group>` instances positioned as islands in one
  coordinate space, joined by simple bridge/path meshes.
- New file layout:
  - `components/world/world-6.tsx` — top-level scene, composes platforms,
    camera rig, lighting, fog, bridges, locked-district markers.
  - `components/world/platforms/plateau.tsx`
  - `components/world/platforms/sandaga.tsx`
  - `components/world/platforms/almadies.tsx`
  - `components/world/platforms/yoff.tsx`
  - `components/world/platforms/centre-ville.tsx`
  - `components/world/platforms/grand-theatre.tsx`
  - `components/world/locked-district-marker.tsx` — reusable distant
    "Bientôt" island marker for the remaining 12 districts.
  - `components/world/simple-character.tsx` — shared character model
    (see §6), used in-world, for NPCs, and in character creation.
  - `components/world/npc-wanderer.tsx` — demo NPC wander behavior.
- `components/dakar-scene-3d.tsx`, `components/stylized-character.tsx`,
  `components/game-world-v2.tsx`, `components/starter-room.tsx` are
  deleted. `components/character-3d.tsx` is deleted; character creation
  imports `simple-character.tsx` directly.
- `app/game/page.tsx` continues to import `game-world-3d.tsx` (file name
  unchanged to avoid churn in the route), which now mounts `world-6.tsx`
  instead of the old scene and hosts the reworked HUD/action panel.

## 5. Camera

- Fixed isometric angle (~45°, elevated, slight rotation for a
  classic island-game look). No orbit/rotate/zoom controls.
- Target position = player's world position + constant offset.
- Camera position each frame = `lerp(currentCameraPos, targetPos, factor)`
  for smooth lag-follow (no snapping).
- Rationale: matches the reference aesthetic, and avoids accidental
  camera drags on mobile touch.

## 6. Character model (`simple-character.tsx`)

- Body: cylinder, material color = player's chosen outfit color.
- Head: sphere, material color = player's chosen skin tone.
- Hair: small swappable geometry (box/sphere/cone primitives) selected by
  the player's hairstyle choice from character creation — no new hair
  assets, just primitive variants.
- Walk animation: vertical bob + slight body tilt/waddle, driven by a
  `useFrame` sine function keyed to movement speed.
- Idle animation: slow scale pulse on the torso (breathing).
- Soft blob shadow via `<ContactShadows>` under the character.
- This single component is used for: the player in-world, the live
  preview in character creation (replacing the old `character-3d.tsx`/
  `stylized-character.tsx` preview), and NPC/demo-player rendering
  (recolored).

## 7. Movement model

Two tiers:

1. **Local movement within the current platform** — WASD/arrow keys on
   desktop, virtual joystick on mobile. Position is clamped to the
   current platform's bounds (a simple radius or box check). The
   joystick must feel responsive: direct position-delta mapping each
   frame, no input smoothing/dead zone large enough to feel laggy —
   tune for immediate directional response since this is the primary
   mobile input method for most players.
2. **Travel between the 6 platforms** — click/tap a different platform
   (or the bridge leading to it) sets a walk target: an entry waypoint
   on the bridge, then the platform's default standing point. Character
   walks the path automatically (walk animation plays), camera follows
   throughout. This travel is **free** (no VCFA cost) for the 6 active
   platforms. Clicking a locked (12-district) marker shows a toast only;
   no travel occurs.
- On arrival at a new platform (local or the previous location), show a
  brief, subtle location-name notification/toast (e.g., "Sandaga
  Market") so the player always knows where they are. This fires for
  both initial load and inter-platform travel.

## 8. Props, instancing, and per-platform content

All prop geometry is primitive-built (no external model assets), per
platform:

- **Plateau**: 3–5 box buildings at varied heights, a flag prop on the
  tallest, canvas-generated "window" texture. Navy/grey tones.
- **Sandaga Market**: 8–10 small stall cubes with flat awning planes,
  instanced via `<Instances>`. Orange/yellow/red tones, densely packed —
  the most visually busy platform.
- **Almadies**: 3 curved-ish modern buildings (simple capsule/box
  combinations), 4 instanced palm trees (cylinder trunk + sphere
  leaf-cluster), beach chair props, visible ocean plane below the
  platform edge. Turquoise/white tones.
- **Yoff**: 5 small wooden house boxes, 2 simple boat shapes (flattened
  capsule/box hull), hanging net prop (plane with a grid texture). Warm
  brown/blue tones, calmer prop density than Sandaga.
- **Centre Ville Park**: circular fountain (cylinder + particle-ish
  water plane), 6 instanced trees, 4 benches, path lights that glow
  (emissive material, visible day and night). Green/gold tones. Highest
  "gather here" framing — open central clearing.
- **Grand Théâtre**: one large curved building, a colorful billboard
  (emissive plane with a gradient/canvas texture), stage lights that are
  **always visibly lit** (emissive point lights + glow), regardless of
  time-of-day lighting elsewhere. Purple/gold tones.
- Repeated elements (trees, stalls, benches, boats) use drei's
  `<Instances>`/`<Instance>` to keep draw calls low.

## 9. Performance

- Triangle budget: roughly ≤6k triangles per platform × 6 ≈ 36k total,
  under the 50k hard cap, leaving headroom for bridges/characters/NPCs.
- LOD: simple distance-based detail drop via `useFrame` — platforms that
  aren't the player's current/nearest one render fewer tree/prop
  instances, flat-shaded materials, and disable their shadow casting.
  No `<Detailed>`/multi-mesh LOD system needed at this scene scale.
- Lighting: one directional light (warm, top-right, golden) with a
  capped shadow-map resolution sized for mobile; soft PCF shadows.
- Fog: `scene.fog` tuned to fade in just past the far platforms, both
  for depth and to soften the locked-district markers on the horizon.
- The whole `world-6.tsx` canvas is lazy-loaded (dynamic import, as the
  current scene already is) behind a loading screen.
- Target: 60fps on iPhone-12-class hardware.

## 10. NPCs (demo "other players")

- 3–5 `simple-character.tsx` instances per platform, recolored (muted/
  distinct from the player), rendered via `npc-wanderer.tsx`.
- Behavior: every few seconds, pick a random point within the platform's
  bounds, lerp toward it (walk animation while moving), idle in between.
  No real pathfinding needed — platforms are small, open, obstacle-light
  islands.
- This same rendering slot is what real Supabase presence will later
  drive — swapping the random-wander position source for live
  `lib/multiplayer.ts` positions is a future, separate change; no
  parallel "real player" renderer needs to be built now.

## 11. HUD and action panel (in `game-world-3d.tsx`)

- Top-left: player name + current location name.
- Top-right: VCFA balance in gold, "+" shortcut to `/topup` (unchanged
  from current behavior).
- Bottom: 5 need bars (hunger/energy/fun/social/hygiene) with emoji
  icons. Any bar whose value drops below 20% gets an urgent red pulse
  animation on that specific bar, and triggers a one-time warning toast
  when it first crosses below the threshold (not repeated every tick).
- Bottom-right: minimap showing all 6 active platforms as small colored
  dots (color-matched to each platform's palette) plus the 12 locked
  districts as dim/grey dots; current platform is highlighted.
- Center-bottom: "Action" button, visible only once the player has
  arrived and settled at a platform (not while mid-walk/travel). Tapping
  opens the existing slide-up `ActionPanel` pattern.
- Location-arrival toast (per §7) is a separate, smaller transient
  notification from the need-warning toasts — both can coexist without
  overlapping (stack or sequence them).

## 12. Action panel contents

Large colorful buttons, shown per platform (buttons available may vary
slightly by platform context, but the core set is):

- **Travailler** — pays the salary for the player's currently selected
  job (see §13), not a flat amount.
- **Manger** — costs VCFA, restores hunger.
- **Dormir** — free, restores energy, takes in-game time.
- **Explorer** — discovers a random event (reuses existing event system
  from `lib/events.ts`).
- **Chat** — opens the existing `/chat` location-based chat (currently
  an orphaned route with no nav entry; this becomes its first real entry
  point).
- **Voice** — joins the location's `voice-room.tsx` LiveKit room
  (already built; currently only reachable via the old action panel).

## 13. Game-logic additions

- **Needs decay**: in `components/game-provider.tsx`, a `setInterval`
  fires every 60 seconds (while the provider is mounted) and decays all
  5 needs (hunger/energy/fun/social/hygiene) by a small fixed amount
  each, clamped at a floor of 0. Interval is cleared on unmount. This
  drives the red-pulse/warning-toast behavior in §11.
- **Job-based salary**: `ActionPanel`'s "Travailler" action reads
  `player.job`, looks up that job's salary from the existing jobs data
  in `lib/data.ts` (already has per-job salary numbers used by
  `app/jobs/page.tsx`), and calls `earn(salary)` instead of the
  hardcoded `earn(5000)`. If `player.job` is unset, fall back to the
  lowest-tier job's salary (not a hardcoded magic number).

## 14. Deletions

- `components/dakar-scene-3d.tsx`
- `components/stylized-character.tsx`
- `components/character-3d.tsx`
- `components/game-world-v2.tsx`
- `components/starter-room.tsx`

All replaced/superseded by `components/world/*` as described above.

## 15. Build verification

- Run `npm run build` after each platform is wired into `world-6.tsx` to
  catch type/runtime errors early, per the user's explicit request —
  not just once at the end.
- Build order: Centre Ville Park first (the hub, simplest to validate
  camera/character/HUD against), then Plateau, Sandaga, Almadies, Yoff,
  Grand Théâtre, then bridges/locked-district markers, then the
  needs-decay/job-salary logic, then a final full build + mobile sanity
  check of the joystick.

## 16. Out of scope for this project

- Turning on real Supabase/Wave/LiveKit credentials (separate,
  configuration-only task from the earlier audit).
- Server-side anti-cheat for the economy.
- Any of the other 12 districts beyond their locked-marker appearance.
- Wave top-up client/DB balance resync gap (separate task).
