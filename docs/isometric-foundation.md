# DakarLife: isometric city architecture

The `/game` route runs a PixiJS isometric world after character creation. Outdoors, Dakar is **one connected 108 × 72 tile city**: the player walks from district to district, and taxis, the car rapide and a private car cover longer distances. There is no teleporting between neighborhoods. Two interiors, the player's home and Moussa's furniture showroom, are separate 10 × 10 scenes entered through their doors.

## Code map

| File | Role |
|---|---|
| `lib/isometric-world.ts` | District data, the city grid, coastline, pathfinding, ride planning, projection |
| `components/isometric/scene.tsx` | The Pixi scene: rendering, culling, movement, residents, vehicles, picking |
| `components/isometric/life-world.tsx` | Game HUD and state around the scene: needs, activities, shops, rides, sound |
| `components/isometric/travel-menu.tsx` | "Se déplacer": destinations and transport options with live fares |
| `components/isometric/character-rig.ts` | The Bitmoji-style character drawn in Pixi (player, sellers, residents, peers) |
| `lib/residents.ts` | Resident names, random looks and stable shopkeeper looks |
| `lib/sound.ts` | Synthesized Web Audio: footsteps, coins, ambience, horn, engine |
| `lib/home-layout.ts`, `lib/home-objects.ts`, `components/isometric/home-art.ts`, `home-editor.tsx` | Home interior, furniture placement and decoration |
| `lib/furniture-shop.ts`, `components/isometric/furniture-shop-panel.tsx` | Moussa's showroom |
| `lib/home-theme.ts` | Interior looks per rental, and the window view |
| `lib/daytime.ts` | Day/night lighting from the device clock |
| `lib/clothing-shop.ts`, `components/isometric/clothing-shop-panel.tsx` | Ndeye's outfits and fitting room |
| `lib/character-body.ts`, `lib/character-face.ts`, `lib/character-hair.ts` | Shared character drawing for the avatar and the in-world rig |
| `lib/social.ts` | Wave, phone and money-burst timing rules |

## The connected city

### Layout

Each district is authored in local 36 × 36 coordinates (`NEIGHBORHOODS`) and placed on a 3 × 2 grid (`GRID`, `origin()`):

```
 Almadies   │ Centre Ville Park │ Yoff
────────────┼───────────────────┼──────────────
 Sandaga    │ Plateau           │ Grand Théâtre
```

`DISTRICTS` holds every district translated into city coordinates: places, home lot, zones, props, trees, labels, roads, spawn and `bounds`. `districtAt(point)` tells which district a city tile belongs to. Moving between districts is just walking across their shared edge.

### Roads

Each district's streets are two-tile bands that run edge to edge across it. `BOULEVARDS` run along every seam between districts, so every district street meets a boulevard and the road network forms one connected graph. Roads are walkable for people; vehicles drive on roads only.

### Coastline

The Atlantic is defined once for the whole city, not per district:

- `isWater(x, y)`: 4 rows of sea along the north edge (`COAST_NORTH`), 4 columns along the east edge (`COAST_EAST`), and a quarter-circle rounding the north-east corner.
- `isBeach(x, y)`: land within two steps of the sea, so the sand follows the shore including the curve.
- The renderer draws 14 more tiles of open sea beyond the north and east map edges, so the water continues to the horizon.

Boats are the only props allowed on water. Tests enforce a continuous coast with no jogs, a beach along every shore tile, and every building on land.

### Walkability and pathfinding

`buildCity(homeHood)` precomputes a `CityMap`: `solid` and `road` flags per tile as `Uint8Array`s. Solid tiles are the map border, water, buildings, the player's home lot and props. All outdoor pathfinding uses that grid:

- `cityPath(map, from, to)`: walking route (4-neighbor BFS, no diagonal corner-cutting).
- `roadPath(map, from, to)`: driving route over road tiles only.
- `nearestRoad(map, from)`: the closest curb on foot, with the route to it.

Interiors keep the original `blocked()`/`findPath()` with furniture footprints.

### Home district

Character creation stores `player.neighborhood` (a district id). `resolveNeighborhood()` falls back to the old saved `location` name for earlier saves. The "Chez toi" building appears only on that district's home lot (`homePlace()`, included in `cityPlaces()`).

## Getting around

The 🚕 button opens **Se déplacer**: destinations grouped by district (every shop, landmark, home and car rapide stop), then the options for the chosen one. `planRide(map, from, kind, target)` returns the full trip as data: the walk to the pickup, the road route, the drop-off, the walk to the door and the fare. The menu quotes prices and times from it, and the scene plays it out.

| Mode | Fare | Behavior |
|---|---|---|
| 🚶 On foot | Free | Walk anywhere: tap the ground or a building, or pick a destination |
| 🚕 Taxi | `taxiFare(tiles)`: 500 + 20 per tile, rounded to 50 VCFA | Walk to the nearest curb; a yellow-and-black taxi drives in (`approachRoute`), honks, drives you to the curb nearest your destination, then you walk to the door |
| 🚐 Car rapide | 150 VCFA flat | Runs only between the six district stops (blue-and-yellow signs at each district's main crossroads); walk to the best stop, ride, walk on |
| 🚗 Own car | Free | Peugeot 504 sold at Garage Mamadou (Plateau) for 350 000 VCFA (`CAR_ID` in inventory); waits at the nearest curb |

Speeds come from `WALK_SPEED` and `RIDE_SPEED` (tiles per second). Fares are charged when booking. While a ride runs, taps are ignored, the HUD shows its stage, and the camera follows the vehicle with an engine hum.

## Rendering

- **Projection:** `project()`/`unproject()` map tiles to screen and back for four camera rotations. Characters stand on tile corners; vehicles sit half a tile over, so they keep to a lane of the two-tile road.
- **Static vs animated:** the scene rebuilds only when the camera angle, interior or home layout changes. Moving things (player, residents, vehicles) and the per-frame `animated` callbacks run on top: tree sway, stall pennants, wave foam and swash, bobbing pirogues.
- **Culling:** outdoor ground tiles are drawn into 12 × 12 tile chunks. After each rebuild, every static piece (chunks, buildings, trees, props, signs, labels) is registered with its padded bounds. Each frame, anything outside the viewport is hidden. The wave overlay redraws only visible water, pennants skip redraws while hidden, and residents are drawn only when on screen. Measured on a desktop: about 2.2 ms per frame with roughly a third of the city's pieces visible.
- **Building see-through:** buildings in front of the player fade so the character stays visible.

## Life in the city

- **Residents:** 3–5 per district (about 25 citywide), each with a unique Senegalese name and a random look from the character-creation palettes. They stroll to nearby open tiles and keep living while the player is indoors. They are local NPCs, not network players, and are never counted as "online".
- **Shopkeepers:** stand at their shop's door, wear the shop's colour, and keep a stable look derived from their name (`lookFor`). They are redrawn every tick so they can respond to the player.
- **Character art:** one shared vector drawing (`lib/character-body.ts`, `character-face.ts`, `character-hair.ts`) is used by both the creation avatar (`components/avatar/avatar.tsx`, SVG) and the in-world rig (`character-rig.ts`, Pixi), so the two always match. It covers skin tone, hair style and colour, eyes, outfit type and colour, accessories, build and height. Poses: idle, walk, sit, sleep, eat, wash, with front, side and back views; the rig blends smoothly between them.
- **Sound** (all synthesized, no files): footsteps while walking, a coin chime on every VCFA gain, and per-district ambience (Sandaga crowd and vendor calls, Almadies surf, Yoff birds and waves, Plateau traffic, Grand Théâtre sabar drums, Centre Ville fountain and birds). It switches as you walk between districts and is silent indoors. Audio unlocks on the first tap, and the 🔊 button mutes.

### Social animations

Gestures are layered on top of any pose. `characterBody({ gesture, gestureAmount, wavePhase })` moves the arms, and the rig eases each gesture in and out. The timing rules are pure functions in `lib/social.ts`.

- **Wave:** while the player walks, the nearest resident or shopkeeper within 3 tiles (`GREET_RADIUS`) who hasn't been greeted in the last 25 s gets a 1-second wave. They turn toward the player and wave back a quarter-second later.
- **Phone:** after 10 s standing still (`PHONE_AFTER`), the player takes out a phone, holds it at the chest and dips their head to look at it. After 30 s more (`PHONE_FOR`) it goes away, and the cycle repeats. Walking or any activity resets the timer. Sleeping characters never gesture.
- **Money:** whenever the balance rises, gold coins burst up from the character with the amount (`+7 200 VCFA`) floating above, fading over 1.6 s. Because it watches the balance, every income source triggers it. It is drawn above the day/night tint, so it reads clearly at night.

## Interiors

### The player's home

The 10 × 10 room has a fixed bed, fridge and shower, each with an approach point and a timed activity: rest, snack (500 VCFA), shower. Moussa's decor (sofa, table, potted palm, woven lamp) is placed, moved, rotated and stored through Aménager. The validation and save rules are in `lib/home-layout.ts`, and the lamp state is in `player.homeLights`.

**Themes by rental** (`lib/home-theme.ts`, keyed by `player.home`):

| Home | Walls | Floor | Extras |
|---|---|---|---|
| Chambre de bonne | Plain white | Cement with cracks and trowel marks | Woven straw *natte*, wall prints |
| Chambre en colocation | Pale blue | Grey-white tiles | *Natte* |
| Studio | Warm beige | Terracotta tiles | Patterned rug |
| Appartement | Sage | Wooden planks | Rug, wall TV |
| Villa | Cream with a gold wainscot rail | Marble slabs with veining | Rug, wall TV |

The room rebuilds when the rental changes, and the title reads *CHEZ TOI · <home type>*.

**Starter furniture** sits inside the room's fixed corner zones, so it never blocks walking or decoration:
- a nightstand with a lamp beside the bed;
- a kitchen counter with a gas burner and an attaya tea set;
- a potted plant by the shower;
- on the walls, a bookshelf with a radio, a wall clock, a calendar and coat hooks.

**Window:** looks out on the player's own district: its building colours, palms, and the sea for coastal districts. The sky follows the time of day, with stars at night.

**Front door:** on the y = 10 wall, faded when the camera cuts that wall away. Tap the door or its *Sortie →* tag, and the character walks to it and steps out into the city.

All interior art lives in `components/isometric/home-art.ts`. It is retained geometry rebuilt only with the room or camera, and follows the two visible walls at every angle.

### Moussa's showroom

Maison & Teranga, in Almadies, is a separate interior. The character walks to a display to see its details, and purchases go to the inventory. Leaving returns you to the storefront in the city. It keeps its own warm stone theme (`SHOWROOM_THEME`).

## Clothing shop

Ndeye's Atelier, in Sandaga (`lib/clothing-shop.ts`, `components/isometric/clothing-shop-panel.tsx`), sells four outfits from 5 000 to 8 500 VCFA: *Terracotta* (streetwear), *Teranga* (boubou), *Soleil* (sport) and *Plateau* (business).

- *Entrer dans la cabine* opens a fitting room with a mirror preview of the player's own avatar in the selected outfit. Previewing never charges.
- Buying adds the outfit to the wardrobe (inventory) and puts it on. An outfit already owned can be worn again for free, and outfits bought before the shop existed still count as owned.
- `clothingQuote()` checks affordability and ownership; `test-clothing-shop.cjs` covers it.

## Day and night

`lib/daytime.ts` turns the device's real local time into lighting. Keyframes are blended, so the light shifts gradually around each change.

| Phase | Hours | Look |
|---|---|---|
| Morning | 6:00–12:00 | Warm yellow sunlight |
| Afternoon | 12:00–18:00 | Bright, almost untinted |
| Evening | 18:00–21:00 | Golden-hour orange; lamps and windows start to light |
| Night | 21:00–6:00 | Deep blue; street lamps and about two-thirds of building windows glow |

- **How it's drawn:** every world piece is colour-multiplied by `worldTint()`. Night lights (lamp bulbs, pools of lamplight, lit window panes) are ordinary depth-sorted objects that are not darkened but fade in with the light level, so buildings and people in front of them still hide them correctly.
- **Interiors** dim only a little, because the indoor lights are on.
- **Street lamps** stand along the curbs across the city.
- **HUD:** the location pill shows the phase and time, for example *🌙 Nuit 22:00 · Sandaga*.
- **Preview any hour** with `?heure=21` in the URL, for example `/game?heure=19.5`.

## Saves and multiplayer

- Inventory, home layout, lights, balance, needs, job, outfit and `neighborhood` persist in `localStorage` (`dakarlife-player`, `dakarlife-character-v3`). Position resets to inside the home on load.
- When Supabase is configured, outdoor presence uses the single space `dakar-city-v1` with city tile coordinates. The showroom uses `shop:maison-teranga-v1`, and each home is `home:<player id>`. `player.location` follows the district you are standing in, so chat rooms and voice rooms are per district.
- The economy is still client-side demo behavior. See the deployment notes before enabling real money.

## Build setup

`next.config.ts` exports a function of the Next.js phase:

- `npm run dev` writes to **`.next-dev/`** (`PHASE_DEVELOPMENT_SERVER`).
- `npm run build` and `npm run start` use **`.next/`**.

So a production build can run while the dev server is up without breaking it. Before this split, both shared `.next`, and a build would leave the running dev server serving missing CSS. Both folders are git-ignored, and `tsconfig.json` includes the generated route types from both.

## Validation

```bash
node scripts/test-isometric.cjs       # city connectivity, roads, coastline, ride plans, rooms
node scripts/test-furniture-shop.cjs  # showroom routes, quotes, purchases, route home
node scripts/test-home-layout.cjs     # furniture placement, rotation, access, save migration
node scripts/test-home-art.cjs        # every home theme, walls, door, across camera/furniture rotations
node scripts/test-residents.cjs       # resident counts, names, spawns, looks
node scripts/test-rent.cjs            # daily rent rules
node scripts/test-daytime.cjs         # day phases, colours, smooth transitions
node scripts/test-clothing-shop.cjs   # outfit catalogue, affordability, ownership
node scripts/test-character-art.cjs   # 560 character combinations, pose transitions
node scripts/test-gestures.cjs        # wave and phone gestures, easing, none while asleep
node scripts/test-social.cjs          # greeting radius and cooldown, phone timing, coin counts
npm run build                         # production compile and type check
```

## Known limits and next steps

- **Art:** all art is procedural; an illustrated asset pass is still to come. The rounded coast corner shows tile steps.
- **Map edges:** the west and south edges simply end at the background.
- **Vehicles:** they don't collide with each other or with pedestrians, and the car rapide doesn't wait at stops for other passengers.
- **Gestures:** remote players (network peers) don't show gestures yet.
- **Mobile performance:** measured on desktop only; test on low-end Android before launch.
- **Voice:** room-based per district, with no distance attenuation.
