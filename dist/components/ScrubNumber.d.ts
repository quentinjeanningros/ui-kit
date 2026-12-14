export interface ScrubNumberProps {
    /** Accessible name, e.g. "Layer opacity". */
    label: string;
    value: number;
    min: number;
    max: number;
    step?: number;
    unit?: string;
    disabled?: boolean;
    onChange: (value: number) => void;
}
/** Inline number you drag sideways to change (or click to type). */
export declare function ScrubNumber({ label, value, min, max, step, unit, disabled, onChange, }: ScrubNumberProps): import("react").JSX.Element;
