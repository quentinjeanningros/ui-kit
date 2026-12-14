export interface SelectOption<T extends string> {
    value: T;
    label: string;
}
export interface SelectFieldProps<T extends string> {
    label: string;
    value: T;
    options: readonly SelectOption<T>[];
    disabled?: boolean;
    onChange: (value: T) => void;
}
/** Row with a native dropdown, for choices too long for a segmented control. */
export declare function SelectField<T extends string>({ label, value, options, disabled, onChange, }: SelectFieldProps<T>): import("react").JSX.Element;
