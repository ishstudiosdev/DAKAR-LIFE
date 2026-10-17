# Dakar city redesign

The city is a playful coastal life simulation: distinct neighborhoods, saturated
storefronts, shaded isometric architecture, and a destination worth visiting in
each block. It retains the six existing neighborhood IDs, homes, shops and venue
interiors, so character saves and the first-day quest remain compatible.

Palette: Atlantic turquoise `#25b9cc`, coral `#ff795b`, mango `#ffbc45`,
garden green `#69c875`, violet `#a16ed6`, and blue asphalt `#53677c`.
Existing game typography is retained; signs use clear, compact lettering.

The map has 37 indoor businesses and three outdoor beach destinations, with six architecture types: inhabited terraces,
covered markets, glazed offices, low pavilions, open arenas and civic buildings.
Roof gardens, pergolas, balconies, cornices, floor bands, awnings and cast shadows
create depth without textures, asset downloads or a new renderer. All static
geometry is constructed at scene setup or camera rotation and culled by bounds.

Each business also has a purpose-specific landmark in `lib/business-identity.ts`.
The garage has a three-dimensional display car and service bays; the furniture
showroom has a sofa; cafés have cups and table settings. Other destinations use
equipment such as surfboards, scissors, a camera, microphone, film reels, a
radio mast, produce displays, theatre masks, skate ramps and an arena ring.
These are retained vector shapes, with no extra image downloads or frame-by-frame
landmark animation. Display equipment stays within the existing blocked lots.
`node scripts/test-business-art.cjs --preview` checks all four camera angles and
renders a contact sheet for visual inspection.

- Centre Ville: central garden, café, arcade, skate park and neighborhood services.
- Sandaga: central market, artisan courts, kitchens, records and rooftop radio.
- Plateau: civic garden, towers, innovation campus, design studio and garage.
- Almadies: beach promenade, surf club, seaside restaurant and music terrace.
- Yoff: fishing cooperative, pirogue workshop, arena and waterfront fitness.
- Grand Théâtre: performance venue, recording studio, cinema, gallery and dance.

Building footprints are shared by rendering and collision. Pedestrians cross
roads at intersections. These crossing points remain in navigation data, but
there are no painted crosswalk stripes. Vehicles use the connected road graph. The
travel menu shows the city plan and activities alongside destinations.

## Activities and status

Every business has a specific timed mission. Each awards VCFA, XP and reputation,
costs 8 energy / 5 hunger / 3 hygiene, and restores some fun/social. Needs affect
pay, XP and duration, and critical hunger/energy suspend income activities.
Terms lock at the start. Rewards settle atomically after the full duration;
receipts prevent duplicate settlement. Each mission has a two-minute cooldown
from completion. Leaving/reloading before completion pays no reward.

Status titles occur at 0, 100, 300, 750 and 1,500 reputation. At 100 the radio,
creative campaign and beach-club missions unlock; at 300 the corporate contract
and main theatre stage unlock. Status and cooldown receipts persist in the
existing browser player save. Older saves start at zero status. This remains
the game's client-managed economy; it does not introduce server-authoritative
rewards, global reputation rankings or database changes.

Validation: `node scripts/test-city.cjs`, `node scripts/test-isometric.cjs`,
`node scripts/test-needs-effects.cjs`, `node scripts/test-character-art.cjs`,
and the production build. Visual QA uses the real game at desktop/mobile sizes.
