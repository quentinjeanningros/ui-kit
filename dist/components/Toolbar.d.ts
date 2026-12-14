import type { ReactNode } from "react";
export interface ToolbarProps {
    /** Accessible name, e.g. "Tools". */
    label: string;
    className?: string;
    children: ReactNode;
}
/**
 * Horizontal bar of IconButtons (tools, toggles with `aria-pressed`) and
 * Popovers with `placement="top"` for a bar at the bottom. Position it from the parent.
 */
export declare function Toolbar({ label, className, children }: ToolbarProps): import("react").JSX.Element;
export declare function ToolbarDivider(): import("react").JSX.Element;
