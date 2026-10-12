import type { Point } from "./isometric-world";

export const SOCIAL_DISTANCE = 1.6;

export const sociallyClose = (a: Point, b: Point) =>
  Math.hypot(a.x - b.x, a.y - b.y) <= SOCIAL_DISTANCE;

/** Four standing points around a player, ordered nearest-first. */
export function socialApproachPoints(from: Point, peer: Point): Point[] {
  return [
    { x: peer.x - 1, y: peer.y },
    { x: peer.x + 1, y: peer.y },
    { x: peer.x, y: peer.y - 1 },
    { x: peer.x, y: peer.y + 1 },
  ].sort(
    (a, b) =>
      Math.hypot(a.x - from.x, a.y - from.y) -
      Math.hypot(b.x - from.x, b.y - from.y),
  );
}
