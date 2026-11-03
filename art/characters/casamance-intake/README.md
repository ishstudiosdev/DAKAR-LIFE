# Casamance pair — source inspection, 26 October 2026

This is an isolated asset assessment. No current game character, city, runtime asset or gameplay code was changed. The supplied FBX remains unmodified; its SHA-256 is recorded in `audit.json`.

## Measured source

| Character | Mesh objects | Vertices | Triangles | Head triangles | Skeleton bones | Actually weighted bone names |
|---|---:|---:|---:|---:|---:|---:|
| Male | 6 | 1,691 | 3,264 | 1,030 | 565 | 144 |
| Female | 7 | 2,071 | 3,961 | 964 | 565 | 144 |

Both heads are predominantly quad-based (male 455 quads among 571 faces; female 436 among 528). Both characters have separate heads, eyes, teeth and tongues. Finger and facial bone chains already exist. No mesh has shape keys, so there are no supplied five-way player customization presets.

The female has a separate 603-triangle hair mesh. The male's short hairstyle is painted onto the scalp material rather than supplied as a removable hair mesh. The female's scalp also contains painted short hair; hiding the long hair is not a clean bald option yet. Both have existing rear-head and ear geometry, so a replacement skull primitive is unnecessary.

The torso objects include skin/arms and clothing. Lower-body objects include trousers and footwear. These are not fully modular garments over an intact undressed body. Changing outfits requires geometry separation/reconstruction and appropriate materials, not just toggling an object off.

## Import findings and inspection-copy repairs

- Only the female hair image arrived correctly embedded/linked in the FBX import. The rest of the required textures were available in the supplied sibling `textures/` directory.
- Reconnected textures in the review copy. The supplied `scene.gltf` was inspected to resolve ambiguous material assignments: the male trousers use the tank-top atlas; the male scalp uses the scalp-F atlas; the female teeth use a plain material.
- The supplied external textures need a V-coordinate flip for this FBX's imported UV convention. This was applied with material nodes in the review copy, without changing source mesh UVs. It must be baked into a delivery material or texture setup before engine export.
- In this Blender import, the male's six meshes retained weight groups but had neither an armature modifier nor a rig parent. The female's seven meshes were connected. Added native-armature modifiers to the male only in the review derivative; measured rest drift was approximately 0.0000003 m.
- Sampled three frames per character of their supplied `look around idle bored fix` actions. All evaluated positions were finite; actual male/female head renders were inspected. This does not verify the game's walk/run/sit/sleep clips.
- Each imported skeleton has 565 bones, including extensive facial/control/end-bone chains. Some source vertices have more than four influences (up to 14 on the male face and 13 on female hair). A game derivative needs an audited export hierarchy, limited/normalized weights and motion review after reduction.
- Eight actions are supplied: four look-around/idle variants per character. They are not a complete locomotion or interaction library.

## Recommendation

Good candidates for a small adoption prototype: facial geometry is manageable, textures carry strong detail, and separate eyes plus existing finger/face weights provide useful authoring structure. They are not drop-in customizable player assets.

Prepare one male and one female delivery copy, normalize/verify their rigs, retarget one walk, verify one skin-tone change and one fitted hairstyle, then build one clearly different facial preset. Review in the existing city before deciding on replacement. Preserve the current characters throughout that test.

For a full creator: prepare clean scalp/body skin masks, reduce baked hair/shadows where necessary, construct coordinated facial shape keys, fit independent hairstyles, and establish a modular body/garment strategy. Extremely different silhouettes will need additional topology rather than texture-only edits.

## Files

- `casamance-source.fbx`: byte-identical source copy.
- `casamance-inspected.blend`: initial Blender import with embedded data, prior to material/rig repair.
- `casamance-textured-review.blend`: packed review textures, inspection lights/camera and the male native-rig connection test.
- `audit.json`: original import measurements, material data, weight counts and action inventory.
- `review.json`: character grouping and native idle/rig connection measurements.
- `both-front.png`, `both-albedo.png`, head/side/back/clay/idle renders: actual source-model evidence.
- `textures/` and `license.txt`: supplied accompanying files.

Reproduce with `scripts/blender-inspect-casamance.py`, then `scripts/blender-review-casamance.py` in background Blender 5.2. The current game remains untouched.

## Attribution

The supplied license declares CC BY 4.0. Preserve the original notice and mark modifications on any distributed derivative.

This work is based on "Ps2 style Senegalese Casamance male and female" (https://sketchfab.com/3d-models/ps2-style-senegalese-casamance-male-and-female-cd34fcf7d3e94368ac1364c97841af2e) by Humans of the World (https://sketchfab.com/humansoftheworld) licensed under CC-BY-4.0 (https://creativecommons.org/licenses/by/4.0/).

Review-copy changes: textures reconnected and V orientation corrected, male rig modifier connection restored, presentation lights/camera added. Source geometry and supplied FBX bytes preserved.
