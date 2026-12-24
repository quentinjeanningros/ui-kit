interface CheckboxState {
    checked: boolean;
    /** Partly on: only some of what is under it is on. Wins over `checked`; a click turns it on. */
    indeterminate?: boolean;
    disabled?: boolean;
    /** A second, quieter line under the label; not shown without one. */
    description?: string;
    onChange: (checked: boolean) => void;
}
interface LabelledCheckbox extends CheckboxState {
    /** Row label; without it the box stands alone and needs `ariaLabel`. */
    label: string;
    ariaLabel?: string;
}
interface NamedCheckbox extends CheckboxState {
    label?: string;
    /** Accessible name when there is no visible label. */
    ariaLabel: string;
}
/** A checkbox always has a name: a `label`, an `ariaLabel`, or both (the label then wins). */
export type CheckboxProps = LabelledCheckbox | NamedCheckbox;
/**
 * On / off / partly on box, on a native checkbox, so Space toggles it and a click anywhere on
 * the row does too.
 */
export declare function Checkbox({ label, description, ariaLabel, checked, indeterminate, disabled, onChange, }: CheckboxProps): import("react").JSX.Element;
export {};
