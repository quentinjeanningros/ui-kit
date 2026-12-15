export type TooltipPlacement = "top" | "bottom" | "left" | "right";
export interface Box {
    left: number;
    top: number;
    width: number;
    height: number;
}
export interface Size {
    width: number;
    height: number;
}
export interface Placed {
    placement: TooltipPlacement;
    left: number;
    top: number;
}
/**
 * Where a floating box of `size` goes next to `anchor`, `gap` away from it and centred on it:
 * on the asked side if it fits there, else on the opposite side if that fits, else on whichever
 * of the two has more room. Along the other axis it then shifts to stay `margin` inside the
 * viewport.
 */
export declare function placeFloating(anchor: Box, size: Size, placement: TooltipPlacement, viewport: Size, gap: number, margin: number): Placed;
