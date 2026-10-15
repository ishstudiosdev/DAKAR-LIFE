# Sims reference investigation — 2026-10-14

## Evidence and limits

Installed target: `C:/Users/ISH/Downloads/SIMS/The Sims 4/Game/Bin/TS4_x64.exe`.
REA open_binary identified PE x86_64, SHA-256 `fea99eeff85b638bd8d5c929a756269835e246bb2f36cc9b1de9388ffbb3d8d4`.
Ghidra 12.1.4 and JDK 25.0.4.1 passed provider checks. Native analysis initiated with a camera string search. No runtime camera measurements have been obtained.

Configuration evidence below comes from direct read-only inspection of `Game/Bin/res/Camera.ini`, not decompilation. The active runtime profile and the units/implementation of each parameter remain unverified.

## Camera findings

- Separate simple, advanced, build and lot-view profiles are declared.
- ZoomNotch lists nonuniform distances, with finer spacing at close distances and larger spacing farther away.
- TranslationDecay, RotationDecay and ZoomDecay are separate parameters. Exact decay formulas are unknown.
- Simple and advanced profiles enable social-group following and declare SocialGroupLerpTime = 1.
- Advanced declares SavedPositionLerpTime = 0.5 and FollowTargetLerpMin/Max = 0.15/0.65.
- Advanced declares edge-scroll acceleration/deceleration separately (2/6).
- Build-simple declares a constant pitch across its control points. This supports distinct camera treatment for furnishing versus live play.

## DakarLife comparison and proposed implementation

1. Camera smoothing currently uses min(1, dt * rate). Replace with time-based exponential damping for consistent response across frame rates. This is our implementation choice, not a recovered Sims formula.
2. Wheel zoom currently adds a linear delta and clamps to 0.72–2. Consider perceptually spaced zoom levels and consistent pinch/wheel/button limits, without copying Sims world-distance numbers into screen scale.
3. Action routing repeatedly enables follow. Introduce explicit manual/follow modes so a manually framed room remains framed until the player requests follow.
4. Social framing currently targets the midpoint with the same smoothing as walking. Give social framing its own transition, preserve zoom, and release cleanly when the conversation ends.
5. Walking sets heading directly toward the next path node and moves at fixed speed. Review turning, arrival braking and leftover distance at waypoint boundaries. Sims equivalents remain unresolved.
6. Home collision bounds remain 10 by 10. Distinct housing layouts need shared floor-plan data consumed by collision, furnishing, rendering and interaction anchors; changing metadata alone cannot expand the playable house.

## Unresolved

- Camera parameter consumers and exact mathematical semantics.
- Sims routing, turn and activity-alignment routines.
- Active camera profile and observed transition durations.
- Building wall-visibility behavior and actual floor-plan organization.

Do not present these open questions as recovered behavior or copy proprietary code/assets into DakarLife.
