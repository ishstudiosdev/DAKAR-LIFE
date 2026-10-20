# Female head rebuild review — 2026-10-21

Reference: `C:/Users/ISH/Downloads/77c6ca67-839d-473c-9978-75e6fc04188e.png`.
Its diagram supplies suggested proportions, not measured dimensions. The rebuild
uses it as an art reference while retaining the existing character's face and rig.

## Delivered

- Rounded skull closes the original accessory opening: 1,488 triangles.
- Separate shaped, closed-back ears: 2,304 triangles each; authoring height 5.6 cm.
- Face cleanup removes baked accessory colour/normal/specular shading while
  retaining the lip paint, separate eyes, eyebrows and original facial geometry.
- Skull border inherits the source head/neck weights; inner rings fade to head.
  The runtime uses the existing skeleton, with no more than four normalized weights.
- Refitted cornrows continue over the crown without the former buried strip.
  Both cornrows and original hair were reviewed from front, side, back and top.
- Original hair, glasses and bald selection work in the live preview. Removing
  glasses does not hide the eyes or change facial geometry.

## Evidence

- `npm run build`: pass.
- `node scripts/test-player-customization.cjs`: pass, including unchanged original
  positions and skull-border attachment through six head/neck poses.
- `node scripts/test-world-3d-avatar-animator.cjs`: pass, 37 clips and timed running.
- `node scripts/test-world-3d-female-walk.cjs`: pass.
- Blender review images: root bald views; `posed/`, `braids/`, `original/` views.
- Live browser review: bald front/side/back, both hairstyles, glasses on/off;
  saved `game-bald-side.png` and `game-final.png`.
- Source FBX SHA256 remains
  `FEB32E38FC1F264AB9B452FF99BB02064425B48EB19CBEDE5CCBD4266B587198`.

Editable working copy: `../head-reference-candidate.blend`.
Game data: `public/avatars/customization/head-rebuild.json`.
Reproducible builder: `scripts/blender-build-head-reference.py`, starting from
`art/characters/cornrows-working.blend`. Neither the original FBX nor the user's
open, unsaved Blender scene was overwritten.

The preview is a sandbox: appearance choices there do not save to the player.
This is the female head repair, not a new male model or a full facial-morph system.
