import type { Point } from "./isometric-world";

/** Retain wall-clock motion on slow frames, but skip long background-tab gaps. */
export function world3DFrameSeconds(elapsedSeconds: number): number {
  return Math.max(0, Math.min(Number.isFinite(elapsedSeconds) ? elapsedSeconds : 0, 2));
}

export function world3DWalkStep(frameSeconds: number, tilesPerSecond: number, waypointDistance?: number): number {
  return Math.min(world3DFrameSeconds(frameSeconds) * Math.max(0, tilesPerSecond), waypointDistance ?? 0.65);
}

/** Consume more than one prevalidated path tile when one rendered frame is slow. */
export function advanceWorld3DRoute(position: Point, route: Point[], frameSeconds: number, tilesPerSecond: number): Point {
  let remaining = world3DFrameSeconds(frameSeconds) * Math.max(0, tilesPerSecond);
  let heading = { x: 0, y: 0 };
  while (route.length && remaining > 0) {
    const next = route[0];
    const dx = next.x - position.x, dy = next.y - position.y;
    const distance = Math.hypot(dx, dy);
    if (distance < 0.001) { position.x = next.x; position.y = next.y; route.shift(); continue; }
    heading = { x: dx / distance, y: dy / distance };
    const step = Math.min(distance, remaining);
    position.x += heading.x * step;
    position.y += heading.y * step;
    remaining -= step;
    if (step >= distance - 0.001) { position.x = next.x; position.y = next.y; route.shift(); }
  }
  return heading;
}
