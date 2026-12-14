export declare function clamp(value: number, min: number, max: number): number;
/** Number of decimals in a step, e.g. 0.01 → 2, 5 → 0. */
export declare function decimalsOf(step: number): number;
/** Snap `value` to the grid `origin + k * step`, without float noise. */
export declare function roundToStep(value: number, step: number, origin?: number): number;
