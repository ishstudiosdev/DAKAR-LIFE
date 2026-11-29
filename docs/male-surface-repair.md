# Male surface repair — v3

The character creator and world avatar now share `/avatars/male/v3/male-player-v3.glb`. The supplied Meshy files and approved female FBX remain unchanged. v2 remains available as a rollback asset.

The earlier skin mask used warm colour values on clothing as evidence of skin. That created pale tears across the shirt. v3 uses spatial skin masks, separate opaque garment materials, padded atlas gutters and a separate head atlas. Changing skin tone no longer recolours the shirt. Runtime keeps the matching exported base and morph normals.

The old skull followed the boundary of the hanging braids. The replacement is a closed regular head surface with the supplied male's sampled facial depth, rounded cranium, closed ear shells and continuous neck weights. There is no original face sheet underneath it. The head remains visible for all three hairstyle selections. The fragmented shirt is replaced by a fitted torso and sleeves, joined as one solid garment surface and weighted to the native skeleton.

## Validation

- Production build and TypeScript checks passed.
- `node scripts/test-male-player.cjs`: 23 joints, 37 clips, normalized weights, finite posed vertices, distinct five-way choices in all four facial categories, independent wardrobe selection, mattress contact, all five skin maps and head visibility under all hairstyles.
- `node scripts/test-player-customization.cjs`: approved female customization regression passed.
- `node scripts/test-meshy-male.cjs`: original source hashes unchanged.
- `python scripts/test-male-textures.py`: 894,669 interior trouser/shoe texels remain identical across all five skin atlases; exposed body colour and head swatches match the selected tone.
- `art/characters/male-repair-review/`: actual exported Blender asset renders from front, sides and back, including bald and short hair. Browser captures accompany the final review.
- This feature uses local static model/texture delivery; it adds no external API or database migration.

## Review limits

This is a surface repair, not a new artist-authored facial model. The original baked eyes and facial detail remain lower fidelity than the female's face at close range. The ears and fitted shirt are new geometry and need visual approval. The native skeleton still has no individual finger joints. Existing facial choices are geometric presets, not an expression or lip-sync rig. Mobile hardware performance requires a real-device check.

## Rebuild

1. Run Blender in background with `scripts/blender-repair-male-player.py`.
2. Run `python scripts/optimize-male-player.py --version v3` once on the fresh GLB export.
3. Run `node scripts/test-male-player.cjs`.
   Run `python scripts/test-male-textures.py` to check clothing colour isolation.
4. Render the working file with `scripts/blender-review-male-repair.py` and inspect the browser creator from every side.

Working file: `art/characters/male-player-working-v3.blend`.
