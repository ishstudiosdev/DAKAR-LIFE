# Original Dakar neighborhoods

This design covers Original Dakar and its adjacent southern duplicate, inside x=-108…108m and z=-72…216m. The separately imported city maps are unchanged.

The northern Teranga residential neighborhood uses sand, warm paving, muted olive lawns, ochre homes, low rooflines and large planted setbacks. Its sixteen existing home identities remain available. Six-metre local roads have four-metre sidewalks.

The southern extension is the downtown, with slate streets, pale stone paving, cool facade colors, taller offices and a connected commercial street grid. All forty original destination identities moved here; duplicated shop copies were removed so they cannot appear as extra homes.

| District | Location | Character |
| --- | --- | --- |
| Les Saveurs | Northwest downtown | Restaurants, cafes and food venues; warm stone facades |
| Sandaga Avenue | Central north downtown | Market, clothes, furniture, salon and specialist shops; blue-grey shopfronts |
| Plateau | Southwest and central south downtown | Offices, civic buildings, workshop/services and a landscaped courtyard; taller cool-toned buildings |
| Les Arts | East downtown | Theatre, cinema, music, galleries, sports and leisure; sage and muted lilac accents |

Downtown avenues are 7.5m wide with 5m sidewalks. Two continuous north/south avenues at x=-36 and x=36 connect both neighborhoods. Cross streets form a single connected network. Buildings occupy the interior blocks rather than the pedestrian corridors. Low street furniture stays beside the curb; trees and benches occupy gardens. At least 2.8m of unobstructed walking width remains even on the narrower northern sidewalks.

The map stores editable colors and tiled texture URLs for ground, paving, asphalt and grass. Three lawn areas provide the residential garden, civic courtyard and an arts pocket garden. Facade colors and building scales are editable object properties. The local material set lives at `/materials/dakar-neighborhoods/`; its source and license manifest accompanies those assets.

`applyDakarDistrictDesign` performs a one-time migration when Original Dakar has its southern duplicate and no `designVersion`. It is pure and idempotent. Once `designVersion: 1` exists, later map edits are preserved. Imported cities do not migrate. Runtime templates remain unchanged; original destination IDs keep their activities and entrances.

Run `node scripts/design-dakar-districts.cjs` to validate destination identities, residential placement, connected roads, non-overlapping footprints and full sidewalk clearances. The authored layout has forty businesses, sixteen homes, ten roads and eight areas. Its minimum building setback beyond the full sidewalk is 0.75m. Use `--write` to write a migrated map. The original saved map is backed up locally under ignored `output/map-backups/dakar-before-districts.json` before authoring.
