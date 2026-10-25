# Furniture Codex and catalog previews — October 25, 2026

Implemented both requested additions in `/dev/furniture`:

- Codex panel shares the map editor's local CLI connection and review interface, with its own furniture endpoint, schema, jobs and room context. It knows the current room, selection, inspected catalog asset and all 78 dimensioned furniture definitions.
- Full change review shows positions, rotations, scale and finish changes. Apply saves one undoable room transaction. Stale proposals cannot overwrite later edits. Discard, cancel, close and service-error states preserve the draft.
- Every catalog row has a lazily loaded 160px thumbnail rendered from its actual model and original PBR finishes, replacing the letter tile. All 78 PNGs are included under `public/models/furniture/thumbnails/`.
- The studio requests only its used surfaces from the shared material library; city rendering keeps its existing defaults.

Validation:

- `node scripts/test-furniture-codex.cjs`: catalog-only add/update/remove; non-mutating plans; exact conversion between room placements and review documents; invalid transforms, unknown objects/assets, unsupported city fields, duplicate IDs and size limits rejected.
- `node scripts/test-dakar-furniture.cjs` and `node scripts/test-codex-map.cjs` pass.
- Actual browser test connected to the signed-in Codex CLI, requested a selected-sofa move and recolor, reviewed/applied it, verified preservation of other pieces, and undid the full proposal. All 78 thumbnails loaded. Deterministic transport fixtures separately verified stale/discard/cancel states. Desktop and 390px mobile captures inspected; no runtime errors. City drafts preserved and the original furniture draft restored. See [codex-browser-report.json](codex-browser-report.json).
- Mechanical UI detector reported only the incumbent Arial font warning; the existing visual identity was retained.

User guide: [docs/furniture-studio.md](../../docs/furniture-studio.md). The assistant arranges existing models; it does not generate new mesh geometry. It is available on the local authoring server and uses the existing Codex account's availability and usage limits.

Final production build passed, including type checking, 28 static pages and the new furniture Codex route. Production browser checks passed at `http://127.0.0.1:3100/dev/furniture`: 78 thumbnails, live CLI connection, enabled composer, 400 for invalid input, 403 for an external origin, 404 for expired jobs, unchanged room draft and no runtime errors. See [codex-production-report.json](codex-production-report.json). The earlier port 3100 preview was restarted with this build.

Thumbnail validation passed: 78 distinct nonempty 160 × 160 PNGs, 739,808 bytes in total. Representative source renders were visually inspected in [thumbnail-review.png](thumbnail-review.png). TypeScript, original furniture, map Codex and city-batching checks all pass.
