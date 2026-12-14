import { type ReactNode } from "react";
export interface DebugDockProps {
    /** Shown in the header and used as the landmark's name. */
    title?: string;
    side?: "left" | "right";
    /** Uncontrolled start state. Default: collapsed when the window is narrower than 600px. */
    defaultCollapsed?: boolean;
    /** Controlled state; pair with `onCollapsedChange`. */
    collapsed?: boolean;
    onCollapsedChange?: (collapsed: boolean) => void;
    className?: string;
    /** Kit fields, sections, readouts… */
    children: ReactNode;
}
/**
 * Debug panel docked to a side of the window. The page shrinks beside it
 * (never under it); collapsed, it leaves a thin rail with the expand button.
 * Render one per side.
 */
export declare function DebugDock({ title, side, defaultCollapsed, collapsed: controlled, onCollapsedChange, className, children, }: DebugDockProps): import("react").JSX.Element;
