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
export function placePanel(
  anchor: Box,
  size: Size,
  side: PanelSide,
  align: PanelAlign,
  viewport: Size,
  gap: number,
  margin: number,
): PlacedPanel {
  const roomBelow = viewport.height - anchor.top - anchor.height;
  const room = { top: anchor.top, bottom: roomBelow };
  const need = size.height + gap + margin;
  const other: PanelSide = side === "top" ? "bottom" : "top";
  const opened =
    room[side] >= need ? side : room[other] >= need || room[other] > room[side] ? other : side;

  const leftFor = (how: PanelAlign) =>
    how === "start"
      ? anchor.left
      : how === "end"
        ? anchor.left + anchor.width - size.width
        : anchor.left + (anchor.width - size.width) / 2;
  const fitsAcross = (how: PanelAlign) =>
    leftFor(how) >= margin && leftFor(how) + size.width <= viewport.width - margin;
  const flipped: PanelAlign = align === "start" ? "end" : align === "end" ? "start" : align;
  const alignment = fitsAcross(align) || !fitsAcross(flipped) ? align : flipped;

  const left = clamp(leftFor(alignment), margin, viewport.width - margin - size.width);
  const top = clamp(
    opened === "top" ? anchor.top - gap - size.height : anchor.top + anchor.height + gap,
    margin,
    viewport.height - margin - size.height,
  );
  return {
    side: opened,
    left,
    top,
    originX: clamp(anchor.left + anchor.width / 2 - left, 0, size.width),
    originY: opened === "top" ? size.height : 0,
  };
}
