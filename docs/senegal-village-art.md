# Village des pêcheurs

Local authored addition to Partner Dakar, inside the user's polygon `land-mw2h1k4b-dqez`. The original polygon vertices and existing town objects are preserved. The east/right shoreline follows the user's sloping boundary; boats sit in the existing ocean beyond it.

## Research and art direction

Reviewed November 4, 2026:

- [Traditional Senegalese housing](https://www.planete-senegal.com/senegal/habitat_traditionnel_senegal.php?pagec=senhabitat&suite=1): regional variety in compound organization, earthen construction and roof forms. This fictional village combines round thatched dwellings with modest rectangular metal-roof homes; it is not a claim that all Senegalese villages look alike.
- [AramcoWorld: Going Pirogue](https://www.aramcoworld.com/articles/2022/going-pirogue-the-boats-feeding-a-nation): long narrow wooden hulls, upswept ends, colorful painted bands, small outboard motors and boatyard activity. References informed original open-hull meshes, benches, flags, nets and fish racks.
- [Niayes agricultural landscape study](https://pmc.ncbi.nlm.nih.gov/articles/PMC6014057/): coastal market gardens and sandy soils. Small planted vegetable beds and separate cattle grazing pockets guide the northern land use.
- [IRD/UEMOA artisanal fisheries atlas, Senegal](https://sirs.agrocampus-ouest.fr/SIRP/atlas_ecpma/index.php?action=fiche&code=sen&type_code=EX): visual reference for painted fishing craft and sandy landing beaches.

Visual direction: Sims-inspired readable silhouettes, gently rounded forms, warm plaster and straw, muted sage vegetation, sun-bleached timber, restrained red/teal/yellow accents, soft existing daylight. Weathering is expressed through patched roof panels, varied plaster colors and muddy wheel ruts. No copied game assets or downloaded reference imagery are shipped.

## Asset manifest and runtime

`lib/senegal-village-catalog.ts` lists the twenty original mesh families and editor labels. Geometry is authored in `lib/senegal-village-art.ts`, with metre scale and a ground-centre pivot. All meshes use vertex colors, one merged geometry and one material per editable object, no image maps, no animation loop and no remote asset service. Every object remains selectable, movable, duplicable and removable. Dirt roads are portable editor road data and have an editable surface control.

Cattle and boats are scenic assets, not autonomous livestock or fishing simulations. Homes and shops are exterior map assets, not new functional businesses or interiors. Farm and football props are scenery using the existing map preview system.

The builder keeps a local pre-change checkpoint, applies through the live revision-checked sync endpoint, and saves the project map. The November 6 partner import retains the village and keeps the preceding save/reset in `.local-data/checkpoints/partner-update-20261106-145537`.
