import { project, type Point } from "./isometric-world";

/** Choose art in screen space, after the isometric camera rotation. */
export function characterDirection(facing: Point, angle: number) {
  const screen = project(facing, angle);
  // A world-axis step projects to a 2:1 diagonal: it is a three-quarter
  // view, with both eyes visible. Reserve profiles for near-horizontal
  // screen directions (within about 14 degrees of horizontal).
  const side = Math.abs(screen.x) > Math.abs(screen.y) * 4;
  return {
    side,
    back: screen.y < 0 && !side,
    sign: screen.x < 0 ? -1 : 1,
  };
}
