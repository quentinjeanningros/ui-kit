import { type RefObject, useLayoutEffect, useState } from "react";
import { flushSync } from "react-dom";
import { type PanelAlign, type PanelSide, type PlacedPanel, placePanel } from "../lib/placement";

/** From the anchor, and from the window edge. */
const GAP = 8;
const MARGIN = 8;

function samePlacement(a: PlacedPanel | null, b: PlacedPanel): boolean {
  return (
    a !== null &&
    a.side === b.side &&
    a.left === b.left &&
    a.top === b.top &&
    a.originX === b.originX &&
    a.originY === b.originY
  );
}

/**
 * Where an open panel goes, from its anchor's corner; follows scroll, resize and its own size. A
 * new size is placed synchronously: React would render after the paint, one frame too late.
 */
export function usePlacedPanel(
  anchorRef: RefObject<HTMLElement | null>,
  panelRef: RefObject<HTMLElement | null>,
  open: boolean,
  side: PanelSide,
  align: PanelAlign,
): PlacedPanel | null {
  const [placed, setPlaced] = useState<PlacedPanel | null>(null);

  useLayoutEffect(() => {
    const anchor = anchorRef.current;
    const panel = panelRef.current;
    if (!open || !anchor || !panel) return;
    const view = anchor.ownerDocument.defaultView ?? window;
    const place = () => {
      const from = anchor.getBoundingClientRect();
      const root = anchor.ownerDocument.documentElement;
      const next = placePanel(
        from,
        { width: panel.offsetWidth, height: panel.offsetHeight },
        side,
        align,
        { width: root.clientWidth, height: root.clientHeight },
        GAP,
        MARGIN,
      );
      const relative = { ...next, left: next.left - from.left, top: next.top - from.top };
      setPlaced((current) => (samePlacement(current, relative) ? current : relative));
    };
    place();
    const observer =
      typeof ResizeObserver === "undefined" ? null : new ResizeObserver(() => flushSync(place));
    observer?.observe(panel);
    observer?.observe(anchor);
    view.addEventListener("resize", place);
    view.addEventListener("scroll", place, true);
    return () => {
      observer?.disconnect();
      view.removeEventListener("resize", place);
      view.removeEventListener("scroll", place, true);
    };
  }, [anchorRef, panelRef, open, side, align]);

  return placed;
}
