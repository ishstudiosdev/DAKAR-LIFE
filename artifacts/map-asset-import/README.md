# Local asset import — completed 2026-10-22

Available in every map editor via Import assets, sidebar button, and file drag/drop.

- GLB, glTF with BIN/images, FBX, and OBJ with MTL/images. File and folder pickers; companion-file recovery.
- Local 3D preview with orbit/zoom, dimensions, triangle count, file size, optional target height, FBX unit conversion, floor-centered pivot, embedded textures capped at 2048px, 32 MB converted limit.
- Reusable project library shared by all city editors, normal map placement/transform/duplicate/Undo and saved drafts. Source files stay on the user's machine unchanged.
- Native modal pauses background map rendering; its import action stays visible on short desktop windows.
- Newly uploaded GLBs are served immediately in production using /models/imports/[filename].

Verification: test-map-asset-import.cjs (including external buffers, duplicate filenames in folders, correct OBJ MTL selection, pivot/height and invalid-file handling); test-dakar-editor.cjs; TypeScript; final npm run build all passed. Browser evidence: browser-report.json and output/playwright/asset-import-*.png. Production upload/serving: production-report.json. Final production UI check: 1100×700, pinned action remains visible before/after scrolling, zero runtime errors. Generated upload fixtures were removed from the project library; saved city maps were not written by QA.

Run: http://127.0.0.1:3100/dev/map. Import assets → choose files/folder → preview → Import and add to map → Save to project.

Limitations: static scenery authoring; no automatic business activities. .blend/.package and Draco/Meshopt/KTX2 models need an uncompressed GLB export. FBX/OBJ materials are converted to PBR approximations; glTF/GLB is preferred for faithful materials. Source selection totals up to 96 MB. Furniture recreation remains paused.
