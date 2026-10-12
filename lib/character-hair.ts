// Shared silhouette landmarks in the creator's 100 × 170 coordinate space.
// Deterministic geometry keeps portraits and animated world characters aligned.
export const AFRO_CURLS = Array.from({ length: 17 }, (_, i) => {
  const angle = Math.PI * 2 * i / 17;
  return { x: 50 + Math.cos(angle) * 29, y: 30 + Math.sin(angle) * 27, r: 7 + (i % 3) };
});
export const BRAID_OFFSETS = [-27, -21, 21, 27];
export const LOC_OFFSETS = [-26, -18, 18, 26];
export const HAIR_RIDGES = [-20, -10, 0, 10, 20];
