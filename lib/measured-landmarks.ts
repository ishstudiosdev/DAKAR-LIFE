import type { Footprint } from './isometric-world';

/** Every structural volume stays inside the collision lot it represents. */
export function theatreFootprints({x,y,w,d}: Footprint) {
  return {
    podium: {x:x+.35,y:y+.35,w:w-.7,d:d-.7},
    hall: {x:x+.55,y:y+.55,w:w-1.1,d:d-1.7},
    auditorium: {x:x+2.1,y:y+.8,w:w-3.2,d:d-2.6},
    canopy: {x:x+.75,y:y+d-1.65,w:w-1.5,d:1.15},
    steps: {x:x+2.2,y:y+d-.47,w:w-4.4,d:.25},
    columns: Array.from({length:8},(_,i)=>({x:x+1.25+i*(w-2.5)/7-.095,y:y+d-1.58,w:.19,d:.19})),
  };
}

export function marketFootprints({x,y,w,d}: Footprint) {
  return {
    plinth: {x:x+.15,y:y+.15,w:w-.3,d:d-.3},
    hall: {x:x+.35,y:y+.35,w:w-.7,d:d-1.35},
    roof: {x:x+.25,y:y+.25,w:w-.5,d:d-1.15},
    arcade: {x:x+.45,y:y+d-1.45,w:w-.9,d:.9},
    stalls: Array.from({length:4},(_,i)=>({x:x+.65+i*(w-1.3)/4,y:y+d-.5,w:(w-1.3)/4-.12,d:.28})),
  };
}

export function palaisFootprints({x,y,w,d}: Footprint) {
  return {
    plinth: {x:x+.15,y:y+.15,w:w-.3,d:d-.3},
    body: {x:x+.4,y:y+.4,w:w-.8,d:d-1.1},
    roof: {x:x+.3,y:y+.3,w:w-.6,d:d-1},
    portico: {x:x+1.15,y:y+d-1.35,w:w-2.3,d:.8},
    steps: {x:x+1.45,y:y+d-.5,w:w-2.9,d:.3},
    columns: Array.from({length:5},(_,i)=>({x:x+1.3+i*(w-2.6)/4-.11,y:y+d-1.28,w:.22,d:.22})),
  };
}
