# Shared city and character workspace

Both collaborators use `codex/partner-city-active` on `origin`.

This checkpoint combines the approved partner city at `e67c636` with the local male/female character creator, facial choices, modular wardrobe, character animations and NPC authoring assets. The partner's current city layout, house layout, camera and rendering optimizations remain active.

## Pull and run

With local work committed or safely stashed:

```sh
git switch codex/partner-city-active
git pull --ff-only origin codex/partner-city-active
npm ci
npm run build
npm run start:local -- -p 3000
```

Open `/world-3d` or `/game` for the current city, `/character-preview` for the creator and `/npc-preview` for the NPC review gallery. A shared branch shares committed files; each collaborator still runs their own local server and pulls new commits.

## Asset handoff

- Current male runtime asset: `public/avatars/male/v3/male-player-v3.glb`.
- Editable male source: `art/characters/male-player-working-v3.blend`; immutable supplied models are in `art/characters/male-source/`.
- Original female source remains `public/avatars/Ch03_nonPBR.fbx`.
- Character, wardrobe, furniture source assets, references and authoring scripts are included. NPC readiness and remaining art gates are recorded in `docs/npc-upgrade-goal.md`; gallery prototypes are not all final NPC assets.
- The earlier local house implementation is archived as `art/characters/partner-integration/local-home-before-partner.patch`, against base `56c0771`. It is reference material; the newly approved partner house remains active. Do not apply the archive directly to the current branch.

No database migration or new paid service is required for these character changes. Local environment files and credentials are excluded from Git.
