# Local asset derivatives

These GLBs were converted from the owner's supplied `3D env assets` directory. Original downloads are unchanged. Keep the source packs' license terms with distributed builds.

* `houses/buildings.glb`: House, House2–5, Flat and Flat2 from **Buildings pack - Aug 2017**. Original UVs with all four embedded, vertically corrected HouseTexture atlases. Regenerate with `node scripts/import-houses.mjs "path/to/Buildings pack - Aug 2017"`.
* `buildings/buildings.glb`: eight original facade models from **Textured building models**, with eight supplied color atlases. Regenerate with `node scripts/import-buildings.mjs "path/to/Textured Models"`. Atlas variants share mesh geometry and preserve authored UVs; nearest filtering avoids bleeding between palette cells.
* `interiors/furniture.glb`: 16 furniture and fixture meshes from **FBX Indoor assets**. Material names remapped to timber, upholstery, ceramic and metal colors for the game's lighting; normalized floor origins. Regenerate with `node scripts/import-interiors.mjs "path/to/3D env assets"`.
* `foliage/`: supplied outdoor vegetation and matching textures; see its manifest and importer.

All models preserve source geometry proportions. Runtime placement applies a uniform scale bounded by the gameplay footprint; no stretching along individual axes.
