# Original household furniture art

The catalog records category references from four local Sims custom-content archives. These models are original Dakar Life designs: no package meshes, UVs, textures, thumbnails, marks, or creator branding were converted or copied. The sixteen bathroom additions use creator preview images as private references for general furnishing categories; see [bathroom provenance](bathroom-provenance.md).

## Authoring contract

`createDakarFurniture(id, materials, color?)` accepts bare catalog IDs or `furniture:` IDs. Models use metres, Y up, +Z front, a floor-centred pivot, and exact catalog bounding dimensions. Each invocation owns its mesh geometries and materials. Texture images remain owned by the supplied material library. The factory works with a Node mock that implements only `material(role, color)`.

Authored forms include separate deep upholstery cushions, thin piping, loose slipcover skirts, a folded drape, bent timber lounge supports, table aprons and shelves, hanging wardrobe linens, drawers and hardware, layered bed linens, open-rim lathed pottery, rounded leaves, woven baskets, a ribbed paper lantern, book covers/page edges, utensils, small wooden toys, and padded pet beds. Variants share a coherent household vocabulary and differ in form, scale or functional construction.

PBR materials retain their authored tints when cloning the Dakar material library. Dedicated original linen and timber maps replace city-scale photographic surfaces for furniture. UVs are projected in physical metres after final dimension fitting (0.12m per linen repeat, 0.9m per timber repeat), with smooth bevel geometry and merged meshes per material. Meshes carry `dakarTextured` and material-role metadata; furniture remains eligible for static world batching. Downloadable GLBs embed the same original color, normal and roughness channels.

The October 22 continuation connected the full explicit item dispatcher, corrected baked root scale and rotated cushion piping, and regenerated every downloadable model. Current checks enforce exact catalog dimensions and compare exported geometry signatures with the live factory. See [progress.md](progress.md) for browser evidence and validation.

## Geometry budgets

The complete 94-object builder measures 208,396 triangles in aggregate, a maximum of 7,788 triangles for any one object and at most seven material meshes per item. Exact dimensions, floor pivots, UVs and matching GLB signatures are checked by the geometry test. These are asset measurements, not browser frame-rate claims. Reflection surfaces are inexpensive PBR approximations, not live planar reflections. Textiles are static authored folds, not cloth simulation.
