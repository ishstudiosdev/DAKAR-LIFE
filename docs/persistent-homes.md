# Persistent homes and Teranga interiors

The map checkpoint preceding this work is e67c636 on codex/partner-city-active. Housing and interior work remains local.

Original Dakar now has a stable 22-plot address catalog. GET /api/housing derives identity from the existing verified account JWT (live) or server-issued HTTP-only local demo cookie. It never accepts a player ID or desired plot from a client. Claims are immutable, unique per player/world and plot/world. Local claims use a filesystem transaction lock and atomic rename under DAKARLIFE_DATA_DIR/.local-data. Keep this directory across restarts. DAKARLIFE_WORLD_ID defaults to original-dakar and should stay stable for a server.

Live Supabase requires running supabase/housing.sql on the configured project. The current machine has no configured Supabase credentials, so this schema has been verified against actual PostgreSQL through PGlite, not deployed to a remote database. Client roles cannot read or write claims; only the authenticated server route uses the service-role client. A full 22-house world returns a clear capacity error and never reassigns an existing resident. Additional worlds require separate game-server configuration; this change does not implement matchmaking.

The local demo identity is browser/origin-specific. Clearing cookies creates a new identity. Live assignments follow the authenticated account. Existing player furniture saves are preserved.

The map and minimap highlight My home in gold, show a permanent street address, and offer Walk home. Other doors are private residences and cannot load the player's own interior.

Interior art: warm timber, indigo bedding/rug, ochre sofa and curtains, teal bath tiles, coral accents, curated shelf objects and 34 existing original catalog pieces. Kitchen remains empty. Room navigation and saved furniture grid remain unchanged. Lower bevel subdivisions are used only for home-decor rendering; furniture-studio assets retain their original detail.

Tests: 22 concurrent local claims, repeat login/store reopen, duplicate claims, full-world protection, world isolation, PostgreSQL unique constraints and privilege denials, room geometry, action picking, physical partitions, saved placements, batching and resource ownership. Static interior: 100 draws / 47,392 triangles after batching, within existing 120-draw/60k-triangle budget.

Browser QA: two isolated players received distinct houses; reload preserved assignment; neighbor door blocked personal interior; own-home entry passed. Interior screenshot and map/mobile evidence are in artifacts/dakar-homes. Runtime before final two plants: 159 calls, 70,900 triangles, no texture failures or page errors.
Final production build passed. Final interior browser check: 34 pieces, 159 settled draw calls, 74,772 triangles including character, zero texture failures. Shadow-update frames add rendering work. Two test-only house reservations were removed after closing the isolated QA browsers.
