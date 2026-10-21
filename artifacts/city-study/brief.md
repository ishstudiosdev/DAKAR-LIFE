# Dakar Life — two-block environment study

User-authorized scope: two inspectable connected city blocks, using the original `codex/partner-city-active` branch's shops and activities as references. Sims-inspired environment and vehicles, Dakar references and palette, existing female avatar for scale. User-provided examples: `C:/Users/mabaj/Desktop/Dakar Life Game/3D env assets`. This is an environment approval sample, not a new gameplay/economy release.

The committed original map is 108 × 72 tiles across six districts. The working copy's older reconstruction is 216 × 200 metres including suburbs; the new `/game/neighborhood` prototype is a separate design and is not this sample's source.

## Art and layout

Two compact urban blocks face a common avenue. North: Café Teranga, Atelier Ndeye, Halles de Sandaga, Disques Dakar, Garage Mamadou. South: homes with a shared garden, Salon Marième, Studio Mbalax and Maison du sabar. Branch IDs and activity references remain explicit in the inspector.

One unit is one metre; existing avatar is 1.8 m. Warm sand/cream plaster, sage and sea-green painted wood, restrained coral and mustard accents, tobacco timber, terracotta, dark bronze metal. Forms have softened edges, inset glazing, cornices, shutter slats, balconies, roof terraces, curved awnings, planters and authored furnishings. Dakar references include café Touba, wax tailoring, market produce, mbalax/sabar, wrestling posters and painted car rapide transport. References describe an original fictional street, not an exact geographic survey.

Open resources: original local code/Blender-authored models plus the supplied building/furniture examples. No paid asset generation is planned. Source assets remain read-only.

## Inspection loop and acceptance

Open `/game/city-study` directly. Orbit/pan/zoom, switch street/overview/courtyard/vehicle views, reveal furnished interiors, select destinations and walk at avatar scale. No pressure, loss/reward mechanics, purchases or save mutations are part of this environment review.

The sample must render actual buildings, interiors and vehicles, retain human scale, offer usable controls, show loading/error state, and provide desktop/mobile captures with measured render counts. Validate walkable doors, blocked walls/vehicles, selection, cutaway, keyboard/touch motion, resize, asset loading and the production build.

## Resume checkpoint

2026-10-20: Skills read: Three.js game director, graphics builder (all four references), gameplay systems (genre/physics references), game UI (UI patterns), QA release (release checks), Playwright. Live Blender MCP unavailable; installed Store Blender launcher being used for background rendering. Agent `/root/vehicle_assets` owns only vehicle generator/assets/previews. Root owns scene, controls, integration and QA. Agent `/root/branch_inventory` completed read-only inventory.

Current implementation is in progress. Preserve all pre-existing working-copy changes. Do not reset/switch branches or overwrite the existing neighborhood prototype. If usage pauses, resume this study, check child-agent outputs and this checkpoint, then finish the real-browser verification before claiming completion.

User review after the first sample: retain the street layout, close building spacing and red roofs. Current flat colors look too bright/cartoonish; next art pass must mute the palette and add genuine plaster/roof/paving/wood surface textures with appropriate physical scale and roughness/normal detail. No material revision has yet been completed. The sample code and three final vehicle GLBs exist. Interior module geometry/aisle checks passed; final browser/collision/performance verification is still pending. The user then requested tooling setup, clarified Codex-only, and that setup is complete: see `artifacts/tooling/setup-report.md`. Live Blender MCP now works (5.2.2 LTS, protocol 13), so the earlier unavailable-connection note is historical. Resume the texture pass from this state when city work resumes.

References: [UNESCO Dakar profile](https://www.unesco.org/en/creative-cities/dakar); [EA Courtyard Oasis visual reference](https://www.ea.com/cs/games/the-sims/the-sims-4/buy/addon/the-sims-4-courtyard-oasis-kit). EA assets are not imported.
