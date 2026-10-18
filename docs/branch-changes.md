# Branch changes compared with main

Branch: `codex/needs-consequences`.
Comparison baseline: remote `origin/main` fetched on 2026-10-18,
commit `122c65fbae6def90f7ac52c9ad343ef499155671`.
This is a cumulative branch inventory, not just the latest commit. It includes
20 earlier branch commits plus the changes delivered with this document.
Main is not merged or overwritten by this delivery.

## Gameplay and city already added on the branch

- **Needs have consequences:** low hunger, energy, hygiene, fun and social affect
  movement, earnings, XP or work eligibility. Need details explain thresholds;
  home recovery and free options, including eligible meal aid, prevent dead ends.
- **Rebuilt city:** six distinct districts, 37 indoor businesses and three outdoor
  destinations; shared collision footprints, connected routes, coastline-only
  beaches, destination travel, car/walk selection and removed painted crosswalks.
- **Recognizable places and interiors:** purpose-specific building identities,
  detailed facades, shaded themed business rooms, walkable entrances, owners,
  services and contextual activities. See the latest logo change below.
- **Characters and visibility:** repaired faces, rear heads and body scaling;
  outdoor occlusion silhouettes restricted to solid scenery instead of broad
  bounding rectangles. Interior silhouettes are now disabled (see below).
- **City feedback:** greetings, destination interaction, action audio, traffic,
  travel feedback, coastal activities and touch controls.
- **Cars and clothing:** sculpted vehicle collection and embroidered boubous,
  previews, owned-item selection, limited collections, tiers and migrations.
- **Playable progression:** Dakar-themed rhythm, sequence, sorting and timing
  mini-games across 40 destinations; difficulty and earning previews, varied
  location rewards, NPC work/trade, recorded scores and leaderboards.
- **Earnable luxury:** progression currency, prestige equipment, visible perks,
  mansion interiors/floors and corrected room labels.
- **Economy infrastructure:** server-validated challenge input traces, single-award
  settlement, local durable progression storage, optional database migration,
  authenticated progression endpoints and verified Wave receipt processing.
  Existing legacy VCFA spending is still partly client managed. Live Wave
  merchant settlement was not exercised by these local checks.
- **Browser performance:** capped canvas resolution (1.5 DPR), 45 desktop/30 touch
  FPS, hidden-tab pause, static building caches, retained peer/avatar/vehicle
  geometry and lazy-loaded overlays. No new model or texture downloads.
- **Regression coverage:** geometry, needs, economy, collections, travel,
  interiors and browser gameplay scripts; existing activity E2E evidence covers
  40 timed missions and 40 scored mini-games (20 desktop and 20 phone journeys).

## Added in this delivery

1. **Careers:** six paths with four ranks, activity-based progression and rank
   rewards. Switching paths preserves progress.
2. **Relationships:** six neighborhood mentors, three chapters each, trust,
   greetings and choices with different rewards.
3. **Owned businesses:** opening requirements, paid supplies, three pricing
   strategies, activity-driven orders, explicit delivery and three upgrade tiers.
4. **Recurring events:** four fictional neighborhood rendezvous rotating every
   three UTC days, compatible activities and claimable milestone rewards.
5. **Neighborhood and personal goals:** three community projects, visible world
   additions, furniture rewards, contributions and four personal objectives.
6. **Teranga and visits:** attaya gatherings, home guests, shareable home
   invitations, saved-home visits and bounded friend contributions.
7. **Contextual gameplay help:** small information icons beside money, movement,
   needs and missions, plus help on all six journal pages. French explanations
   open on click/tap; keyboard focus is contained, Escape closes help and returns
   focus, and the parent journal stays open. Tap targets are 44 pixels.
8. **One building identity logo:** remove the second fixed rooftop emblem while
   preserving facades and architecture. The remaining sign/icon grows to 1.6×
   on hover and returns to 1× on exit, with reduced-motion support.
9. **Interior NPC outline fix:** outdoor see-through silhouettes no longer draw
   over NPCs inside buildings.
10. **Browser-conscious journal:** lazy loading, paused background rendering,
    bounded save histories and safe cleanup of the secondary home-visit renderer.

The six journal systems are saved in the existing browser save. Invitations are
snapshots exchanged by the player, not live multiplayer sessions or server-owned
progression. Clearing browser data can remove this progress. See
[dakar-journey.md](dakar-journey.md) for rules and limitations.

## Verification

The journey delivery passed its six-path progression regression, relevant existing
needs/home/activity/interior tests, TypeScript and production build. Isolated
browser checks covered desktop/mobile journal pages, business supply/delivery,
mentor choices, projects, attaya, imported home visits, save reload and advancement
from both a scored challenge and a timed in-world mission. Earlier branch evidence
is recorded in the focused documents listed below; this does not claim those
long-running suites were all repeated for the small help/logo update.

The help update also passed nine contextual-help browser checks on desktop and
phone layouts, including keyboard focus restoration and nested Escape handling,
with no page errors or horizontal help overflow. The final production build and
148 building/camera geometry checks passed. Outdoor screenshots confirmed the
single logo enlarges on hover and restores its normal size afterward.

## Detailed references

- [Needs](needs-consequences.md)
- [City design](city-design.md), [interiors](business-interiors.md), [city life](city-life.md)
- [Cars](car-collection.md), [boubous](boubou-collection.md)
- [Progression, economy and activity E2E](progression-economy.md)
- [Browser performance](browser-performance.md)
- [Dakar journey](dakar-journey.md)

## Earlier commits unique to this branch

```text
516a641 feat(needs): add neglect consequences and free recovery
397f7c3 fix(characters): repair faces, rear heads and world scaling
a69abec feat(city): rebuild districts and connect activities to progression
3ef2ec3 feat(businesses): make every destination recognizable at a glance
86b9727 perf(browser): bound rendering cost and retain online character rigs
8d2e5f8 fix(city): remove painted crosswalk stripes from roads
b6763c2 feat(interiors): theme all 37 businesses with walkable shaded rooms
da47181 feat(city-life): add destination travel, action feedback and coastal activities
f3a451c fix(visibility): restrict silhouettes to projected solid scenery
9f09d4a test(city-life): cover browser travel, action audio and touch gameplay
532aff2 perf(browser): retain unchanged avatar and moving vehicle geometry
c3e106c feat(collections): restore sculpted cars and embroidered boubous
569b1ce fix(map): confine beaches to the outer coastline
f0ae204 feat(economy): add earnable luxury progression and verified Wave credits
7f80ad1 feat(gameplay): add Dakar mini-games, NPC trade and visible luxury perks
53a632e fix(luxury): match mansion room labels to equipped property
e9e6c95 test(gameplay): cover browser earning, luxury equipment and NPC flows
f921721 fix(characters): replace translucent occlusion tint with dim silhouettes
abda159 feat(activities): vary rewards by location and show earning previews
c501407 test(activities): exercise every location through work and scored gameplay
```

## Cumulative changed-file inventory

Tracked changes relative to the baseline plus new files included in this delivery.
The inventory excludes ignored local logs, build output and screenshots.
Reproduce after committing with `git diff --name-status 122c65fbae6def90f7ac52c9ad343ef499155671 HEAD`.

```text
.gitignore
PRODUCT.md
README.md
app/api/clothing/route.ts
app/api/progression/route.ts
app/api/vehicles/route.ts
app/api/wave/checkout/route.ts
app/api/wave/webhook/route.ts
app/layout.tsx
app/leaderboard/page.tsx
app/topup/page.tsx
components/avatar/avatar.tsx
components/game-provider.tsx
components/isometric/beach-site.ts
components/isometric/business-interior.ts
components/isometric/business-landmarks.ts
components/isometric/challenge-game.tsx
components/isometric/character-rig.ts
components/isometric/city-activity-list.tsx
components/isometric/city-building.ts
components/isometric/clothing-preview.tsx
components/isometric/clothing-shop-panel.tsx
components/isometric/gameplay-help.module.css
components/isometric/gameplay-help.tsx
components/isometric/garage-panel.tsx
components/isometric/journey-home-visit.tsx
components/isometric/journey-hub.module.css
components/isometric/journey-hub.tsx
components/isometric/life-world.tsx
components/isometric/luxury-hub.tsx
components/isometric/needs-status.tsx
components/isometric/npc-business-panel.tsx
components/isometric/player-social-panel.tsx
components/isometric/scene.tsx
components/isometric/travel-menu.tsx
components/isometric/vehicle-effects.ts
components/isometric/vehicle-preview.tsx
components/isometric/vehicle-rig.ts
components/progression-bridge.tsx
components/progression-provider.tsx
components/use-game-dialog.ts
docs/boubou-collection.md
docs/branch-changes.md
docs/browser-performance.md
docs/business-interiors.md
docs/car-collection.md
docs/city-design.md
docs/city-life.md
docs/dakar-journey.md
docs/needs-consequences.md
docs/progression-economy.md
lib/action-presentation.ts
lib/boubou-body.ts
lib/boubou-catalog.ts
lib/business-identity.ts
lib/business-interiors.ts
lib/character-body.ts
lib/character-direction.ts
lib/character-face.ts
lib/character-rear-head.ts
lib/character-visibility.ts
lib/city-activities.ts
lib/city-traffic.ts
lib/clothing-purchase.ts
lib/clothing-shop.ts
lib/cultural-challenges.ts
lib/dakar-journey.ts
lib/garage.ts
lib/home-theme.ts
lib/isometric-world.ts
lib/limited-clothing-store.ts
lib/luxury.ts
lib/multiplayer.ts
lib/needs-effects.ts
lib/npc-business.ts
lib/progression-auth.ts
lib/progression-store.ts
lib/progression.ts
lib/sound.ts
lib/vehicle-catalog.ts
lib/vehicle-mesh.ts
lib/vehicle-migration.ts
lib/vehicle-motion.ts
lib/vehicle-purchase.ts
lib/venues.ts
lib/wave-payments.ts
package-lock.json
package.json
scripts/check-all-activities.js
scripts/check-browser-budget.js
scripts/check-business-interiors.js
scripts/check-city-life-mobile.js
scripts/check-city-life.js
scripts/check-coastal-beaches.js
scripts/check-collections.js
scripts/check-dakar-journey.js
scripts/check-gameplay-help.js
scripts/check-journey-gameplay.js
scripts/check-progression-mobile.js
scripts/check-progression.js
scripts/load-ts.cjs
scripts/prepare-all-activities-e2e.cjs
scripts/prepare-progression-qa.cjs
scripts/report-activity-e2e.cjs
scripts/start-local.cjs
scripts/test-action-sound.cjs
scripts/test-activity-rewards.cjs
scripts/test-business-art.cjs
scripts/test-business-interiors.cjs
scripts/test-character-art.cjs
scripts/test-city-life.cjs
scripts/test-city.cjs
scripts/test-clothing-shop.cjs
scripts/test-dakar-journey.cjs
scripts/test-garage.cjs
scripts/test-gestures.cjs
scripts/test-isometric.cjs
scripts/test-limited-clothing.cjs
scripts/test-limited-vehicles.cjs
scripts/test-needs-effects.cjs
scripts/test-progression-db.cjs
scripts/test-progression.cjs
scripts/test-vehicle-art.cjs
scripts/test-vehicle-tiers.cjs
scripts/test-venues.cjs
supabase/migrations/20261017232740_progression_economy.sql
```
