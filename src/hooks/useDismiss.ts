import { type RefObject, useEffect } from "react";

const openLayers = new Set<RefObject<HTMLElement | null>>();

/** True when another open layer sits inside this one, e.g. a popover in a popover. */
function hasOpenChild(ref: RefObject<HTMLElement | null>): boolean {
  for (const other of openLayers) {
    if (other !== ref && other.current && ref.current?.contains(other.current)) return true;
  }
  return false;
}

/**
 * Close a popover-like element on outside pointer press or Escape, while `active`.
 * Escape only closes the innermost open layer, so nested popovers close one at a time.
 */
export function useDismiss(
  ref: RefObject<HTMLElement | null>,
  onDismiss: () => void,
  active: boolean,
): void {
  useEffect(() => {
    if (!active) return;
    const onPointerDown = (event: PointerEvent) => {
      if (event.target instanceof Node && !ref.current?.contains(event.target)) onDismiss();
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape" && !hasOpenChild(ref)) onDismiss();
    };
    openLayers.add(ref);
    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);
    return () => {
      openLayers.delete(ref);
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [ref, onDismiss, active]);
}
