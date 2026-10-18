# Dakar Life: earnable luxury and city challenges

The **La belle vie** button opens the collection, 40 playable challenges and real score leaderboards. Every business owner offers a work challenge and relevant products. Existing city missions and furniture/garage/clothing flows remain available.

## Collection and reward rules

There are 69 collectible entries: 45 car editions, 18 boubous, two multi-floor mansions, two character auras and two flying companion drones. Every entry has both an earned éclat price and an earned mastery price. Buying equips the item; owned items can be equipped or put away without paying again. One car edition per model is allowed in the new collection.

Basic possessions remain useful. Prestige cars give additional income, prestige boubous improve XP/status, mansions improve recovery and income, auras increase XP/status, and drones improve income/XP and reduce challenge fatigue. Combined income, XP and status multipliers cap at 1.75. The Corniche villa has two selectable floors; the Almadies palace has three, with distinct floor palettes, stairs and an upgraded exterior. Auras and drones appear beside characters and their verified equipped collectibles appear in online social panels.

Currency paths:

| Resource | How to earn | What it buys |
| --- | --- | --- |
| VCFA | Work and scored challenges | Everyday needs, products and existing shops |
| Éclats | Challenge performance; optional fixed cash packs | Every collectible in the new luxury collection |
| Mastery | Score at least 500 in challenges; never purchased | Alternative payment for every collectible |

Challenge durations are 18/22/26 seconds for Discovery/Confirmed/Expert. Four lightweight mechanics cover rhythm, symbol memory, sorting and timing. Score is out of 1,000. Better precision and higher difficulty increase rewards. Below 200 points grants no éclats; mastery starts at 500 points. Money, XP and status now use each location's existing mission values, rather than one flat payout for the whole city. First expert scores of at least 900 grant 20 extra éclats at each location. Lifetime mastery milestones award the Sabar aura at 60, Teranga drone at 120 and Corniche villa at 240. Spending mastery does not reset milestone progress.

| Reward band | Locations | Perfect Expert éclats | Perfect Expert mastery |
| --- | --- | --- | --- |
| Everyday | Café service, errands, local help | 9 | 12 |
| Skilled | Surfing, garage, fashion, artisan and technical work | 15 | 15 |
| Creative/event | Radio, studio, design and club gigs | 24 | 21 |
| Headline | Grand Théâtre and Tour Diallo contracts | 36 | 30 |

Bands are derived from existing mission payout, XP and status requirements. They do not add a new entry restriction to scored mini-games. A perfect Discovery café run has base rewards of 650 VCFA, 20 XP and 4 status; the theatre offers 2,400 VCFA, 55 XP and 18 status before needs/equipment modifiers. Community work intentionally favors status: City Hall gives 12 status versus the garage's 6, while the garage pays more cash. The challenge screen shows an updated perfect-score preview for the selected difficulty and the collection activity cards show their reward bands and specialties.

New permanent collection ownership is separate from the older finite founder-edition stock/serial ledgers. The permanent play catalogue does not claim a finite global supply or mint founder serials. High prices, mastery goals, silhouettes, colours and perks distinguish its prestige editions. The older stock endpoints were not silently repurposed.

## Needs and NPCs

Work is denied below 20 hygiene, or below 10 hunger/energy. Hunger below 40 lowers pay; fatigue and neglected fun/social also affect work effectiveness. Challenge starting needs and luxury bonuses are locked when the server creates a run. Free meals, rest, showers, breaks and social recovery are available in the collection footer, with an eight-second care cooldown, so inability to pay cannot permanently block earning. NPC products cost server-managed VCFA and restore relevant needs.

## Payments and deployment

1. Apply the existing `supabase/schema.sql` to an appropriate Supabase project, then apply `supabase/migrations/20261017232740_progression_economy.sql` using the normal Supabase migration workflow. Review this migration before production rollout. It creates private progression accounts, scores and payment receipt tables, service-role-only transactional functions, a deduplicated leaderboard function, and a protected public equipped-appearance field on `players`.
2. Configure `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, server-only `SUPABASE_SERVICE_ROLE_KEY`, and the existing anonymous sign-in support. Back up the database as part of the normal rollout. The service key must never enter browser code.
3. Configure server-only `WAVE_API_KEY`, `WAVE_WEBHOOK_SECRET`, and the deployed HTTPS `NEXT_PUBLIC_APP_URL`. Register `/api/wave/webhook` for `checkout.session.completed` with the merchant account. Use a Wave key configured for this integration's bearer authentication. Complete merchant sandbox/staging checkout and reconciliation testing before opening real payments.
4. Build with `npm run build`, then run `npm start`. For explicit local-only durable demo progression use `npm run start:local`; data lives in ignored `.local-data/progression-v1.json`. `DAKARLIFE_DATA_DIR` can isolate QA data. Plain production mode refuses anonymous local progression without `DAKARLIFE_LOCAL_DEMO=1`.

Fixed packs: 1,000 FCFA buys 250 éclats +100,000 VCFA; 2,000 buys 600 +250,000; 5,000 buys 1,800 +700,000. The checkout accepts a pack ID, derives prices on the server and binds the signed reference to the authenticated player. The Wave return URL never grants currency. Timestamped raw-body HMAC, event type, payment status, currency and exact amount must all match before one atomic receipt transaction credits the account. Duplicate receipts do not credit twice. No real payment can occur in local demo mode.

This implements the integration, not a completed merchant activation: no credentials, live charge, production migration or merchant webhook registration is included in the repository change. Refunds, chargebacks, support tooling and provider reconciliation jobs require a separate operations workflow before a commercial launch.

Provider references: [Wave Checkout API](https://docs.wave.com/checkout), [Wave webhook signatures](https://docs.wave.com/webhook), [Supabase trusted user validation](https://supabase.com/docs/reference/javascript/auth-getuser).

## Authority and practical limits

The new wallet, inventory, challenge sessions, prices, rewards, equipped perks and payment receipts are server managed. Purchases use a row lock/version comparison in one PostgreSQL transaction; local mode uses a durable atomic file replacement and process lock. Leaderboards deduplicate players before limiting to 50 and separate difficulties. Raw scores receive no paid multiplier. There are no fabricated leaderboard entries.

The server derives scores from validated, ordered input traces and a seeded run, checks elapsed time and grants each completed run once. This prevents client-supplied reward totals and duplicate awards; it is **not bot prevention** or proof of physical key presses. Serious competitive release needs rate limiting, suspicious-run review and account recovery/linking. Anonymous browser identity can be lost if storage is cleared. A crash during a local file lock can require operator removal of that stale lock after verifying the process is stopped.

The pre-existing VCFA/save economy and legacy shops remain partly client managed. The progression bridge applies only new server reward deltas and preserves existing saved possessions. This is an incremental authority boundary, not a claim that every legacy game operation is cheat resistant. Existing shop spending is not yet a unified server-ledger operation. Newly equipped prestige bonuses are derived from the verified progression inventory.

## Browser budget and checks

Challenge and collection screens are dynamically loaded. The city renderer pauses behind both overlays and while hidden. Mini-games use a bounded 20 Hz UI update, retained graphics provide auras/drones, collection art is SVG, and no additional runtime libraries, shaders, models or texture downloads are required. Existing 1.5 DPR canvas cap, 45 desktop / 30 touch FPS budgets and static preview rendering remain in place. PostgreSQL WASM is a development-only SQL test dependency.

Run `node node_modules/typescript/bin/tsc --noEmit --incremental false`, the `scripts/test-*.cjs` suite, and `npm run build`. `test-progression.cjs` tests every seeded mechanic/difficulty, needs, pricing, milestones, rewards, repeat grants, local concurrency and Wave signatures. `test-progression-db.cjs` executes the migration in actual PostgreSQL via PGlite, checks role isolation, forged-appearance rejection, optimistic concurrency, duplicate receipt handling and leaderboard deduplication before limiting. Browser checks use isolated contexts, never the user's saved game.

For browser QA, stop any previous QA server, run `node scripts/prepare-progression-qa.cjs`, then set `DAKARLIFE_DATA_DIR` to the printed fixture directory and run `node scripts/start-local.cjs -p 3002`. Use Playwright CLI `run-code --filename=scripts/check-progression.js` and `run-code --filename=scripts/check-progression-mobile.js` in an opened browser session. The first script earns a real scored reward from zero, buys its first car, checks replay/needs rules and uses the explicitly seeded QA account for expensive visual coverage. The second covers touch timing, the other mechanics and owner work/products. The fixture grants no paid receipt and never modifies the normal local ledger. Reset the fixture before repeating the purchase-coverage script.

Verified for this implementation: all 32 `test-*.cjs` scripts, TypeScript, the optimized build, desktop gameplay and phone-sized touch/owner flows. The browser earned and spent real local challenge rewards (930/1,000 expert rhythm and 961/1,000 touch timing), checked low-hygiene denial/free recovery, displayed an actual leaderboard, equipped the new luxury types and rendered all three mansion floors without page errors. Rendering checks confirmed 1.5 DPR, the desktop/touch FPS ceilings and hidden-tab pause/resume. These are local browser checks, not a claim of live merchant settlement or an audit against bots.

## Every-activity E2E suite

`node scripts/prepare-all-activities-e2e.cjs` generates a browser runner and its manifest directly from the real catalogue. Run a separate optimized local server on port 3002 with `DAKARLIFE_DATA_DIR` set to the printed `output/all-activities-e2e` directory. In Playwright CLI, run `run-code --filename=output/all-activities-e2e/run-both-0.js` and save its UTF-8 output as `output/all-activities-e2e/result-both-0.log`. Then run `node scripts/report-activity-e2e.cjs --require-complete`. For shorter batches, prepare slices with `--offset=0 --limit=10`, then offsets 10, 20 and 30, saving each matching `result-both-<offset>.log`.

The suite visits every destination through the travel menu, approaches its owner, completes the timed mission and checks the exact quoted rewards and cooldown. Legacy mission timers use a controlled browser wall clock; the playable mini-games run for their real 18–26 second durations. It checks each activity's difficulty/reward preview, recorded input, score, currency and progression deltas, leaderboard entry and duplicate-completion protection. Twenty locations use keyboard input and twenty use touch pointer events. Each run uses isolated browser storage and an independent local wallet; it does not alter the user's save or call real payments. Two journeys run concurrently. Screenshots, a JSON result and a Markdown table are written under ignored `output/` paths.

`test-activity-rewards.cjs` separately verifies every activity at all three difficulties and all payout thresholds, including exact server settlement, higher headline payouts, community-versus-cash specialties and replay safety.

Completed validation for the activity reward update: **40/40 destinations, 40/40 timed missions and 40/40 scored mini-games**, with 20 desktop and 20 phone-sized journeys, all four mechanics and all three difficulty levels represented, zero failed cases and zero page errors. Every scored result was credited once and found on its leaderboard; every timed mission matched its displayed quote and enforced its cooldown. All 32 regression scripts, TypeScript and the optimized production build also passed. The full local evidence is in `output/all-activities-e2e/report.json`, `report.md` and per-location screenshots under `output/playwright/`.

## Cultural direction

The fictional challenges draw on Dakar's mbalax/sabar, hip-hop Galsen, wax/sagnsé, lamb preparation, ceebu jën, attaya, surf and seaside markets. They do not imply endorsement by performers or institutions. Cultural references informing the direction: [Africulturban's hip-hop arts programme](https://www.racsenegal.org/project/africulturban/) and [Cie Stylistik's sabar/hip-hop work](https://www.ciestylistik.com/suba).
