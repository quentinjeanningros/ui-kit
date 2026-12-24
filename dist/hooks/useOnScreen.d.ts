import { type RefObject } from "react";
/**
 * Whether any of the element is in view, in a page that is itself visible. Without
 * IntersectionObserver (an old browser, an app's tests) it counts as in view.
 */
export declare function useOnScreen(ref: RefObject<Element | null>): boolean;
