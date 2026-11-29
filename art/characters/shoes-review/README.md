# Modular footwear

Three independent footwear choices: original imported sneakers, cream/green everyday sneakers and brown leather sandals. Uses the existing outfit field, with backward-compatible original shoes for older saves. Top/pants changes retain footwear. Equip via the existing outfit button in character preview.

The sneakers retain the source fitted upper/sole topology with new materials and surface-projected lace geometry. The sandals add stylized foot/toe volumes, a thin footbed and two stitched bands. Bare feet use the same skin colour as the player's body for all five tones. Existing source body/ankle geometry is unchanged. Original footwear is reversibly hidden by a separate material group, not deleted.

Asset budget: 3,968 triangles for sneakers; 5,336 for sandals; four skinned material draws per active variant. Shared original skeleton; normalized weights with <=4 influences, isolated left/right feet.

Checks: all 12 top/pants/shoe combinations and five tones; original 3,136 shoe triangles isolated without body triangles; legacy save fallback; actual world-avatar sync path; 20 sampled walk/run/sit/sleep frames checked for valid transforms and weights. Original FBX is unchanged. These checks do not prove exhaustive collision freedom. Blender front/side rest and actual game running-pose renders were visually reviewed, including revised raised straps.

Preview includes full-body and shoe close-up framing, with existing touch rotation/pinch zoom controls preserved. Final production build/type check passed, including the parallel-loading change. Existing skin/head, modular top/pants and locomotion tests also pass.

Interactive browser review unavailable: local browser use is disabled in Work settings. Renders here are Blender authoring views, not browser screenshots. Blender body atlas lighting differs from runtime skin shading.
