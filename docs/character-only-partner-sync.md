# Character-only partner update

Source: origin/codex/partner-city-active, commit 4dc2c35.

Imported character customization, male model/skin/animation assets, facial geometry controls, player appearance synchronization, NPC character catalog/wardrobes/previews, and associated character source art and tests.

Excluded partner furniture models, bed alignment, home furnishing/window modules, interior collision changes, furniture authoring scripts/art, and unrelated repository instructions. The player-provider import omits homeFurnishingVersion. The male regression test retains clip binding/finite skinning coverage and excludes the mattress fixture check belonging to the excluded bed feature.

Original Dakar pedestrians now use four distinct completed NPC profiles while preserving their routes, count and positions. All existing housing UI and ownership logic remain in place. Upstream marks male NPC-specific outfits as integration-pending; those remain pending rather than claiming finished assets.

Preservation evidence: 805 tracked file hashes recorded before integration; all files outside the character allowlist remain byte-identical. The shared Original Dakar component was compared against its pre-import snapshot and differs only in character imports and pedestrian appearance creation. Backup and full inclusion/exclusion lists are under output/partner-character-sync.

No full branch merge, map replacement, or push was performed.
Validation: TypeScript passed. Facial features, Fatou, Marieme, male player (37 clips / 218,892 skinned-vertex probes), shoes, modular top, NPC cast, NPC wardrobe, appearance sync, player customization, and avatar animator checks passed. The initial male test included an excluded bed fixture; its character-only rerun passed after separating that test.
