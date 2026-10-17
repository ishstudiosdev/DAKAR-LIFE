# Sculpted car collection

The six game designs use recognizable real-world body proportions and details:

| Game model | Visual reference | Distinguishing shapes |
| --- | --- | --- |
| Dakar Héritage | Mercedes-Benz S-Class | Long hood, curved roof, chrome grille, multi-spoke wheels |
| Médina City | Volkswagen Golf | Short hatch, sloping windscreen, red grille line |
| Sahel Expedition | Mercedes-Benz G-Class | Upright cabin, round lamps, rear spare tire, flared arches |
| Corniche GT | Lamborghini Huracán | Low wedge, raked glass, Y-shaped lights, side intakes, engine vents |
| Casamance Pick-up | Toyota Hilux | Double cab, raised fenders, lined open bed |
| Almadies Roadster | Porsche 911 Cabriolet | Rounded front wings, oval lamps, open cabin, rear cooling vents |

Mesh source: `lib/vehicle-mesh.ts`. World, physical showroom cars and dealership preview use the same `drawCar` renderer. Paint variants reuse identical geometry. Projected meshes are cached and driving translates the retained drawing until the car turns or its appearance changes.

Integrated into the current city branch: twelve ambient cars circulate using all
nine model designs. Street render scale is 0.58, keeping even the longest pickup
inside the two-tile roads at intersections; showroom and preview models retain
their detailed full-size meshes. Moving cars use small cached textures, and the
dealership preview renders only after a selection or camera change.

Reference images consulted: [Mercedes-Benz](https://www.mercedes-benz.es/), [Huracán EVO dealer gallery](https://www.lambonb.com/huracan-evo-lamborghini-irvine-ca/), [Porsche configurator](https://models.porsche.com/fr-BE/model-start/911).

All nine models have exactly five fixed colors: light blue, purple, gold, white, black. Prices multiply the base by 1 / 1.25 / 1.5 / 1.8 / 2.2, respectively. Black is most expensive and has the strongest perks. Paint cannot be changed into another tier for free. One vehicle per model is enforced in the purchase reducer, garage quote and server stock lock.

Beginner models are Sunu 504 (12,000 base), Ndar Compact (18,000), Médina City (24,000), Dakar Héritage (30,000), and Sahel X7 (38,000). Their stock is unlimited, with speed 10–12 tiles/second and fuel use 0.55 percentage points/tile.

Prestige models are Casamance Pick-up (750,000 base), Sahel Expedition (950,000), Corniche GT (1,200,000), and Almadies Roadster (1,400,000). Each model has caps of 100 / 75 / 50 / 25 / 10 by color: 260 per model, 1,040 total. Speeds are 16 / 18 / 20 / 22 / 24 tiles/second; fuel use is 0.44 / 0.38 / 0.32 / 0.26 / 0.20. Fuel charges round up per trip. The UI's km/h scale is the existing game convention (tiles/second × 8), not physical simulation units.

Prestige movement uses progressively stronger azure, purple, gold, pearl and violet-white black-edition trails. Effects follow actual road history, are bounded to 96 points, and respect reduced-motion preferences. All private cars, taxis and cars rapides consume individual cardinal road segments so fast travel never cuts across a corner. The trip captures its vehicle ID; speed, fuel and travel-time estimates use that exact edition.

Local save migration keeps legacy purchases, fuel and serials. Signature becomes light blue, jewel becomes purple, and white stays white. Legacy free-painted beginner cars become their light-blue editions. If an old save owns several colors of one model, the highest tier is kept, displaced cars are refunded at their original catalog prices and recorded in `retiredVehicles`. A version marker makes this idempotent. Pending purchases preserve the original debit. Historical ledger receipts remain counted; migration never replenishes limited supply.

The local demo server shares durable stock in `.local-data/vehicles-editions-v1.json`, separate from boubou stock. Production checkout remains closed pending a shared authenticated database transaction for wallet, ownership and supply. See the boubou collection notes for the local save and pending-receipt recovery limits.

Checks: `test-garage.cjs`, `test-vehicle-art.cjs` (720 combinations), `test-limited-vehicles.cjs`, `test-vehicle-tiers.cjs` (tiers, simultaneous model purchases, migrations, 210 trips / 8,865 movement frames), all existing gameplay regression scripts, and TypeScript. Actual Pixi output is generated outside the repository in `DakarLife-previews/boubous/cars-*-engine.png`. The local studio at port 3102 has four camera views and a live effect/speed comparison; it does not alter player saves or buy stock.
