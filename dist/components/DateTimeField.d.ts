import { type DateLocaleOptions } from "../lib/dateLocale";
export interface DateTimeFieldProps extends DateLocaleOptions {
    /** Accessible name, e.g. "Send later". */
    label: string;
    /** An instant, so that an hour the clocks go through twice is never in doubt. Null when empty. */
    value: Date | null;
    /** The first instant that can be picked: now, for a plan. Without it, any can. */
    min?: Date;
    /** IANA name, e.g. "Europe/Paris". Default: the system's. */
    timeZone?: string;
    placeholder?: string;
    disabled?: boolean;
    /** Message below the field, which turns red. */
    error?: string;
    /** Shown when the value, or a typed day, is before the day of `min`. */
    minMessage?: string;
    /** Shown when the value, or a typed time, is before `min` on its day. */
    minTimeMessage?: string;
    onChange: (value: Date | null) => void;
}
/**
 * A day and a time in one field and one popover: weeks on the left, time on the right. Typed as
 * "24 Dec 8:30", "tomorrow 8pm" or a part of it. Where the clocks change, the hour they skip is
 * off, and the hour they repeat asks which of the two.
 */
export declare function DateTimeField({ label, value, min, timeZone: zone, placeholder, disabled, error, minMessage, minTimeMessage, onChange, ...localeOptions }: DateTimeFieldProps): import("react").JSX.Element;
