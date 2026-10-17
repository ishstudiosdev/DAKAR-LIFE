import { project, type Point } from './isometric-world';

/** Match facial art to the direction seen after the camera rotation. */
export function characterDirection(facing:Point,angle:number) {
  const screen=project(facing,angle);
  // Normal grid steps project diagonally and need a complete three-quarter
  // face. Use a one-eye profile only when looking almost horizontally.
  const side=Math.abs(screen.x)>Math.abs(screen.y)*4;
  return {side,back:screen.y<0&&!side,sign:screen.x<0?-1:1,
    rearTurn:Math.max(-1,Math.min(1,screen.x/Math.max(1,Math.abs(screen.y)*2)))};
}
