import { type DateLocaleOptions } from "../lib/dateLocale";
export interface DateFieldProps extends DateLocaleOptions {
    /** Accessible name, e.g. "Send on". */
    label: string;
    /** "2026-12-24", or null when empty. */
    value: string | null;
    /** The first day that can be picked, "2026-12-23". Without it, any day can. */
    min?: string;
    placeholder?: string;
    disabled?: boolean;
    /** Message below the field, which turns red. */
    error?: string;
    /** Shown when the value, or a typed day, is before `min`. */
    minMessage?: string;
    onChange: (value: string | null) => void;
}
/**
 * A day, picked in a calendar whose weeks scroll without end or typed: "24 12", "24 Dec",
 * "tomorrow", "mon". Enter confirms, Escape closes; emptying the text gives null.
 */
export declare function DateField({ label, value, min, placeholder, disabled, error, minMessage, onChange, ...localeOptions }: DateFieldProps): import("react").JSX.Element;
