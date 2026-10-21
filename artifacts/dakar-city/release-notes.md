# Dakar city update

Primary game: `/game`. Direct inspection: `/game/dakar?inspect=1`. Previous city remains at `/game/legacy`; earlier city-study and neighborhood previews remain available.

The rebuilt original-size city contains all 40 branch destinations, 37 business interiors, 10 homes, 14 connected streets and 10 public spaces. Seven local PBR material families provide color, normal and roughness maps. Desktop foliage and grass textures are used; supplied building atlases informed the palette. Editable car rapide and bronze monument sources and provenance are included. Personal cars remain disabled pending replacement references.

Browser work includes native anti-aliasing, optional MSAA ambient occlusion, shared material batches with vertex colors, spatial culling, smaller foliage meshes, cached architectural shadows, moving contact shadows, quality presets and adaptive resolution. The city renderer pauses beneath interiors, map and phone overlays. Manual walking and route planning share a wall clearance so choosing a destination still works after walking close to buildings.

Merged the branch's newer character customization, outfits, animation catalog and home interactions. The original FBX remains active because its local coordinates, Phong materials and hip orientation are required by those systems. The smaller Blender GLB is retained as an experimental asset and is explicitly marked inactive in its report. New city movement supports the branch's walk/run, emote and appearance updates.

Validation: production build/type checking, 40-destination/50-entrance navigation, connected vehicle lanes, 37-interior/417-interaction routes, original city economy/navigation, five skin tones and customization, modular outfit fit, and all 37 animation clips pass. Browser testing caught and corrected keyboard focus and wall-clearance defects. A keyboard walk and destination routing were exercised; the final full interior/mobile walkthrough remains incomplete.

Performance evidence is device-specific: the original street capture submitted 7.56M triangles across its color/shadow/AO passes. Intermediate optimized views submitted roughly 0.36–0.49M street triangles, with 188–444 calls depending on viewpoint and character implementation. On this 8GB Intel UHD machine the latest sampled street timing was about 44ms at adaptive 0.7 pixel ratio. These are different camera positions; they are workload evidence, not a controlled FPS comparison or a 60FPS claim. Further tuning on slower hardware remains useful.

Local caches, player saves, logs, environment secrets and Blender backup files are excluded from commits. Asset reports are in this directory; reproducible authoring/optimization scripts are in `scripts/`.
