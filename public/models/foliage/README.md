# Outdoor foliage

Converted from the user's local `3D env assets/FBX Inddor assets 2` and `Outdoor textures` packs.
`outdoor.glb` contains 14 normalized models with their supplied albedo and bark normal textures embedded.
Leaf and flower materials use alpha masks and two-sided geometry. Texture copies are resized for the browser;
the source downloads are unchanged. `grass.jpg` is the supplied grass texture for lawn surfaces.

Regenerate from the repository root:

```powershell
node scripts/import-foliage.mjs 'C:/Users/mabaj/Desktop/Dakar Life Game/3D env assets'
```

The original asset pack's license continues to apply. Source authorship/license details were not included in the supplied folder.
