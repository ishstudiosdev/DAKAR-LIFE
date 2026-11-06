# Partner Dakar

Updated from origin/codex/partner-city-active, commit 5764a3e2de011823a8fb78b6ce69b3f53aaa165b, November 6, 2026: Build Dakar neighborhoods and Almadies waterfront.

The saved upstream map plus its exact ordered runtime migrations are materialized into portable editor data. This includes Yoff, Parcelles, Grand Dakar, Colobane and Almadies. The two Mamelles hills remain editable. Sixteen model files and the neighborhood renderers come from this commit. Runtime-only neighborhood details are materialized in a separate environment object.

The partner renderer snapshot lives in lib/partner-map-snapshot, selected through the partner: source prefix. Other map renderers and their data are preserved. Source and adapted-file hashes are in partner-source.json.

The editable save retains the user's village (166 objects (two muddy patches removed in the latest local edit), its land polygons and seven lanes). The reset document contains the imported partner layout. Previous project, reset, provenance and shared draft are backed up at .local-data/checkpoints/partner-update-20261106-145537.

Open /dev/map/partner and preview /game/partner. No branch merge or push was performed.
