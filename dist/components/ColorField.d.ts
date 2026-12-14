export interface ColorFieldProps {
    label: string;
    /** #rrggbb */
    value: string;
    swatches?: readonly string[];
    disabled?: boolean;
    onChange: (value: string) => void;
}
/** Color row; clicking it unfolds the color picker right below. */
export declare function ColorField({ label, value, swatches, disabled, onChange, }: ColorFieldProps): import("react").JSX.Element;
