# Meshy male intake — 25 October 2026

## Delivered in this pass

- Three supplied GLBs copied unchanged to `art/characters/male-source/`; original Downloads files remain untouched. SHA-256 parity is checked by `scripts/test-meshy-male.cjs`.
- `art/characters/male-meshy-intake-v1.blend`: packed textures and separate collections for the raw sculpt, textured unrigged model and rigged model. Non-active sources are hidden, not deleted. Imported animations are preserved as actions. The file opens in rest-pose editing mode; it is not a new control rig.
- `/male-preview`: isolated Three.js GLB preview, reference pose/walk/run controls, orbit/zoom, front/profile/back/face camera presets. Does not read or write player appearance and does not replace the female or any NPC.
- Male NPC catalog status now says integration pending, not source missing. No mass substitution of uncustomized male copies.

## Actual source contents

| File role | Triangles | Skin/animations | Materials |
| --- | ---: | --- | --- |
| Raw generated mesh | 337,780 | None | Untextured |
| Textured model | 31,077 | None | Single baked material, 4K maps |
| Rigged model | 30,805 | 23 joints; Walking and Running | Single mesh/material, 4K texture |

Rigged model: all vertices weighted, maximum four influences, maximum weight-sum error below 0.000001. Height is approximately 1.8 metres. No finger joints, facial morphs, independent eyes, editable clothing parts or idle clip are supplied. A Mixamo-named skeleton is not evidence that the entire existing female animation library can be used without retargeting.

The imported rigged material uses its albedo as emission and omits metallic/roughness factors. The private browser preview disables emission, uses metalness 0 and roughness 0.85, and smooths coincident-vertex normals while retaining creases over 60 degrees. Position, UV and skin attributes are verified unchanged. Source GLB materials/normals remain unchanged. This is a presentation correction, not skin-tone customization; generated facial faceting/texture marks still need a proper cleanup pass.

## Evidence

- Blender source audit and front/profile/back/head renders: `art/characters/male-intake-review/`.
- The saved Blender file was reopened in a separate background process and verified to retain the 23-joint rig, both actions and packed textures.
- Walking and running rendered at 25%, 50% and 75% of their supplied clips; these views were inspected. Basic motion is usable for review; extreme poses, sitting, fingers and dialogue animation are not certified.
- Three.js audit: 10 sampled frames and 22,170 skinned vertex probes, finite bounded deformation, horizontal hip drift removed on cloned clips, rest pose restored and original source clips unchanged.
- The browser loaded the actual GLB and exercised walking, running, reference-pose recovery, profile and face controls. Screenshots: `browser-*.png`. No browser errors; one non-blocking Three.js Clock deprecation warning remains in this preview.
- Production build passes. Marième and Fatou regressions pass. Original female FBX SHA-256 remains `FEB32E38FC1F264AB9B452FF99BB02064425B48EB19CBEDE5CCBD4266B587198`.

## Next production gates — not completed

1. Mesh cleanup: UV-seam-aware virtual weld still finds residual boundary/non-manifold edges (37/55 in the rigged model); investigate rather than globally welding the skinned mesh blindly.
2. Define separate hair/clothes/shoes and reconstruct hidden body regions where needed. The outside surface of clothing does not establish a complete underlying body.
3. Create and validate male face/skin controls against this topology; do not apply the female cage, UV mask or clothing parts automatically.
4. Add a proper idle and assess retargeting of world interactions. Finger animation needs additional joints and fitted weights.
5. Produce a mobile texture/mesh export, then enable the male choice in character creation and gameplay. Current full-resolution GLB is 22 MB and is a review source, not an optimized crowd asset.

Live Blender MCP was unavailable (localhost port 9876 refused connection), so this pass used a separate background Blender 5.2.2 process. No live Blender scene was modified and no new GUI window was launched.
# Customizable player follow-up

The immutable intake described below remains available for comparison at
`/male-preview`. The five-stage player derivative, creation controls and test
evidence are documented in [male-player-goal.md](male-player-goal.md).
