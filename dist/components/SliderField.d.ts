export interface SliderFieldProps {
    label: string;
    value: number;
    min: number;
    max: number;
    step?: number;
    unit?: string;
    disabled?: boolean;
    onChange: (value: number) => void;
}
/**
 * Fill-bar slider: the whole row is the track.
 * Drag horizontally to scrub (Shift = fine), click to type a value,
 * arrow keys to nudge (Shift = ×10), Page Up/Down for ×10, Home/End for min/max.
 */
export declare function SliderField({ label, value, min, max, step, unit, disabled, onChange, }: SliderFieldProps): import("react").JSX.Element;
