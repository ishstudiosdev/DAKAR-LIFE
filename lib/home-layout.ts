import { blocked, findPath, type Point } from "./isometric-world";
export const DECOR = [
  {
    id: "iso-sofa",
    name: "Canapé Teranga",
    icon: "🛋",
    price: 12000,
    w: 2,
    d: 3,
    color: "#d69957",
  },
  {
    id: "iso-table",
    name: "Table en bois",
    icon: "🪵",
    price: 6000,
    w: 2,
    d: 2,
    color: "#b98554",
  },
  {
    id: "iso-plant",
    name: "Palmier en pot",
    icon: "🌿",
    price: 2500,
    w: 1,
    d: 1,
    color: "#658e53",
  },
  {
    id: "iso-lamp",
    name: "Lampe tressée",
    icon: "💡",
    price: 3500,
    w: 1,
    d: 1,
    color: "#e5ba6e",
  },
  { id: "iso-armchair", name: "Fauteuil Ndar", icon: "🪑", price: 18500, w: 2, d: 2, color: "#c9784f" },
  { id: "iso-tv", name: "Télé Sama Vision", icon: "📺", price: 65000, w: 2, d: 1, color: "#35464d" },
  { id: "iso-bookshelf", name: "Bibliothèque Baobab", icon: "📚", price: 28000, w: 1, d: 2, color: "#a87447" },
  { id: "iso-bed", name: "Lit Confort Sahel", icon: "🛏️", price: 85000, w: 2, d: 3, color: "#70a8ad" },
  { id: "iso-dresser", name: "Commode Thiès", icon: "🗄️", price: 24000, w: 2, d: 1, color: "#b87850" },
] as const;
export type FurniturePlacement = {
  id: string;
  x: number;
  y: number;
  rotation: number;
};
export const footprint = (item: FurniturePlacement) => {
  const spec = DECOR.find((d) => d.id === item.id)!;
  return {
    x: item.x,
    y: item.y,
    w: item.rotation % 2 ? spec.d : spec.w,
    d: item.rotation % 2 ? spec.w : spec.d,
  };
};
export function furnitureApproach(
  layout: FurniturePlacement[],
  item: FurniturePlacement,
  from: Point,
) {
  const r = footprint(item),
    obstacles = layout.map(footprint),
    points: Point[] = [];
  for (let x = r.x; x < r.x + r.w; x++) {
    points.push({ x, y: r.y - 1 }, { x, y: r.y + r.d });
  }
  for (let y = r.y; y < r.y + r.d; y++) {
    points.push({ x: r.x - 1, y }, { x: r.x + r.w, y });
  }
  const routes = points
    .filter((p) => !blocked(p.x, p.y, true, obstacles))
    .map((stand) => ({ stand, path: findPath(from, stand, true, obstacles) }))
    .filter(
      (r) =>
        r.path.length ||
        Math.hypot(from.x - r.stand.x, from.y - r.stand.y) < 0.6,
    )
    .sort((a, b) => a.path.length - b.path.length);
  const result = routes[0];
  return result
    ? {
        ...result,
        look: {
          x: r.x + r.w / 2 - result.stand.x,
          y: r.y + r.d / 2 - result.stand.y,
        },
      }
    : null;
}
export function placementError(
  layout: FurniturePlacement[],
  candidate: FurniturePlacement,
  player: Point = { x: 5, y: 6 },
): string | null {
  if (
    !DECOR.some((d) => d.id === candidate.id) ||
    ![candidate.x, candidate.y, candidate.rotation].every(Number.isInteger)
  )
    return "Placement invalide.";
  const rect = footprint(candidate),
    others = layout.filter((p) => p.id !== candidate.id).map(footprint);
  for (let x = rect.x; x < rect.x + rect.w; x++)
    for (let y = rect.y; y < rect.y + rect.d; y++) {
      if (blocked(x, y, true, others))
        return "Cet emplacement est occupé ou hors de la pièce.";
      if (Math.abs(player.x - x) < 0.8 && Math.abs(player.y - y) < 0.8)
        return "Ton personnage se trouve ici.";
    }
  const obstacles = [...others, rect];
  for (const point of [
    { x: 5, y: 6 },
    { x: 3, y: 2 },
    { x: 6, y: 2 },
    { x: 3, y: 8 },
    { x: 5, y: 9 },
  ]) {
    if (blocked(point.x, point.y, true, obstacles))
      return "Garde un passage vers les meubles et la sortie.";
    if (
      (point.x !== 5 || point.y !== 6) &&
      !findPath({ x: 5, y: 6 }, point, true, obstacles).length
    )
      return "Ce meuble bloque un passage.";
  }
  if (
    !findPath(
      { x: 5, y: 6 },
      { x: Math.round(player.x), y: Math.round(player.y) },
      true,
      obstacles,
    ).length &&
    Math.hypot(player.x - 5, player.y - 6) > 0.6
  )
    return "Ce meuble bloque ton personnage.";
  return null;
}
export function savedLayout(
  value: unknown,
  inventory: string[],
): FurniturePlacement[] {
  if (!Array.isArray(value))
    return inventory.includes("iso-sofa")
      ? [{ id: "iso-sofa", x: 7, y: 4, rotation: 0 }]
      : [];
  const result: FurniturePlacement[] = [];
  for (const item of value) {
    if (
      !item ||
      typeof item !== "object" ||
      !inventory.includes(item.id) ||
      result.some((p) => p.id === item.id)
    )
      continue;
    if (!placementError(result, item))
      result.push({
        id: item.id,
        x: item.x,
        y: item.y,
        rotation: ((item.rotation % 4) + 4) % 4,
      });
  }
  return result;
}
