import type { ReactNode } from "react";
export interface ReadoutRowProps {
    label: string;
    value: ReactNode;
    /** Optional trailing control, e.g. an IconButton. */
    action?: ReactNode;
}
/** Read-only row: label, mono value and an optional action on the right. */
export declare function ReadoutRow({ label, value, action }: ReadoutRowProps): import("react").JSX.Element;
