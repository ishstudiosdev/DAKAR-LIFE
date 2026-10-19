/** Keep phone navigation in the renderer the player came from. */
export function worldReturnHref(path: string, from3D: boolean): string {
  if (!from3D) return path;
  if (path === "/game") return "/world-3d";
  return `${path}${path.includes("?") ? "&" : "?"}world=3d`;
}

export function isWorld3DReturn(search: string): boolean {
  return new URLSearchParams(search).get("world") === "3d";
}
