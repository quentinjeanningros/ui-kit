import { type DateLocaleOptions } from "../lib/dateLocale";
export interface DateTimePickerProps extends DateLocaleOptions {
    /** Accessible name, e.g. "Send at". */
    label: string;
    /** An instant, so that an hour the clocks go through twice is never in doubt. Null when empty. */
    value: Date | null;
    /** The first instant that can be picked: now, for a plan. Without it, any can. */
    min?: Date;
    /** IANA name, e.g. "Europe/Paris". Default: the system's. */
    timeZone?: string;
    disabled?: boolean;
    /** Message below the fields, which turn red. */
    error?: string;
    /** Shown when the value, or a typed day, is before the day of `min`. */
    minMessage?: string;
    /** Shown when the value, or a typed time, is before `min` on its day. */
    minTimeMessage?: string;
    onChange: (value: Date) => void;
}
/**
 * A day and a time picked in place, always open: two fields to type in, over the weeks and the
 * time. Typing moves the picker, and Enter or leaving the field confirms; emptied text comes back.
 * It is as wide as its parent, with the time below the weeks when that is narrow.
 */
export declare function DateTimePicker({ label, value, min, timeZone: zone, disabled, error, minMessage, minTimeMessage, onChange, ...localeOptions }: DateTimePickerProps): import("react").JSX.Element;
