import { type ReactElement, type ReactNode, type Ref, type RefCallback } from "react";
import { type TooltipPlacement } from "../lib/placement";
/** First hover waits this long. */
export declare const TOOLTIP_DELAY = 400;
/** For this long after a tooltip hides, the next one shows at once. */
export declare const TOOLTIP_GRACE = 300;
export interface TooltipOptions {
    /** The text shown. An empty label shows nothing. */
    label: string;
    /** Keys shown after the label in mono, e.g. "Ctrl D". */
    shortcut?: string;
    /** Preferred side; flips when there is no room. Default "top". */
    placement?: TooltipPlacement;
}
export interface TooltipProps extends TooltipOptions {
    /** One element that takes a ref, e.g. a button. */
    children: ReactElement<{
        ref?: Ref<HTMLElement>;
        "aria-describedby"?: string;
    }>;
}
/**
 * Tooltip behaviour for a custom trigger: put `ref` on the element, `describedBy` in its
 * `aria-describedby` and render `tooltip` anywhere. Shows after a wait on hover and at once on
 * keyboard focus; hides on leave, blur, press, scroll and Escape; never shows for touch.
 */
export declare function useTooltip<T extends HTMLElement = HTMLElement>({ label, shortcut, placement, }: TooltipOptions): {
    ref: RefCallback<T>;
    describedBy: string | undefined;
    tooltip: ReactNode;
};
/**
 * A small name tag for a control, often an icon-only one, with an optional shortcut:
 * `<Tooltip label="Duplicate" shortcut="Ctrl D"><button …/></Tooltip>`.
 */
export declare function Tooltip({ children, ...options }: TooltipProps): import("react").JSX.Element;
