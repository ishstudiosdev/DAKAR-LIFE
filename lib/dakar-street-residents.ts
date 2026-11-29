import { cityEntrance, cityWalkable, type CityBuilding, type Point } from './dakar-city-layout';

export const streetStops = [
  { place: 'cafe', pause: 5, lines: ['Salaam aleekum! I’m waiting for my café Touba. Awa knows how I take it.', 'If you’re looking for work, ask Awa about the morning terrace.'] },
  { place: 'sandaga-market', pause: 4, lines: ['I came for onions for our yassa. Fatou set a sack aside for me.', 'Fatou packs the lunch orders inside the hall. Catch her at the produce counter.'] },
  { place: 'fashion', pause: 6, lines: ['I brought a strip of fabric so the tailor can match the embroidery on my boubou.', 'My fitting is after lunch. I’ll see what they have in the window while I wait.'] },
  { place: 'recording-studio', pause: 3, lines: ['Hear that rhythm in there? We’ve been working on a mbalax chorus all morning.', 'I’m waiting for the percussionist. One more take and we can break for lunch.'] },
] as const;

// Check the whole frontage once when the city loads so edited lots cannot send walkers through walls.
export function frontageWalk(building: CityBuilding) {
  const door = cityEntrance(building);
  const alongX = building.facing % 2 === 0;
  function side(direction: number) {
    let end = door;
    for (let distance = .4; distance <= 3.21; distance += .4) {
      const offset = distance * direction;
      const p = { x: door.x + (alongX ? offset : 0), z: door.z + (alongX ? 0 : offset) };
      if (!cityWalkable(p, .35)) break;
      end = p;
    }
    return end;
  }
  if (!cityWalkable(door, .35)) return;
  const start = side(-1), end = side(1);
  return { start, end, length: Math.hypot(end.x-start.x, end.z-start.z) };
}

export type StreetWalk = { start: Point; end: Point; length: number };
export type Walker = { along: number; direction: number; wait: number };
export function advanceWalker(walker: Walker, walk: StreetWalk, pause: number, dt: number) {
  if (walker.wait > 0 || walk.length === 0) {
    walker.wait = Math.max(0, walker.wait - dt);
    return false;
  }
  walker.along = Math.min(walk.length, Math.max(0, walker.along + walker.direction * dt * .88));
  if (walker.along === 0 || walker.along === walk.length) {
    walker.direction *= -1;
    walker.wait = pause;
  }
  return true;
}
