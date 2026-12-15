import type { ReactNode } from "react";
export interface MenuProps {
    /** Accessible name, e.g. "Board". */
    label: string;
    children: ReactNode;
}
/** Vertical list of actions, usually inside a Popover with `kind="menu"`. */
export declare function Menu({ label, children }: MenuProps): import("react").JSX.Element;
export interface MenuItemProps {
    icon?: ReactNode;
    /** Trailing muted text: a shortcut or a short note. */
    hint?: ReactNode;
    disabled?: boolean;
    /** Marks the item that is already the current choice, with a check. */
    current?: boolean;
    /** Keep the popover open after the pick. */
    keepOpen?: boolean;
    onSelect: () => void;
    children: ReactNode;
}
export declare function MenuItem({ icon, hint, disabled, current, keepOpen, onSelect, children, }: MenuItemProps): import("react").JSX.Element;
/** Small uppercase heading between groups of items. */
export declare function MenuLabel({ children }: {
    children: ReactNode;
}): import("react").JSX.Element;
export declare function MenuSeparator(): import("react").JSX.Element;
