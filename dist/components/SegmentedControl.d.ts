import { type ReactNode } from "react";
export interface SegmentOption<T extends string | number> {
    value: T;
    label: ReactNode;
    /** Accessible name when the label is only an icon. */
    ariaLabel?: string;
    disabled?: boolean;
}
export interface SegmentedControlProps<T extends string | number> {
    /** Row label; without it the control spans the full width. */
    label?: string;
    /** Accessible name when there is no visible label. */
    ariaLabel?: string;
    /** Ids of the text that describes the control; set on each segment, which takes the focus. */
    "aria-describedby"?: string;
    options: readonly SegmentOption<T>[];
    value: T;
    disabled?: boolean;
    onChange: (value: T) => void;
}
/**
 * One-of-N choice. Built on native radio inputs, so arrow keys and
 * focus order come from the browser.
 */
export declare function SegmentedControl<T extends string | number>({ label, ariaLabel, "aria-describedby": describedBy, options, value, disabled, onChange, }: SegmentedControlProps<T>): import("react").JSX.Element;
