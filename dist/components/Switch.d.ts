export interface SwitchProps {
    /** Row label; without it the switch stands alone and needs `ariaLabel`. */
    label?: string;
    /** Accessible name when there is no visible label. */
    ariaLabel?: string;
    checked: boolean;
    disabled?: boolean;
    onChange: (checked: boolean) => void;
}
/**
 * On / off toggle. Built on a native checkbox with the switch role, so Space
 * toggles it and a click on the row's label does too.
 */
export declare function Switch({ label, ariaLabel, checked, disabled, onChange }: SwitchProps): import("react").JSX.Element;
