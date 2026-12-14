import type { ComponentProps } from "react";
export interface PanelProps extends ComponentProps<"div"> {
    /** Opaque surface for menus and popovers that overlap other panels. */
    raised?: boolean;
}
/** Floating surface. Position it from the parent. */
export declare function Panel({ raised, className, ...rest }: PanelProps): import("react").JSX.Element;
