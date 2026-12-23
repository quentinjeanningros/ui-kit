import type { DateLocale } from "../lib/dateLocale";
import type { DateTimePlan } from "../lib/dateTimePlan";
import { type WallTime } from "../lib/zone";
export interface DateTimePanelProps {
    plan: DateTimePlan;
    /** What the text being typed means so far, shown in place of the value. */
    typed: WallTime | undefined;
    locale: DateLocale;
    onPick: (picked: WallTime) => void;
    /** One of the two passes of a repeated hour. */
    onPickPass: (instant: number) => void;
}
/**
 * Weeks and time side by side, or one above the other when they do not fit. Where the clocks
 * change, the hour they skip is off, and the hour they repeat asks which of the two.
 */
export declare function DateTimePanel({ plan, typed, locale, onPick, onPickPass }: DateTimePanelProps): import("react").JSX.Element;
