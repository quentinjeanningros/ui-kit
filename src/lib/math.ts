export function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

/** Number of decimals in a step, e.g. 0.01 → 2, 5 → 0. */
export function decimalsOf(step: number): number {
  const [, fraction = ""] = String(step).split(".");
  return fraction.length;
}

/** Snap `value` to the grid `origin + k * step`, without float noise. */
export function roundToStep(value: number, step: number, origin = 0): number {
  const snapped = origin + Math.round((value - origin) / step) * step;
  return Number(snapped.toFixed(decimalsOf(step)));
}
