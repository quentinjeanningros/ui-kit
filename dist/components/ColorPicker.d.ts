/** Neutral basics and a spread of hues. Apps pass their own palette through `swatches`. */
export declare const DEFAULT_SWATCHES: readonly ["#000000", "#404040", "#9a9a9a", "#ffffff", "#e5322d", "#ff8a00", "#ffcc00", "#2fbf71", "#2f6fe4", "#7b3fe4"];
export interface ColorPickerProps {
    /** #rrggbb */
    value: string;
    onChange: (value: string) => void;
    /** Swatches under the hex input; an empty list hides them. */
    swatches?: readonly string[];
    id?: string;
}
/**
 * Saturation/brightness area, hue bar, hex input and swatches. No alpha.
 * HSV is kept locally: converting grays back from hex would lose the hue.
 */
export declare function ColorPicker({ value, onChange, swatches, id, }: ColorPickerProps): import("react").JSX.Element;
