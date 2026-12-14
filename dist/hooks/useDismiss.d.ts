import { type RefObject } from "react";
/**
 * Close a popover-like element on outside pointer press or Escape, while `active`.
 * Escape only closes the innermost open layer, so nested popovers close one at a time.
 */
export declare function useDismiss(ref: RefObject<HTMLElement | null>, onDismiss: () => void, active: boolean): void;
