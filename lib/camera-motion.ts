/** Frame-rate independent settling; rate is in inverse seconds. */
export const damping = (rate: number, dt: number) => 1 - Math.exp(-rate * Math.max(0, dt));
export function wheelZoom(scale: number, delta: number, mode: number) {
  const pixels = delta * (mode === 1 ? 16 : mode === 2 ? 800 : 1);
  return Math.max(.72, Math.min(2, scale * Math.exp(-Math.max(-240, Math.min(240, pixels)) * .0015)));
}
