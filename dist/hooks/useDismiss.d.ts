import { type RefObject } from "react";
/** Close a popover-like element on outside pointer press or Escape, while `active`. */
export declare function useDismiss(ref: RefObject<HTMLElement | null>, onDismiss: () => void, active: boolean): void;
