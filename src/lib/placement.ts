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

/**
 * Where a floating box of `size` goes next to `anchor`, `gap` away from it and centred on it:
 * on the asked side if it fits there, else on the opposite side if that fits, else on whichever
 * of the two has more room. Along the other axis it then shifts to stay `margin` inside the
 * viewport.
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
  const needs = (side: TooltipPlacement) =>
    (side === "top" || side === "bottom" ? size.height : size.width) + gap + margin;
  const opposite = OPPOSITE[placement];
  let side = placement;
  if (room[placement] < needs(placement)) {
    if (room[opposite] >= needs(opposite) || room[opposite] > room[placement]) side = opposite;
  }

  if (side === "top" || side === "bottom") {
    const centred = anchor.left + (anchor.width - size.width) / 2;
    return {
      placement: side,
      left: clamp(centred, margin, viewport.width - margin - size.width),
      top: side === "top" ? anchor.top - gap - size.height : anchor.top + anchor.height + gap,
    };
  }
  const centred = anchor.top + (anchor.height - size.height) / 2;
  return {
    placement: side,
    left: side === "left" ? anchor.left - gap - size.width : anchor.left + anchor.width + gap,
    top: clamp(centred, margin, viewport.height - margin - size.height),
  };
}
