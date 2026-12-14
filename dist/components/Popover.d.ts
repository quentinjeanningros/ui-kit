import { type ReactNode, type RefObject } from "react";
export type PopoverPlacement = "bottom-start" | "bottom-end" | "top";
export interface PopoverTriggerProps {
    ref: RefObject<HTMLButtonElement | null>;
    "aria-expanded": boolean;
    "aria-haspopup": "menu" | "dialog";
    "aria-controls": string | undefined;
    onClick: () => void;
}
export interface PopoverProps {
    /** Renders the button that opens the popover; spread the props on it. */
    trigger: (props: PopoverTriggerProps) => ReactNode;
    /** Small uppercase title at the top; also the panel's accessible name. */
    title?: string;
    /** "menu" when the content is a Menu, so assistive tech announces it. */
    kind?: "menu" | "dialog";
    placement?: PopoverPlacement;
    /** Panel width in px. Default 260. */
    width?: number;
    className?: string;
    children: ReactNode;
}
/** Closes the popover the component is in (no-op outside one). */
export declare function usePopoverClose(): () => void;
/**
 * A button that opens a floating panel next to it. Closes on outside press,
 * Escape, or a MenuItem pick; focus moves into the panel on open and back to
 * the trigger on close.
 */
export declare function Popover({ trigger, title, kind, placement, width, className, children, }: PopoverProps): import("react").JSX.Element;
