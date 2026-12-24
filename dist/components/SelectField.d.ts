export interface SelectOption<T extends string> {
    value: T;
    label: string;
}
export interface SelectFieldProps<T extends string> {
    label: string;
    /** Ids of the text that describes the field, such as a hint under its row. */
    "aria-describedby"?: string;
    value: T;
    options: readonly SelectOption<T>[];
    disabled?: boolean;
    onChange: (value: T) => void;
}
/**
 * Finds the option the typed letters point to. Repeating one letter cycles
 * through the options starting with it; a longer query matches from the
 * current option on.
 */
export declare function typeAheadMatch(labels: readonly string[], query: string, current: number): number | undefined;
/**
 * Row that opens a list of choices, for choices too long for a segmented
 * control. A select-only combobox (WAI-ARIA pattern): focus stays on the row
 * while the arrows, Home / End and typed letters move through the list.
 */
export declare function SelectField<T extends string>({ label, "aria-describedby": describedBy, value, options, disabled, onChange, }: SelectFieldProps<T>): import("react").JSX.Element;
