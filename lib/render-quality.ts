export type RenderQuality = {
  resolution: number;
  antialias: boolean;
  residentBudget: number;
  targetFps: 60;
  label: "economy" | "mobile" | "high";
};

/** Conservative defaults keep the city smooth without making desktop soft. */
export function renderQuality(
  width: number,
  devicePixelRatio = 1,
  hardwareConcurrency = 8,
  deviceMemory = 8,
): RenderQuality {
  const constrained = width <= 430 || hardwareConcurrency <= 4 || deviceMemory <= 4;
  if (constrained)
    return { resolution: 1, antialias: false, residentBudget: 12, targetFps: 60, label: "economy" };
  if (width <= 820)
    return { resolution: Math.min(devicePixelRatio, 1.5), antialias: true, residentBudget: 18, targetFps: 60, label: "mobile" };
  return { resolution: Math.min(devicePixelRatio, 2), antialias: true, residentBudget: 28, targetFps: 60, label: "high" };
}
