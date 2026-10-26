# Dakar developer map editor

Open http://127.0.0.1:3100/dev/map on the local preview server.

Click an asset in the city, or find it using the searchable list. W moves it, E rotates it, R resizes it, and F focuses the view. Drag the colored handles; the properties panel also accepts exact numbers and colors. Right drag orbits, middle drag pans, and the wheel zooms. Ctrl D duplicates, Delete removes, and Ctrl Z / Ctrl Y undo and redo.

Existing trees, bushes, lamps, electrical poles, cables, benches, planters, railings, shelters and street details are editable objects. Building shell details stay grouped with their building. Deleting scenery persists after reload. Original business IDs keep their original activities and interior bindings when moved or visually replaced.

Use **Import assets** in the header, **Import assets from computer** in the sidebar, or drop model files onto the editor. Choose a `.glb`, `.gltf`, `.fbx` or `.obj` model. Select its BIN, MTL and image files together, choose its folder, or use **Add companion files** afterward. Preview it in 3D, optionally set a height in metres and update the preview, then choose **Import and add to map**. Each import is converted to a self-contained GLB, centered horizontally and grounded, with textures embedded (up to 2048 pixels) and a 32 MB converted-file limit. The background map pauses while the preview is open.

Imported models are stored in `public/models/imports/` and appear under **Your imported assets** in every city editor. Use **Add** to place another copy without uploading again. Placement, transform edits, duplication and deletion use the normal Undo and browser-draft controls; **Save to project** saves their map placement. The library files remain available when a placement is undone. FBX/OBJ are static scenery imports, with PBR glTF/GLB preferred for faithful materials. Blender `.blend`, Sims `.package`, compressed models needing Draco/Meshopt/KTX2 decoders, and unsupported texture formats require an uncompressed GLB export first. An imported prop does not automatically gain business activities or interior gameplay.

Select any object and use **Surface texture → Choose PNG** in the Properties panel to import a texture from your computer. The editor copies it into `public/textures/imports/`, applies it to UV-mapped surfaces, and saves that stable project URL in the map document. U/V tiling, rotation, and vertical flip are editable; **Remove texture** restores the object's original materials. PNG files can be up to 8 MB, 8192 pixels on either side, and 32 megapixels. Prefer 1024×1024 or 2048×2048 textures for browser memory use.

Use **Draw road**, click to place two or more points, then press Enter or double-click to finish. Escape cancels. Select a road to drag its gold points, change width/type, edit exact point coordinates, add/remove points, duplicate or delete. Double-click a selected road to insert a point; Alt-click a point to remove it (at least two remain). Snap uses 0.5 m, 15 degrees and 0.1 scale increments.

Under **Map options**, choose a direction and select **Duplicate whole map** or **Add blank area**. Duplication copies the current objects, roads and areas with unique IDs. Blank areas add land beside the current map; draw roads and place houses or imported assets there. Both support Undo. F with no selection frames the whole map. Adjacent area seams are walkable; gaps in L-shaped maps stay outside the land boundary.

Open **Codex** to describe changes in words. The assistant uses the local signed-in Codex CLI and receives the map, road network, available models and selection. Review the proposal, then choose **Apply changes**. The entire proposal is one undoable edit. If the map changes while Codex is planning, the proposal cannot be applied until regenerated or the original state is restored. Cancel stops a running request. Codex can change existing scenery, roads and areas, and request map duplication/extensions. It uses available assets; import new models through the GLB button. Indoor layouts are authored separately.

The local CLI is already signed in on this machine. If it signs out, run `codex login` in a terminal and reopen the panel. Optional server settings: `DAKAR_CODEX_EXECUTABLE` points to a CLI executable or its JS launcher; `DAKAR_CODEX_MODEL` selects an enabled model. No browser API key is required. Codex limits and service availability follow the signed-in account.

Edits automatically create a browser draft. **Save to project** writes `public/maps/dakar-editor.json`; reload the game preview to apply it. Export / Import JSON transfers or backs up the scene. The local-demo launcher binds to 127.0.0.1. Project writes, imports and Codex jobs are local authoring endpoints.

New props are decorative; building collision uses conservative world-axis footprints for arbitrary yaw. Tilt/elevation affect visuals; interior layouts are separate. Copies have unique scene IDs. Placing buildings over doors or roads can block navigation. The editor targets desktop mouse and keyboard; large duplicated scenes can be heavier than normal gameplay.

## Separate mapped cities

The original map remains at /dev/map. Imported source cities have separate editor drafts, saved files, reset layouts and walk/overview previews:

- topoexport-9FF156: /dev/map/topo and /game/topo; public/maps/topoexport-city.json.
- topoexport-0E170D: /dev/map/topo-0e170d and /game/topo-0e170d; public/maps/topoexport-0e170d-city.json.

Use the city links in the editor header to switch. Each import retains all 40 branch business identities, assigned to geographic buildings. Building footprints, source terrain, trees, roads, parks and water come from the export; architecture and authored lamps/poles use the Dakar art kit. Source heights are estimates; there are no source interiors. These routes are editable city imports and walking inspection previews; the original game's full venue/economy systems stay on its original route.

Nearby assets use detailed meshes; distant objects use lighter display meshes, with individually editable source objects preserved. The mapped cities adjust render resolution on slower graphics hardware while retaining antialiasing. Roads remain selectable despite shared rendering. New/imported assets and horizontal transforms follow terrain, with explicit Y positioning available.

Import provenance, source credits and verification are under artifacts/topo-city/ and artifacts/topo-city-0e170d/.
