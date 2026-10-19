/** Keep phone navigation in the renderer the player came from. */
export function worldReturnHref(path: string, from3D: boolean): string {
  if (!from3D) return path;
  if (path === "/game" || path.startsWith("/game?")) return path.replace(/^\/game(?=\?|$)/, "/world-3d");
  return `${path}${path.includes("?") ? "&" : "?"}world=3d`;
}

export function isWorld3DReturn(search: string): boolean {
  return new URLSearchParams(search).get("world") === "3d";
}
