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
 * on the asked side if it fits there, else on the opposite side, else on a side of the other
 * axis, else on whichever of the asked side and its opposite has more room. It then shifts to
 * stay `margin` inside the viewport, overlapping the anchor only when nothing fits.
 */
export declare function placeFloating(anchor: Box, size: Size, placement: TooltipPlacement, viewport: Size, gap: number, margin: number): Placed;
