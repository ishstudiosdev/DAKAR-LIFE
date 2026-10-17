# Business interiors

All 37 city destinations now enter a purpose-specific walkable room. Each room
has a distinct wall/floor/accent palette, textured material and equipment:
coffee preparation, salon mirrors and wash stations, arcade cabinets, produce
stalls, surfboards, recording equipment, greenhouse beds, pirogues, gym weights,
gallery art, theatre curtains and cinema seating, among others.

Most rooms measure 12 × 10 tiles. The existing café, salon and fashion shop
retain compact 10 × 10 layouts and their service targets. The furniture shop
adds a bedroom display. The garage and boat workshop expand to 14 × 10; the
theatre, cinema and arena use 14 × 14. The registry retains existing catalogue
IDs and interactions. Other rooms offer their host and an activity station;
these open that destination's existing money/XP/status missions.

Fixtures share their footprints with four-neighbor room navigation. Every room
has a clear entrance, exit, host and activity approaches. New interior space
IDs end in `interior-v2`, preventing online players with older room geometry
from appearing in the new spaces. Home saves and purchased furniture remain
compatible, and existing rental themes are retained.

Floors use deterministic wood grain, terrazzo chips, grout, woven carpet,
rubber seams, concrete speckles or sand. Shaded faces, trim, contact shadows
and highlights provide depth. A lightweight Pixi color-matrix shader grades
the static shell; its result is baked into a 1× room texture. The material filter
disables viewport clipping so large room textures stay complete on phones. Each fixture also
has a 1× cache. Only the current room exists in the scene; caches and its filter
are destroyed on rebuild/exit. There are no downloaded texture assets, new
dependencies, animated material filters or full-screen postprocessing. Actors,
interaction labels and furniture occlusion remain separate. Tall fixtures fade
when they would hide the player. Entry zoom adapts to viewport and room size;
ordinary camera controls remain available.

The road renderer no longer paints zebra stripes. Intersection crossing data
and the separate road-only vehicle graph are unchanged.

Validation:

- `node scripts/test-business-interiors.cjs --preview`: all 37 palettes,
  every interaction pair, all walkable floor cells, equipment bounds, finite
  geometry and all four room camera orientations; generates an ignored art sheet.
- `node scripts/test-venues.cjs`: room identity, exit, host and catalogue routing.
- Existing commerce, home, city, street routing, needs and character checks.
- Production build and isolated desktop/mobile browser room tours.
