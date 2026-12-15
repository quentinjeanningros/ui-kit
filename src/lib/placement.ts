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

const OPPOSITE: Record<TooltipPlacement, TooltipPlacement> = {
  top: "bottom",
  bottom: "top",
  left: "right",
  right: "left",
};

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(value, max));
}

const CROSS: Record<TooltipPlacement, TooltipPlacement[]> = {
  top: ["right", "left"],
  bottom: ["right", "left"],
  left: ["top", "bottom"],
  right: ["top", "bottom"],
};

/**
 * Where a floating box of `size` goes next to `anchor`, `gap` away from it and centred on it:
 * on the asked side if it fits there, else on the opposite side, else on a side of the other
 * axis, else on whichever of the asked side and its opposite has more room. It then shifts to
 * stay `margin` inside the viewport, overlapping the anchor only when nothing fits.
 */
export function placeFloating(
  anchor: Box,
  size: Size,
  placement: TooltipPlacement,
  viewport: Size,
  gap: number,
  margin: number,
): Placed {
  const room: Record<TooltipPlacement, number> = {
    top: anchor.top,
    bottom: viewport.height - anchor.top - anchor.height,
    left: anchor.left,
    right: viewport.width - anchor.left - anchor.width,
  };
  const vertical = (side: TooltipPlacement) => side === "top" || side === "bottom";
  const fits = (side: TooltipPlacement) =>
    room[side] >= (vertical(side) ? size.height : size.width) + gap + margin;
  const opposite = OPPOSITE[placement];
  const side =
    [placement, opposite, ...CROSS[placement]].find(fits) ??
    (room[opposite] > room[placement] ? opposite : placement);

  const position = vertical(side)
    ? {
        left: anchor.left + (anchor.width - size.width) / 2,
        top: side === "top" ? anchor.top - gap - size.height : anchor.top + anchor.height + gap,
      }
    : {
        left: side === "left" ? anchor.left - gap - size.width : anchor.left + anchor.width + gap,
        top: anchor.top + (anchor.height - size.height) / 2,
      };
  return {
    placement: side,
    left: clamp(position.left, margin, viewport.width - margin - size.width),
    top: clamp(position.top, margin, viewport.height - margin - size.height),
  };
}
