# Editable coastal Dakar blockout

Open `/dev/map` for Original Dakar, and `/game/dakar` to play. The saved scene is `public/maps/dakar-editor.json`. The previous map is preserved in `artifacts/coastal-dakar/original-map.json`. If an older browser draft opens, import the generated JSON rather than saving that old draft over the project.

All buildings, landmarks, roads, polygon land and building plots remain editable. Use the district selector to isolate Plateau, Fann / Point E / UCAD, Ouakam, Les Mamelles, Ngor, or Pointe des Almadies. Select an object to move, rotate or resize it. Select a road to move its shape points. Land and plot boundaries support draggable vertices. Save to project writes the scene; Export JSON makes a portable copy. Undo and redo include those edits.

The blockout projects real coordinates into a flat compressed world: `x=(longitude+17.48)*8000`, `z=(14.71-latitude)*8000`. North points toward negative Z and east toward positive X. This preserves the southeastern Plateau, western Fann, northwestern Ouakam/Mamelles, northern Ngor and western Almadies arrangement at roughly 1:14 geographic scale. Coastline vertices are deliberately generalized, not an exact OpenStreetMap extract. Neighborhood streets and plots are authored game layouts; they are not cadastral boundaries.

The connected Corniche-inspired road starts in Plateau and branches to Ngor and Pointe des Almadies. Dense Plateau and Ouakam plots use tighter neighborhood streets; Almadies has larger gaps. Original business IDs retain their interiors and activities. Existing low-poly building models, vegetation and materials are reused. Landmark placeholders use the game's flat low-poly style. The island remains surrounded by water; its landing does not imply a completed ferry transport mechanic.

Regenerate deterministically with `node scripts/build-coastal-dakar.cjs`. This overwrites the generated scene, so export manual changes first. Validate with `node scripts/test-coastal-dakar.cjs`. Geographic inputs, generated footprints and the starting position are recorded in `artifacts/coastal-dakar/geography-and-validation.json`.

Geographic references:

- [Dakar geographic map](https://www.ipefdakar.org/IMG/pdf/Plan_de_Dakar_ecoles.pdf)
- [Les Mamelles location, with OpenStreetMap attribution](https://mapcarta.com/N323150651)
- [Ngor island coordinates](https://www.marineregions.org/gazetteer.php?id=29867&p=details)
- [Senegal locations and coordinates](https://www.au-senegal.com/IMG/article_PDF/test-geoloc%2C2811.pdf)

Art references are the user's `Desktop/Dakar Life Game/DL REFERENCE ASSETS/map references` files. The conceptual diorama guides style and density, not geography.

Verification completed November 2, 2026: see [the verification report](../artifacts/coastal-dakar/verification-2026-11-02.md). Build, TypeScript, 250 destination routes, editor controls, walking and cafe entry/exit passed. Gameplay now renders the authored polygon coastline. Remaining findings include slow full-map rendering, default overview framing, a startup texture timeout under load, and a mobile prompt overlapping directional controls.
