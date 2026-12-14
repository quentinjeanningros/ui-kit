export interface NumberFieldProps {
    /** Short label, e.g. "X" or "W". */
    label: string;
    /** Accessible name when the label is an abbreviation, e.g. "Width". */
    ariaLabel?: string;
    value: number;
    min: number;
    max: number;
    step?: number;
    unit?: string;
    /** How much one pixel of drag changes the value. Default: one step. */
    perPixel?: number;
    disabled?: boolean;
    onChange: (value: number) => void;
}
/**
 * Compact numeric row for values without a meaningful range to fill
 * (positions, sizes, angles). Drag sideways to scrub, click to type.
 */
export declare function NumberField({ label, ariaLabel, value, min, max, step, unit, perPixel, disabled, onChange, }: NumberFieldProps): import("react").JSX.Element;
