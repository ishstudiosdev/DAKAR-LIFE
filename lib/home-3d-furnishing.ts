import { DECOR, footprint, type FurniturePlacement } from "./home-layout";
import { home3DBlocked, home3DBuiltIns, home3DDoors, home3DPath, home3DWallSegments, type HomeRoom } from "./home-3d-plan";
import type { Footprint, Point } from "./isometric-world";

const overlaps = (a: Footprint, b: Footprint) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.d && a.y + a.d > b.y;
const entry = { x: 5, y: 8 };

/** Placement rules for the partitioned floor; the older isometric editor stays independent. */
export function home3DPlacementError(layout: FurniturePlacement[], candidate: FurniturePlacement, rooms: HomeRoom[], player: Point = entry): string | null {
  if (!DECOR.some(d => d.id === candidate.id) || ![candidate.x, candidate.y, candidate.rotation].every(Number.isInteger)) return "Placement invalide.";
  const rect = footprint(candidate);
  const room = rooms.find(r => rect.x >= r.x && rect.y >= r.y && rect.x + rect.w <= r.x + r.w && rect.y + rect.d <= r.y + r.d);
  if (!room) return "Place le meuble entièrement dans une pièce, sans traverser les murs.";
  if (room.name === "Cuisine à aménager") return "Cette section reste libre pour la future cuisine.";
  if (home3DWallSegments(rooms).some(w => !w.exterior && overlaps(rect, w))) return "Le meuble traverse une cloison.";
  const fixtures = [{ x: 0, y: 0, w: 3, d: 4 }, { x: 0, y: 7, w: 3, d: 3 }, ...home3DBuiltIns(rooms)];
  const others = layout.filter(p => p.id !== candidate.id).map(footprint);
  if ([...fixtures, ...others].some(r => overlaps(rect, r))) return "Cet emplacement est occupé.";
  if (player.x >= rect.x - 0.3 && player.x < rect.x + rect.w + 0.3 && player.y >= rect.y - 0.3 && player.y < rect.y + rect.d + 0.3) return "Ton personnage se trouve ici.";
  const obstacles = [...others, rect];
  for (const door of home3DDoors(rooms).filter(d => d.id !== "entry-door")) {
    if (home3DBlocked(door.x + door.w / 2, door.y + door.d / 2, rooms, obstacles)) return "Garde les portes et les passages libres.";
  }
  for (const point of [{ x: 3, y: 2 }, { x: 3, y: 8 }, { x: 6, y: 2 }, { x: 7, y: 6 }, { x: 6, y: 8 }, { x: 5, y: 9 }, player]) {
    if (home3DBlocked(point.x, point.y, rooms, obstacles)) return "Garde un passage vers les meubles et la sortie.";
    if (Math.hypot(point.x - entry.x, point.y - entry.y) >= 0.6 && !home3DPath(entry, point, rooms, obstacles).length) return "Ce meuble bloque un passage.";
  }
  return null;
}

/** Presentation migration only: retain coordinates, relocate conflicts, reserve anything that cannot fit.
 * Omitted pieces remain owned in inventory; callers persist only on an explicit user save.
 */
export function home3DSavedLayout(layout: FurniturePlacement[], rooms: HomeRoom[]): FurniturePlacement[] {
  const result: FurniturePlacement[] = [];
  const pending: FurniturePlacement[] = [];
  // Keep valid original positions before looking for space for displaced pieces.
  for (const item of layout) {
    if (result.some(p => p.id === item.id) || pending.some(p => p.id === item.id)) continue;
    if (!home3DPlacementError(result, item, rooms)) result.push({ ...item });
    else pending.push(item);
  }
  for (const item of pending) {
    let placed = false;
    for (const rotation of [item.rotation, (item.rotation + 1) % 4, (item.rotation + 2) % 4, (item.rotation + 3) % 4]) {
      for (let y = 0; y < 10 && !placed; y++) for (let x = 0; x < 10 && !placed; x++) {
        const candidate = { id: item.id, x, y, rotation };
        if (!home3DPlacementError(result, candidate, rooms)) { result.push(candidate); placed = true; }
      }
      if (placed) break;
    }
  }
  return result;
}
