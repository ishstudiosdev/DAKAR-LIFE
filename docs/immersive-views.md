# 2D house and driving views

The game retains PixiJS and the existing isometric city. A new perspective renderer projects polygons into the same 2D canvas and draws existing directional character sprites as billboards. No 3D runtime or model downloads are required.

## In the game

- House view defaults to a close camera following the character. Tap the floor to walk, tap furniture to open its existing action panel, or use arrows/WASD and the on-screen direction pad. Rotate through four camera directions. Furniture placements, blocked tiles, walking routes, activities and need restoration use the existing gameplay logic.
- Car trips switch to a chase camera once aboard. Roads, buildings, route guidance, the owned car color and prestige trails use the actual map and trip. The trip remains guided. Hold the brake button or Space to stop movement; release to resume. This version does not add manual steering or new driving physics.
- The view toggle restores the isometric camera. Furniture editing automatically uses the existing isometric editor. Shops, taxis and cars rapides retain their existing views.
- Changing a camera view does not buy stock, refuel, alter trip fuel charges or reset movement. Held controls are cleared on blur and context changes. Perspective hit testing maps taps back into the existing home coordinate system.

## Preview

`/preview/immersive` provides a separate playable demonstration with house activities, four camera directions, all vehicle editions, guided driving and braking. The preview controller owns its own character, furniture and trip state and does not read/write player inventory, currency or stock. The application's existing shared provider still mounts normally on that route.

The shared `ImmersiveRenderer` is also rendered by the local engine studio at port 3103 for desktop and phone image inspection. The studio scripts and PNGs are outside the repository in `DakarLife-previews/boubous`.

## Rendering and checks

The camera clips polygons against the near plane before projecting them and rejects offscreen faces. Room walls facing the camera are cut away; nearby street buildings that could hide the chase car are omitted. Objects are depth sorted, sprites select their existing front/back/profile art, and shortest-angle camera easing avoids full rotations at intersections. Projected car height converts the existing artwork units to map units. Canvas resources and input listeners are disposed when the scene unmounts. Decorative prestige motion respects reduced-motion preferences.

`scripts/test-immersive-camera.cjs` covers projection/picking round trips on phone, landscape and desktop, near clipping, sprite directions, camera angle wrapping, road-only travel, braking, furniture activities and home collisions. Existing isometric, vehicle and home-layout checks remain applicable. TypeScript and the production build validate both the integrated game and preview route.
