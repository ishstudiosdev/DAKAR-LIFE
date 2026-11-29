# Original Dakar river crossing

Downtown Boulevard 0 is replaced by a 216 m river, 12 m wide. Two short bridge assets on the existing north/south avenues (x = -36 and +36) connect residential and downtown. The bridges retain road continuity and wide pedestrian decks, with low teal rails and stone abutments.

River Channel and River Bridge are reusable assets in the map editor. Moving, rotating, scaling, hiding, duplicating and saving use the existing editor tools. Water and railing collision is shared between editor walking and game navigation, including transformed bridges. Existing browser drafts receive this change once; a river version marker preserves later edits and deletions. Imported maps are unchanged.

Validation: TypeScript passed; all 274 existing assets are retained; twelve former boulevard lamps move onto the riverbanks, while unrelated placements stay untouched. River tests preserve all 63 previously reachable destinations. Both bridge routes, detours, rail/water collision, transformed/hidden bridges, save round trips, imported-map exclusion and idempotence passed. Five entrances were already obstructed in the map before this change and remain outside this river task. Full curb geometry check reports zero overlapping pairs.

Browser editor preview loaded all 277 assets without texture failures. Screenshots are in this directory. No GitHub push.

Production browser gameplay verified a character walking from residential spawn to Librairie Baobab through the western bridge (25 sampled positions inside the channel band, all on the deck). No runtime or texture failures. Production build passed.

Final build activated on port 3100. Final production editor check: all 277 assets loaded, twelve lamps confirmed on banks, zero texture failures. Updated overview and bridge close-up captures saved. Editor reopened for the user.

