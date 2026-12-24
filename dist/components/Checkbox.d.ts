export interface CheckboxProps {
    /** Row label; without it the box stands alone and needs `ariaLabel`. */
    label?: string;
    /** A second, quieter line under the label. */
    description?: string;
    /** Accessible name when there is no visible label. */
    ariaLabel?: string;
    checked: boolean;
    /** Partly on: only some of what is under it is on. Wins over `checked`; a click turns it on. */
    indeterminate?: boolean;
    disabled?: boolean;
    onChange: (checked: boolean) => void;
}
/**
 * On / off / partly on box, on a native checkbox, so Space toggles it and a click anywhere on
 * the row does too.
 */
export declare function Checkbox({ label, description, ariaLabel, checked, indeterminate, disabled, onChange, }: CheckboxProps): import("react").JSX.Element;
