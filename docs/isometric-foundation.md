# DakarLife: isometric foundation

## Moussa's showroom milestone

Maison & Teranga now has a separate playable 10×10 interior. Reach the storefront, choose Entrer chez Moussa, then walk among the four existing furniture models. Tap a display/price label or use Parler à Moussa to browse the accessible catalogue. The character walks to the display before its detail panel opens; the highlighted in-world model is the preview and the camera still rotates. Moussa is a named NPC behind a blocked counter. No synthetic online shoppers are added.

Product details show price, footprint, benefit, ownership and affordability. Successful purchases enter the existing inventory/reserve without overwriting home placements. A synchronous purchase guard prevents duplicate taps. The exit leads back to the same storefront; Rentrer pour aménager walks from there to the home entrance instead of teleporting home. Shop presence uses `shop:maison-teranga-v1`, separate from the street and private home. Configured-service multiplayer still needs multi-client verification.

`node scripts/test-furniture-shop.cjs` checks all display/counter/exit routes, room boundaries and obstacles, the route home, price quotes, duplicate/insufficient-funds rules and reserve persistence. Reloading still starts in the home, preserving the existing save behavior. Purchases remain local/demo economy behavior; this milestone does not add server-authoritative transactions, car sales, or clothing/café interiors.

## Home artwork and animation pass

The existing Pixi room now has retained decorative artwork in `components/isometric/home-art.ts`: stone floor variation and grout, a fringed geometric rug, projected windows and curtains, framed prints, skirting, bedding trim, sofa cushions and a striped throw, wood grain and a table runner. Contact shadows and room grounding add depth. The lamp's woven shade is detailed and its light is no longer hidden by the rug.

Wall artwork follows the two visible cutaway walls at each of the four camera angles. Purchased furniture details follow the saved layout and rotation. Decoration does not introduce obstacles, change prices, or alter save data. The character has a softened sitting pose, walking sway, closed sleeping eyes, and a cup that follows the eating hand. This remains procedural 2D art, not the final illustrated character asset set.

Run `node scripts/test-home-art.cjs` for finite geometry and static drawing-budget checks across all camera and furniture rotations, in addition to the existing navigation and layout suites. Static art rebuilds only when the room state or camera angle changes; it is not recreated on every animation frame.

## Usable furniture milestone

Placed sofas now offer a five-second seated rest that restores 25 fun. Tables offer a five-second snack for 500 VCFA that restores 30 hunger, with a meal on the tabletop and an eating animation at the reachable edge (chairs are not implemented). Woven lamps toggle a warm floor glow; their state persists in `player.homeLights`. Stored furniture cannot be used or cast light.

Tap a placed item to open the home action panel, or use Ma maison. The character finds a reachable perimeter tile before the action starts. Unreachable furniture reports a message without charging. Timed activities prevent overlapping actions; needs restore incrementally and remain capped at 100. Sofa poses follow the furniture rotation and all four camera angles. `test-home-layout.cjs` also checks approach paths and inaccessible items.

## Home decoration milestone

Moussa sells a sofa, table, potted palm and woven lamp. Owned decor can be placed, moved, rotated and stored through Aménager at home. The floor overlay previews valid/invalid footprints. Save commits the draft to the existing player save; Cancel discards it. Existing sofa owners migrate to the original sofa position once, while an explicitly empty saved layout keeps all items in storage.

Room walking uses the current furniture footprints. Validation protects the spawn, furniture approach points, exit and the player's reachable area. Starter bed, shower and fridge remain fixed. Decorations are limited to one of each catalog item; selling is not implemented. Run `node scripts/test-home-layout.cjs` for placement, rotation, ownership, migration, save and dynamic path checks.

## Character and home milestone

The player now uses a retained Pixi character rig with directional front/side/back rendering, walking, blinking, sleeping, eating and shower effects. Saved skin, hair, eyes, face shape, outfit, accessory and supported body/height values feed the rig. Sellers have independent appearance defaults. This is procedural character artwork; a full illustrated asset set is still a later art milestone.

Home objects have explicit footprints and reachable approach points. Tap a furniture label or its floor footprint, choose an action, and the character walks over before the timer and any charge start. Needs restore incrementally during the activity. The bed, fridge and shower have visible activity poses/effects. Purchased decor is arranged in decoration mode. The home action menu provides accessible buttons for all three objects.

The active `/game` route now loads the PixiJS world after the existing character creation flow. The previous SVG world is retained in source for reference. No save keys were deleted or reset.

## Implemented

- A 36 × 36 tile connected outdoor scene: four district areas around a central park.
- Four camera projections, pan, zoom, follow, inverse screen-to-world picking.
- Cardinal grid pathfinding around buildings and the central fountain.
- Starter room, home/exterior transition, named sellers at four stores.
- Existing saved skin, hair color/style and outfit color applied to the scene figure.
- Work countdown and salary, café purchase and hunger restoration, rest and hygiene.
- Clothing purchases update the avatar; furniture purchases persist in inventory and can be placed in the room.
- Existing needs decay, character creation, daily bonus and links to jobs, elections, chat and payments retained.
- Existing presence adapter receives tile coordinates in the separate `dakar-iso-v1` space. Homes have private presence spaces. Only real matching presence entries are drawn; no fabricated online crowd.

## Constraints and next milestones

This is the first engine prototype, not the final illustrated art pass. District names mark continuous areas; those districts are not yet fully populated. The monument, richer street scenery, illustrated four-direction avatar artwork, complete facial customization, clothing/café interiors and car gameplay remain to build. The garage clearly labels its unavailable vehicles.

The voice integration remains room-based; distance-based voice attenuation is not implemented. Networked economy and multiple-client presence require configured services and end-to-end verification. Purchases currently use the existing local game provider. The inherited backend synchronization limitations are unchanged.

Player position resets to the starter room on page load; inventory, decoration layout and economy persist through the existing save system. Starter appliances have fixed positions; purchased decor can be arranged. Procedural geometry is an initial asset implementation and must be replaced or detailed against the approved visual references before expanding content.

## Validation

Run `node scripts/test-isometric.cjs` for camera projection round trips, all shop-to-shop routes, collision avoidance and room boundaries. Run `npm run build` for production compilation and types. Stop the dev server before building because both use `.next`; run `npm run start` to inspect the production result.
