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
- **Shopkeepers:** stand at their shop's door, wear the shop's colour, and keep a stable look derived from their name (`lookFor`).
- **Character rig:** a scaled copy of the SVG avatar in `components/avatar/avatar.tsx`, covering skin tone, hair style and colour, eyes, outfit type and colour, accessories, build and height. Poses: idle, walk, sit, sleep, eat, wash, with front, side and back views.
- **Sound** (all synthesized, no files): footsteps while walking, a coin chime on every VCFA gain, and per-district ambience (Sandaga crowd and vendor calls, Almadies surf, Yoff birds and waves, Plateau traffic, Grand Théâtre sabar drums, Centre Ville fountain and birds). It switches as you walk between districts and is silent indoors. Audio unlocks on the first tap, and the 🔊 button mutes.

## Interiors

**Home.** The 10 × 10 room has a fixed bed, fridge and shower, each with an approach point and a timed activity: rest, snack (500 VCFA), shower. Moussa's decor (sofa, table, potted palm, woven lamp) is placed, moved, rotated and stored through Aménager. The validation and save rules are in `lib/home-layout.ts`, and the lamp state is in `player.homeLights`. Decorative artwork lives in `home-art.ts` and follows the two visible walls at every camera angle.

**Moussa's showroom** (Maison & Teranga, Almadies). This is a separate interior: the character walks to a display to see its details, and purchases go to the inventory. Leaving returns you to the storefront in the city.

## Saves and multiplayer

- Inventory, home layout, lights, balance, needs, job and `neighborhood` persist in `localStorage` (`dakarlife-player`, `dakarlife-character-v3`). Position resets to inside the home on load.
- When Supabase is configured, outdoor presence uses the single space `dakar-city-v1` with city tile coordinates. The showroom uses `shop:maison-teranga-v1`, and each home is `home:<player id>`. `player.location` follows the district you are standing in, so chat rooms and voice rooms are per district.
- The economy is still client-side demo behavior. See the deployment notes before enabling real money.

## Validation

```bash
node scripts/test-isometric.cjs       # city connectivity, roads, coastline, ride plans, rooms
node scripts/test-furniture-shop.cjs  # showroom routes, quotes, purchases, route home
node scripts/test-home-layout.cjs     # furniture placement, rotation, access, save migration
node scripts/test-home-art.cjs        # home art geometry across camera/furniture rotations
node scripts/test-residents.cjs       # resident counts, names, spawns, looks
node scripts/test-rent.cjs            # daily rent rules
npm run build                         # production compile and type check
```

Stop the dev server before `npm run build` (both use `.next`).

## Known limits and next steps

- **Art:** all art is procedural; an illustrated asset pass is still to come. The rounded coast corner shows tile steps.
- **Map edges:** the west and south edges simply end at the background.
- **Vehicles:** they don't collide with each other or with pedestrians, and the car rapide doesn't wait at stops for other passengers.
- **Mobile performance:** measured on desktop only; test on low-end Android before launch.
- **Voice:** room-based per district, with no distance attenuation.
