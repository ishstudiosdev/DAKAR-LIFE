# Codex game-development tooling — verified 2026-10-20

## Installed and discoverable

- `majidmanzarpour/threejs-game-skills`: 9 skills, including director, gameplay, graphics, UI, debugging, QA, 3D, image and audio workflows.
- `gamedev-skills/awesome-gamedev-agent-skills`: 75 skills, including the master router, engine-specific coverage, shaders, camera, physics, level design and performance workflows.
- Canonical installation: `C:/Users/mabaj/.agents/skills`. The installer inventory explicitly identifies Codex access. There are 86 Codex-discoverable skills in this folder including the two existing Supabase skills; 12 have the `threejs-` prefix. Exact inventory: `codex-skills-inventory.json`.
- The original commands targeted Claude Code before the user's Codex-only correction. The installer created shared skills and Claude links. No Claude MCP configuration was added; subsequent setup and verification targeted Codex.
- Newly installed skills can be discovered on the next turn. Existing skills already loaded in this conversation remain usable.

## Asset tooling

- Node: 22.16.0; npm: 10.9.2.
- Global `@gltf-transform/cli`: 4.5.1.
- Global `gltfpack`: 1.3.0 (CLI reports 1.3), installed from npm; OS-package installation was unnecessary.
- Both commands resolve from `C:/Users/mabaj/AppData/Roaming/npm`; on PowerShell use `gltf-transform.cmd` and `gltfpack.cmd` if script execution policy blocks the `.ps1` launchers.
- Real-file smoke checks passed: glTF Transform inspected the study's taxi GLB; gltfpack produced `taxi-gltfpack-smoke.glb` (274,368 bytes versus 580,208-byte source). This is a test derivative, not a replacement runtime asset or a visual-equivalence claim.

## Blender and MCP

- Blender: **5.2.2 LTS**, installed via Microsoft Store.
- Blender's bundled Python: **3.13.13**. External Python used by the MCP server: **3.13.1**.
- `uvx.exe` is available at `C:/Users/mabaj/.local/bin/uvx.exe`.
- The existing `mcp-for-blender==2.2.0` server was already registered and enabled under `[mcp_servers.blender]` in `C:/Users/mabaj/.codex/config.toml`; no duplicate registration was added.
- The add-on was already installed at the Store Blender 5.2 user add-ons path, module `blender_mcp.py`, add-on version **1.8**, protocol **13**. Server expects protocol 13; the live tool reports `up_to_date: true`.
- Blender was launched through its supported Store alias and the bridge is running on **127.0.0.1:9876**. Add-on is enabled in saved preferences; auto-start is true; telemetry consent is false.
- Live checks passed: `get_addon_status`, `get_scene_info`, and a Python execution querying the versions, add-on state and scene counts. The untouched startup scene has three objects.
- Core capabilities now callable in this session: inspect scene/objects, execute Blender Python, inspect nodes/API types, take viewport images, create/edit materials and models, and import/export using Blender's APIs.

## Manual steps and optional services

No manual step is currently required for core Codex + Blender control. Keep Blender open while using live MCP tools. If it is closed, reopen Blender; the saved add-on has auto-start enabled. If the connection is stopped manually, use 3D Viewport → N sidebar → MCP for Blender → Connect to MCP server.

Poly Haven, Sketchfab and Poly Pizza integrations are currently off in the add-on. AI-generation services (Meshy/Tripo/Hunyuan/Hyper3D) are not configured; some require provider credentials, credits or a premium feature. These are optional and are not required for local Blender modeling or glTF optimization. No paid generation was performed.

Installations and core smoke tests passed. npm emitted a dependency deprecation warning for `glob`; it did not prevent installation. The game-development skills provide instructions and helper scripts, not installations of Unity/Godot/Unreal or paid asset-generation accounts.

References checked: [glTF Transform CLI](https://gltf-transform.dev/cli), [meshoptimizer gltfpack](https://github.com/zeux/meshoptimizer/tree/master/gltf), [official Codex MCP documentation](https://learn.chatgpt.com/docs/extend/mcp?surface=cli).
