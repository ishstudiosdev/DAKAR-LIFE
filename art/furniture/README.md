# DakarLife room furnishings

Portable GLB assets use metres, Y-up, floor at Y=0. The furniture front is +Z;
the approved bed head is -Z. No external textures, plugins, or online services
are needed at runtime. Horizontal fitting never changes seat or mattress height.

## Assets

- `bed-teranga.glb`: approved bed, unchanged by the kitchen/lounge pass.
- `fridge-kitchen.glb`: 2.90m cabinet/refrigerator run, 1.90m maximum height.
  Geometry is offset toward -Z, intentionally fitting the existing 3x3 kitchen
  collision area when its root is at (3.5, 0, -3.5).
- `sofa-teranga.glb`: 2.70m two-seater, separate cushions, piping, accent pillows,
  timber plinth and legs; approximately 0.575m seat-cushion top.
- `dining-table.glb`: 1.55x0.78m oak table, runner and place settings.
- `dining-chair.glb`: 0.59x0.613m padded chair, approximately 0.538m seat top.
- `tv-console.glb`: 1.96m media console and television, screen front +Z.
- `toilet-porcelain.glb`: open ceramic bowl/well, oval seat, cistern, dual flush
  buttons and supply pipe. Front +Z; placed facing the room in the wet area.
- `window-casement.glb`: framed casement, central mullion, seals, latches and
  projecting sill. Root at sill bottom; room placement Y=0.90m, Z=-4.87m.
  Runtime keeps the frame but removes opaque backing and painted reflection
  strips, replacing the panes with transparent physical glass. The back wall
  has real apertures, with local 3D courtyard views masked to the openings.
  These views are not the multiplayer city; glass is not ray-traced.
- `plant-rubber.glb`: tapered pot, soil, branched stems and 19 curved mesh leaves
  with midribs and three green shades; under 0.8m wide and 1.6m tall.

## Placement and ownership

`arrangeHomeFurnishings` makes the requested kitchen-side dining/lounge arrangement
once, versioned by `Player.homeFurnishingVersion`. The migration preserves every
owned placement and leaves inventory/currency unchanged. Later player edits are
not repeatedly reset. Existing plants/lamps are relocated only if they conflict
with that initial arrangement; no item is deleted.

Version 2 moves the earlier canonical table/chair pair one grid row toward the
kitchen, preserving sofa/TV placement and custom arrangements. The home-only
fridge collider now correctly reserves three rows, matching `HOME_OBJECTS`, not
an additional empty fourth row. The side chair's south approach stays clear.

Complimentary televisions have been removed from all room types. Only an owned,
placed `iso-tv` is rendered. Watching also requires a TV within five grid units
of the seat; ownership without placement does not unlock the action. This is
rechecked when an action starts, not only when its menu is built. Buying, storing,
and placing still use the existing furniture-shop/editor flow; paid items remain
untouched. A home without a purchased table has a small fitted kitchen nook.
Reception/terrace lounges are not offered bed/sleep actions.

## Rebuild and checks

Run Blender headlessly with factory settings and `--python-exit-code 1`:

- `scripts/blender-build-home-set.py`: regenerate five GLBs, editable separate
  `home-furnishings.blend` source, material/triangle audit and turn views.
- `scripts/blender-review-home-room.py`: review the exported GLBs together at
  gameplay placements. This is an asset/layout review, not a game screenshot.
- `scripts/blender-build-home-polish.py`: regenerate toilet, window and plant
  GLBs, separate editable `home-polish.blend`, audited bounds and turn views.
- `node scripts/test-home-furnishings.cjs`: bounds, material budgets, migration,
  floor access, sofa/TV fronts, picking and asynchronous loading.
- `node scripts/test-bed-furniture.cjs`: approved bed plus supplied sleep loop.
- `node scripts/test-home-3d-plan.cjs`: room and fixture route access.
- `node scripts/test-home-windows.cjs`: transparent runtime panes, real wall
  apertures, exterior geometry depth, clipping/stencil masks and rooftop wall.

Each GLB stays below 16k triangles and eight material draws. Review images and
`asset-audit.json` live in `home-set-review/`. Runtime room instances own their
geometry/material clones, and late loads do not mutate disposed rooms.
