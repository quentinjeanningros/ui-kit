import { type DateLocaleOptions } from "../lib/dateLocale";
export interface TimeFieldProps extends Omit<DateLocaleOptions, "weekStart"> {
    /** Accessible name, e.g. "Send at". */
    label: string;
    /** "08:00", on a 24-hour clock whatever the field shows, or null when empty. */
    value: string | null;
    /** The first time that can be picked, "14:20": the current time when the day is today. */
    min?: string;
    placeholder?: string;
    disabled?: boolean;
    /** Message below the field, which turns red. */
    error?: string;
    /** Shown when the value, or a typed time, is before `min`. */
    minMessage?: string;
    onChange: (value: string | null) => void;
}
/**
 * A time of day, picked in columns that go round, in steps of 5 minutes, or typed to the minute:
 * "8:37", "0837", "8pm". It knows no day: for one whose clocks may change, use DateTimeField.
 */
export declare function TimeField({ label, value, min, placeholder, disabled, error, minMessage, onChange, ...localeOptions }: TimeFieldProps): import("react").JSX.Element;
