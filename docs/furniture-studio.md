# Furniture studio

Use **Save room** in the header to keep your current furniture placement in the project. It writes `public/maps/furniture-room.json`; commit and push that file to share the layout with your partner. A fresh browser loads this saved room automatically. Existing browser drafts are preserved and take precedence, so reopening the studio does not overwrite newer local edits. The inspector shows whether the room has unsaved project changes. **Export room** remains a downloadable JSON backup.

## Partner setup

Use the shared `codex/partner-city-active` branch. From an existing clean checkout:

```powershell
git switch codex/partner-city-active
git pull --ff-only
npm ci
npm run dev -- --hostname 127.0.0.1 -p 3100
```

Open `http://127.0.0.1:3100/dev/furniture`. The furniture catalog, thumbnails, model downloads and room editing work without OpenAI credentials. For the Codex assistant, install and sign into the CLI on your own computer:

```powershell
npm install -g @openai/codex
codex login
```

Then reopen the **Codex** panel. The developer's sign-in is not included in the repository. For an optimized preview, use `npm run build` followed by `npm run start:local -- -p 3100`; the local-demo launcher enables the local authoring endpoint.

## Using the studio

The **Bathroom** preset arranges the new Coastal Bath and Heritage Bath collections. Select the **bathroom** category to see all 16 additions, or search **SOAK** or **Marisa** to find the original Dakar Life interpretations corresponding to each supplied archive. These models and their thumbnail renders are newly authored; the original CC packages are not redistributed. See [bathroom provenance](../artifacts/furniture/bathroom-provenance.md).

Open `/dev/furniture` on the local authoring server. The catalog has 94 original Dakar Life furniture interpretations. Each entry has a thumbnail rendered from its actual geometry and materials; click it for the orbitable item view, or use **+** to place it in the room. Search and category filters work with the thumbnail list.

Choose **Codex** in the header to describe a room change. Examples:

- “Add a reading chair and a floor lamp near the window.”
- “Make the selected sofa sage and move it half a metre to the right.”
- “Arrange a cozy living room using the existing collection.”

Codex receives the current room, furniture dimensions, selection, inspected catalog item and recent conversation. It uses the existing local Codex CLI sign-in. If needed, run `codex login` in a terminal, then reopen the panel. `DAKAR_CODEX_EXECUTABLE` and `DAKAR_CODEX_MODEL` use the same settings as the map editor.

Read the proposal before choosing **Apply changes**. The entire proposal is a single Undo step, and the updated room draft saves in this browser. **Discard** leaves the room unchanged. **Cancel** stops a running request. If you edit the room while a proposal is being prepared or reviewed, Apply is disabled until you generate a fresh proposal or restore the exact earlier state. Closing the panel cancels an active request.

This assistant arranges, resizes, turns, recolors, duplicates and removes existing furniture. It does not generate new meshes. Only catalog assets, Y rotations and uniform scale are accepted; the room limit is 150 pieces. Items outside the room produce a review warning. The assistant does not write city maps or player homes. Use **Export room** to download a scene JSON for the map editor, or **Download GLB** from item inspection to export a single textured model.

The server uses the CLI's [non-interactive structured-output mode](https://developers.openai.com/codex/noninteractive). It requests read-only execution without shell, apps or web tools; returned JSON is validated before becoming a proposal. The endpoint accepts local authoring requests only. No browser API key is used.

Thumbnail source: `lib/furniture-thumbnail.ts`, using the same model factory and original material library as the room preview. The 160 × 160 PNGs live in `public/models/furniture/thumbnails/`; the gallery requests them lazily. They are renders of Dakar Life models, not thumbnails extracted from Sims packages.
