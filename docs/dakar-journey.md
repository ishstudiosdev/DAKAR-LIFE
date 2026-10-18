# Ma vie à Dakar

Open **Ma vie à Dakar** in `/game`. This is a local, French-language progression expansion on the `codex/needs-consequences` checkout. Existing characters keep their money, needs, homes and first-day quest. New progress begins with their next completed activity; past work is not invented.

## Six connected systems

1. **Careers:** commerce with Fatou, cooking with Tapha, tailoring with Ndeye, music with Wally, fishing with Mbaye, transport/mechanics with Mamadou. Existing shifts, city activities and successfully scored challenges contribute to associated paths. Four ranks at 0/3/9/18 completions; each rank reward is claimable once. Switching focus preserves all paths.
2. **Relationships:** trust from activities and one conversation per Dakar day. Three authored chapters per mentor at 3/7/12 completions. Choose community help or craft: the choices give different trust, status and cash rewards. The first chapter unlocks a business; later chapters unlock expansion. Trust also improves business receipts.
3. **Owned businesses:** six businesses anchored to existing premises. Pay for opening and supplies; choose neighborhood prices, regular service or signature orders. Perform 2/3/4 associated activities to fulfill an order, then collect its receipt once. Three business levels, fixed upgrade prerequisites and visible owner signs. These are local concessions in existing venues, not purchases of other players’ property.
4. **Recurring events:** four fictional neighborhood programs rotate every three UTC/Dakar days. Five matching activities earn a souvenir and rewards once per rotation. Matching businesses receive a demand bonus locked when an order is accepted. Events return; no streak loss or retroactive event completion.
5. **Projects:** choose one active community project, progress through related activities, buy materials or receive a friend’s contribution. Three projects add retained scenery/signs at their venues and award ordinary home furniture. Four personal milestones reward furnishing, business, hosting and community work.
6. **Social expression and cooperation:** host attaya once per Dakar day after furnishing and building trust; familiar NPCs appear at home. Generate a home invitation containing only public cosmetic/home data and a bounded project contribution. Import a friend’s invitation to walk around and rotate their saved home. Contributions apply once per friend/project. Home visits use a separate temporary renderer while the main world is paused.

## Persistence and trust boundary

Journey state is versioned under the existing player save. Activities carry completion receipts; business deliveries, event prizes, stories, personal rewards and project completion are guarded against replay. Histories, imported friends and receipts are bounded. Missing journey data initializes lazily. Career and relationship progress never decays offline.

Invitations are explicit copy/paste exchanges, not live hosting, shared authoritative world state or remote account synchronization. A new invitation updates a previously imported home. Imported JSON has size, field, color, furniture and coordinate validation; it cannot set wallet balances, account identity or arbitrary game state. As with the existing local player save, these local rewards are not authoritative multiplayer leaderboard scores. No database migration or new service is required.

## Browser work

The journal and visitor are dynamically imported. No new runtime dependency, image download, analytics service or background polling is added. The main Pixi ticker stops while the journal is open and when the document is hidden. World additions are retained/cached and rebuilt only when visible progression changes. The temporary visitor releases its own caches without clearing the main renderer’s shared pools. The journal has a contained scroll area, mobile navigation, keyboard focus handling, labeled controls and native progress indicators.

Checks: `node scripts/test-dakar-journey.cjs`, existing interior/needs/activity checks, `node node_modules/typescript/bin/tsc --noEmit`, and `npm run build`. `scripts/check-dakar-journey.js` is a Playwright CLI `run-code --filename` scenario using a dedicated test browser, with desktop/mobile captures and a saved-home visit. It intentionally seeds only that test browser.

Performance numbers from the build describe entry JavaScript, not total Pixi downloads or frame-rate guarantees. Browser traces on representative low-end Android hardware remain necessary before claiming a field performance improvement.

## Validation, 18 October 2026

- Production build and TypeScript passed. Next reports 189 kB first-load JavaScript for `/game`; this is not the total subsequently loaded game engine.
- Six complete career/business paths passed the pure transition tests, including replay guards, event boundaries, project rewards, invitations and old-save initialization. Existing interior, city, first-day, home-layout, keepsake and activity-reward checks passed.
- A dedicated Playwright browser at 1366×900 and 390×844 completed mentor choice, business opening/supplies, project donation, attaya, invitation import, a rendered/rotated home visit, navigation and persistence. No page errors or phone horizontal overflow occurred.
- `scripts/check-journey-gameplay.js` completed a real scored Sandaga challenge and a real timed city mission, verified both advanced the career/order, and verified one 1,800 VCFA business delivery. Its final run had no page errors. Earlier harness attempts hit existing input-count validation and a previous-run guard; the successful harness waits for the account and follows visible prompts.
- Captures: `output/playwright/journey-desktop.png`, `journey-business.png`, `journey-projects.png`, `journey-home-visit.png`, `journey-mobile-confirmed.png`. The initial mobile capture revealed preserved scroll position; page changes now reset the content scroll and all six navigation entries are visible on phones.
- The mechanical design detector reported one heuristic warning about the rank progress line (`border-top:3px`); these are flat progress steps, not accent borders on rounded cards.
