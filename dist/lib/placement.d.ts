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
export type PanelSide = "top" | "bottom";
export type PanelAlign = "start" | "end" | "center";
export interface PlacedPanel {
    side: PanelSide;
    left: number;
    top: number;
    originX: number;
    originY: number;
}
/**
 * Where a panel of `size` opens next to `anchor`: below or above it, aligned to its start, end
 * or centre. It takes the asked side if it fits, else the other if it fits, else the one with
 * more room; the same for the alignment against the left and right edges. It then shifts to stay
 * `margin` inside the viewport. The origin is where the anchor's centre sits against the panel,
 * on the edge facing the anchor, for the panel to grow from.
 */
export declare function placePanel(anchor: Box, size: Size, side: PanelSide, align: PanelAlign, viewport: Size, gap: number, margin: number): PlacedPanel;
